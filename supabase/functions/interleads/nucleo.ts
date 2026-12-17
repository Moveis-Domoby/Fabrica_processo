// ============================================================================
// PLATAFORMA DOMOBY · `interleads` — a porta da tela, o núcleo (SESSAO-77)
//
//   POST { acao: 'catalogo' }           → modelos aprovados, atendentes, times,
//                                         etiquetas e vendedores (Comercial)
//   POST { acao: 'estado' }             → { chave, chave_ok, respostas_ligadas, ligado_em } (admin)
//   POST { acao: 'ligar_respostas' }    → cadastra (ou atualiza) UM webhook nosso (admin)
//   POST { acao: 'desligar_respostas' } → apaga só o nosso (admin)
//   POST { acao: 'nome_contato', telefone } → { existe, nome } — o nome do contato na
//                                         Interleads, só para a prévia (SESSAO-80; Comercial)
//
// Nunca envia mensagem. Nunca devolve a chave nem o segredo. Nunca toca nos
// webhooks dos outros: "nosso" é só o que aponta para a nossa função.
// ============================================================================
import { ErroInterleads, mensagemDoErro } from '../_shared/interleads.ts'
import type { Interleads, WebhookInterleads } from '../_shared/interleads.ts'
import { casarVendedor, catalogoDeModelos } from '../_shared/interleads-puro.ts'
import type { Banco } from '../_shared/enviar-modelo.ts'
import { acharContato } from '../_shared/enviar-modelo.ts'
import { telefoneValido } from '../_shared/interleads-puro.ts'

export interface AmbienteInterleads {
  /** O token da pessoa → o id dela no login; null = não vale. */
  conferirToken: (token: string) => Promise<string | null>
  banco: Banco
  api: Interleads
  /** O endereço da nossa `webhook-interleads`, sem o segredo. */
  urlWebhook: string
  registro?: (linha: string) => void
}

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export interface Resposta {
  status: number
  corpo: unknown
}

const EVENTOS = ['message_created', 'message_updated']
const erro = (status: number, mensagem: string): Resposta => ({ status, corpo: { mensagem } })

interface Config {
  segredo_webhook: string | null
  webhook_id: number | null
  ligado_em: string | null
  ligado_por: string | null
}
const DESLIGADO: Config = { segredo_webhook: null, webhook_id: null, ligado_em: null, ligado_por: null }

export function gerarSegredo(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function tratarPedido(
  metodo: string,
  autorizacao: string | null,
  corpo: string,
  amb: AmbienteInterleads,
): Promise<Resposta> {
  if (metodo === 'OPTIONS') return { status: 200, corpo: null }
  if (metodo !== 'POST') return erro(405, 'Pedido inválido.')
  try {
    const authId = await amb.conferirToken((autorizacao ?? '').replace(/^Bearer\s+/i, ''))
    if (!authId) return erro(401, 'Entre de novo na plataforma.')

    let acao: unknown
    let telefone: unknown
    try {
      const pedido = JSON.parse(corpo) as { acao?: unknown; telefone?: unknown } | null
      acao = pedido?.acao
      telefone = pedido?.telefone
    } catch {
      return erro(400, 'Pedido inválido.')
    }
    if (acao !== 'catalogo' && acao !== 'nome_contato' && acao !== 'estado' && acao !== 'ligar_respostas' && acao !== 'desligar_respostas') {
      return erro(400, 'Pedido inválido.')
    }
    // SESSAO-75: a pergunta é ao motor das permissões, com o login de quem chamou
    // (o catálogo é de quem escolhe a mensagem; o estado e a ligação, de Configurações › Interleads)
    const codigos =
      acao === 'catalogo' || acao === 'nome_contato'
        ? ['comercial.listas.mensagem']
        : acao === 'estado'
          ? ['configuracoes.interleads.ver', 'configuracoes.interleads.ligar']
          : ['configuracoes.interleads.ligar']
    // SESSAO-76c (B-X13): ligar e desligar mexem na Interleads (fora do sistema): de dentro
    // de um teste do modo espião, nada sai. As consultas (catálogo, nome) só leem.
    const sai = acao === 'ligar_respostas' || acao === 'desligar_respostas'
    const { data: resposta, error } = await amb.banco.rpc(sai ? 'plt_fn_servidor_pode_sair' : 'plt_fn_servidor_pode', { p_auth: authId, p_codigos: codigos })
    if (error) throw new Error(error.message)
    const pessoaId = sai ? (resposta as { pessoa_id?: string } | null)?.pessoa_id ?? null : resposta
    if (sai && pessoaId && (resposta as { no_teste?: boolean }).no_teste) return erro(409, 'No teste, isto não sai do sistema.')
    if (!pessoaId) {
      return acao === 'catalogo' || acao === 'nome_contato'
        ? erro(403, 'Você não tem acesso ao Comercial.')
        : erro(403, 'Só um administrador mexe na ligação com a Interleads.')
    }
    if (acao === 'catalogo') return { status: 200, corpo: await catalogo(amb.api) }
    // SESSAO-80 (trazida na 76c): o nome do contato na Interleads, para a prévia — a mesma permissão do catálogo
    if (acao === 'nome_contato') {
      if (typeof telefone !== 'string' || !telefoneValido(telefone)) return erro(400, 'Telefone inválido.')
      const contato = await acharContato(amb.api, telefone)
      return { status: 200, corpo: { existe: contato !== null, nome: contato?.name ?? null } }
    }
    if (acao === 'ligar_respostas') await ligar(amb, pessoaId as string)
    if (acao === 'desligar_respostas') await desligar(amb, pessoaId as string)
    return { status: 200, corpo: await estado(amb) }
  } catch (e) {
    amb.registro?.(`interleads: ${e instanceof Error ? e.message : 'falha'}`)
    if (e instanceof ErroInterleads) return erro(e.categoria === 'sem_chave' ? 409 : 502, mensagemDoErro(e))
    return erro(500, 'Não deu certo agora. Tente de novo em instantes.')
  }
}

async function catalogo(api: Interleads) {
  const [modelos, atendentes, times, etiquetas, vendedores] = await Promise.all([
    api.modelos(),
    api.atendentes(),
    api.times(),
    api.etiquetas(),
    api.vendedores(),
  ])
  return {
    modelos: catalogoDeModelos(modelos),
    atendentes,
    times,
    etiquetas,
    vendedores: vendedores.map((valor) => ({ valor, atendente_id: casarVendedor(valor, atendentes)?.id })),
  }
}

async function lerConfig(banco: Banco): Promise<Config> {
  const { data, error } = await banco
    .from('plt_interleads_config')
    .select('segredo_webhook, webhook_id, ligado_em, ligado_por')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ?? DESLIGADO
}

async function gravarConfig(banco: Banco, config: Config): Promise<void> {
  const { error } = await banco.from('plt_interleads_config').upsert({ id: 1, ...config })
  if (error) throw new Error(error.message)
}

async function estado({ api, banco }: AmbienteInterleads) {
  const conferir = async (): Promise<string | null> => {
    try {
      await api.conferirChave()
      return null
    } catch (e) {
      return e instanceof ErroInterleads ? e.categoria : 'fora_do_ar'
    }
  }
  const [config, problema] = await Promise.all([lerConfig(banco), conferir()])
  return {
    chave: api.temChave,
    chave_ok: problema === null,
    // sem isto, uma queda da Interleads apareceria como "recusou a chave"
    chave_problema: problema,
    respostas_ligadas: config.segredo_webhook !== null && config.webhook_id !== null,
    ligado_em: config.ligado_em,
  }
}

/** Nosso = o endereço é o da nossa função, com ou sem `?…` (nunca só "parecido"). */
const nosso = (w: WebhookInterleads, url: string) => w.url === url || w.url?.startsWith(`${url}?`)

async function registrar(amb: AmbienteInterleads, pessoaId: string, acao: string) {
  const { error } = await amb.banco
    .from('plt_logs_atividade')
    .insert({ usuario_id: pessoaId, acao, rota: '/configuracoes/interleads', contexto: {} })
  if (error) amb.registro?.(`interleads: falha ao registrar ${acao}: ${error.message}`)
}

async function ligar(amb: AmbienteInterleads, pessoaId: string): Promise<void> {
  const { api, banco, urlWebhook } = amb
  const existente = (await api.webhooks()).find((w) => nosso(w, urlWebhook))
  const antes = await lerConfig(banco)
  const novo: Config = {
    segredo_webhook: gerarSegredo(),
    webhook_id: existente?.id ?? null,
    ligado_em: new Date().toISOString(),
    ligado_por: pessoaId,
  }
  // o segredo primeiro: o primeiro aviso já chega com ele valendo
  await gravarConfig(banco, novo)
  try {
    const url = `${urlWebhook}?k=${novo.segredo_webhook}`
    if (existente) await api.mudarWebhook(existente.id, url, EVENTOS)
    else {
      const id =
        (await api.criarWebhook(url, EVENTOS)) ?? (await api.webhooks()).find((w) => nosso(w, urlWebhook))?.id ?? null
      if (id === null) throw new ErroInterleads('fora_do_ar')
      await gravarConfig(banco, { ...novo, webhook_id: id })
    }
  } catch (e) {
    await gravarConfig(banco, antes) // não mudou lá: volta a valer o que valia
    throw e
  }
  await registrar(amb, pessoaId, 'interleads_respostas_ligadas')
}

async function desligar(amb: AmbienteInterleads, pessoaId: string): Promise<void> {
  for (const w of await amb.api.webhooks()) {
    if (!nosso(w, amb.urlWebhook)) continue
    try {
      await amb.api.apagarWebhook(w.id)
    } catch (e) {
      if (!(e instanceof ErroInterleads && e.categoria === 'nao_encontrado')) throw e
    }
  }
  await gravarConfig(amb.banco, DESLIGADO)
  await registrar(amb, pessoaId, 'interleads_respostas_desligadas')
}
