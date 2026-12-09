// ============================================================================
// PLATAFORMA DOMOBY · O envio do modelo para UM membro, direto pela API da
// Interleads (SESSAO-77). Usado pela fila (`enviar-proximo-disparo`) e pelo
// botão "Enviar" (`disparar-membro-individual`), DEPOIS da reivindicação
// atômica que cada uma faz.
//
// Nunca manda duas vezes: se a Interleads cai no meio do envio, não dá para
// saber se a mensagem saiu. O membro volta para a fila COM o número do contato
// guardado, e a próxima tentativa procura a mensagem antes de mandar.
// ============================================================================
import { ErroInterleads, mensagemDoErro } from './interleads.ts'
import type { ContatoInterleads, Interleads, MensagemInterleads } from './interleads.ts'
import {
  corpoDoModelo,
  faltasParaEnviar,
  formasDoTelefone,
  lerAtendimento,
  lerModelo,
  montarProcessedParams,
  motivoNaoSuportado,
  nomeLegivel,
  normalizarTelefone,
  somarEtiquetas,
  telefoneE164,
  telefoneValido,
  textoFinal,
  usaPedido,
  valoresDasVariaveis,
} from './interleads-puro.ts'
import type { ModeloDaLista, PedidoDoMembro } from './interleads-puro.ts'

/** O cliente do banco (supabase-js com a chave de serviço; nos testes, um falso). */
export type Banco = {
  // deno-lint-ignore no-explicit-any
  from: (tabela: string) => any
  // deno-lint-ignore no-explicit-any
  rpc: (funcao: string, parametros: Record<string, unknown>) => PromiseLike<{ data: any; error: { message: string } | null }>
}

/**
 * SESSAO-78: o último pedido do membro, lido NA HORA do envio pela mesma porta
 * que a prévia da tela usa (a regra da busca mora no banco: `plt_fn_disparo_pedidos`).
 * null = nenhum pedido para o telefone. Erro de leitura = tenta no minuto seguinte.
 */
export async function lerPedidoDoMembro(banco: Banco, listaId: string, membroId: string): Promise<PedidoDoMembro | null> {
  const { data, error } = await banco.rpc('plt_fn_disparo_pedidos', { p_lista_id: listaId, p_membro_id: membroId })
  if (error) throw new ErroInterleads('banco', error.message)
  const linha = Array.isArray(data) ? data[0] : null
  return linha && linha.numero !== null && linha.numero !== undefined ? (linha as PedidoDoMembro) : null
}

export interface Envio {
  contato_id: number
  conversa_id: number | null
  mensagem_id: number | null
}

export interface MembroDoDisparo {
  id: string
  nome_cliente: string | null
  telefone: string | null
  interleads_contato_id?: number | null
}

const instante = (v: number | string | null | undefined) => {
  const ms = typeof v === 'number' ? v * 1000 : v ? Date.parse(v) : 0
  return Number.isNaN(ms) ? 0 : ms
}

/** Confere na caixa que o modelo escolhido ainda existe, aprovado e igual. */
async function conferirModelo(api: Interleads, modelo: ModeloDaLista): Promise<void> {
  const achar = async (fresco: boolean) =>
    (await api.modelos(fresco)).find((m) => m.name === modelo.nome && m.language === modelo.idioma)
  const serve = (m: Awaited<ReturnType<typeof achar>>) =>
    m && motivoNaoSuportado(m) === null && corpoDoModelo(m) === modelo.texto
  // a memória pode ser de antes da escolha: só recusa olhando a lista de agora
  if (serve(await achar(false)) || serve(await achar(true))) return
  throw new ErroInterleads(
    'modelo',
    `O modelo "${nomeLegivel(modelo.nome)}" não está mais disponível ou mudou na Meta. Escolha o modelo de novo.`,
  )
}

async function acharOuCriarContato(api: Interleads, nome: string, telefone: string) {
  const formas = formasDoTelefone(telefone)
  const achados = new Map<number, ContatoInterleads>()
  for (const f of formas) {
    for (const c of await api.buscarContatos(telefoneE164(f))) {
      if (formas.includes(normalizarTelefone(c.phone_number))) achados.set(c.id, c)
    }
  }
  const naCaixa = (c: ContatoInterleads) => c.contact_inboxes?.find((ci) => ci.inbox?.id === api.caixaId)?.source_id
  const [contato] = [...achados.values()].sort(
    (a, b) =>
      Number(!!naCaixa(b)) - Number(!!naCaixa(a)) || instante(b.last_activity_at) - instante(a.last_activity_at),
  )
  if (contato) {
    const digitos = `55${normalizarTelefone(contato.phone_number)}`
    return { id: contato.id, sourceId: naCaixa(contato) ?? (await api.ligarContatoNaCaixa(contato.id, digitos)) }
  }
  const novo = await api.criarContato(nome || telefoneE164(telefone), telefoneE164(telefone))
  if (!novo.contato) throw new ErroInterleads('fora_do_ar')
  const digitos = `55${normalizarTelefone(telefone)}`
  return { id: novo.contato.id, sourceId: novo.sourceId ?? (await api.ligarContatoNaCaixa(novo.contato.id, digitos)) }
}

export async function enviarModelo(
  api: Interleads,
  modelo: ModeloDaLista,
  membro: MembroDoDisparo,
  agoraMs = Date.now(),
  pedido: PedidoDoMembro | null = null,
): Promise<Envio> {
  const telefone = membro.telefone ?? ''
  const valores = valoresDasVariaveis(modelo, membro.nome_cliente, pedido)
  // problemas DESTE cliente: nem chega a chamar a Interleads
  if (!telefoneValido(telefone)) throw new ErroInterleads('recusado', 'o telefone está incompleto.', true)
  // SESSAO-78: a mesma conta do aviso da tela — falta o nome de pessoa ou o dado do pedido
  const faltas = faltasParaEnviar(modelo, membro.nome_cliente, pedido)
  if (faltas.length) throw new ErroInterleads('dado', `${faltas.join('. ')}.`)
  await conferirModelo(api, modelo)

  const conteudo = textoFinal(modelo.texto, valores)
  const mensagem = {
    content: conteudo,
    template_params: {
      name: modelo.nome,
      category: modelo.categoria,
      language: modelo.idioma,
      processed_params: montarProcessedParams(valores),
    },
  }
  const nossa = (m: MensagemInterleads) =>
    (m.message_type === 1 || m.message_type === 'outgoing' || m.message_type === 3 || m.message_type === 'template') &&
    (m.content?.trim() === conteudo.trim() || m.additional_attributes?.template_params?.name === modelo.nome)

  const contato = await acharOuCriarContato(api, (membro.nome_cliente ?? '').trim(), telefone)
  const conversas = (await api.conversasDoContato(contato.id)).filter((c) => c.inbox_id === api.caixaId)

  // a tentativa anterior caiu no meio: a mensagem já saiu?
  if (membro.interleads_contato_id) {
    const desde = agoraMs - 24 * 3600_000
    for (const c of conversas.slice(0, 3)) {
      const saiu = (await api.mensagensDaConversa(c.id)).find((m) => nossa(m) && instante(m.created_at) >= desde)
      if (saiu) return { contato_id: contato.id, conversa_id: c.id, mensagem_id: saiu.id }
    }
  }

  const aberta = conversas.find((c) => c.status === 'open' || c.status === 'pending')
  try {
    if (aberta) {
      const m = await api.mandarNaConversa(aberta.id, mensagem)
      return { contato_id: contato.id, conversa_id: aberta.id, mensagem_id: m?.id ?? null }
    }
    const nova = await api.abrirConversa(contato.id, contato.sourceId, mensagem)
    let mensagemId = nova?.messages?.find(nossa)?.id ?? null
    if (nova?.id && mensagemId === null) {
      // sem o número da mensagem, o aviso de "não entregue" não acharia o cliente.
      // A mensagem JÁ SAIU: um erro nesta leitura não pode devolver o membro à fila
      const mensagens = await api.mensagensDaConversa(nova.id).catch(() => [])
      mensagemId = mensagens.find(nossa)?.id ?? null
    }
    return { contato_id: contato.id, conversa_id: nova?.id ?? null, mensagem_id: mensagemId }
  } catch (e) {
    if (e instanceof ErroInterleads && e.categoria === 'fora_do_ar') e.contatoId = contato.id
    throw e
  }
}

/** Soma etiquetas às que a conversa já tem (o POST troca a lista inteira). */
export async function porEtiquetas(api: Interleads, conversaId: number, novas: string[]): Promise<void> {
  if (!novas.length) return
  const atuais = await api.etiquetasDaConversa(conversaId)
  const todas = somarEtiquetas(atuais, novas)
  if (todas.length > atuais.length) await api.trocarEtiquetasDaConversa(conversaId, todas)
}

export type Destino = 'parar_fila' | 'perder_membro' | 'tentar_depois'

/** O que cada falha faz com o membro e com a fila. */
export function destinoDaFalha(e: unknown): Destino {
  if (!(e instanceof ErroInterleads)) return 'parar_fila'
  if (e.categoria === 'limite' || e.categoria === 'fora_do_ar') return 'tentar_depois'
  // recusa numa LEITURA não é culpa do número: não perde cliente por isso
  if (e.categoria === 'recusado' && e.escrita) return 'perder_membro'
  // SESSAO-78: falta o nome ou o dado do pedido deste cliente: não sai, e a fila segue
  if (e.categoria === 'dado') return 'perder_membro'
  if (e.categoria === 'banco') return 'tentar_depois'
  return 'parar_fila'
}

export type ResultadoDoDisparo = { ok: true; aviso?: string } | { ok: false; destino: Destino; mensagem: string }

/**
 * O disparo inteiro de um membro JÁ reivindicado (`aguardando_resposta`): manda,
 * guarda os números, põe as etiquetas e registra; na falha, devolve o membro,
 * encerra o membro ou para a fila.
 */
export async function dispararPelaInterleads(
  banco: Banco,
  api: Interleads,
  lista: { id: string; modelo: unknown; atendimento?: unknown },
  membro: MembroDoDisparo,
  registro: (linha: string) => void = console.error,
): Promise<ResultadoDoDisparo> {
  const gravar = async (oque: string, pedido: PromiseLike<{ data?: unknown; error: { message: string } | null }>) => {
    const { data, error } = await pedido
    if (error) registro(`disparo: membro ${membro.id}: falha ao ${oque}: ${error.message}`)
    return data
  }
  const membros = () => banco.from('listas_disparo_membros')
  const evento = (linha: Record<string, unknown>) =>
    gravar('registrar o evento', banco.from('listas_disparo_eventos').insert({ lista_id: lista.id, ...linha }))

  let envio: Envio
  let modelo: ModeloDaLista | null
  try {
    modelo = lerModelo(lista.modelo)
    if (!modelo) throw new ErroInterleads('modelo', 'O modelo desta lista está incompleto. Escolha o modelo de novo.')
    // o valor do pedido é o de AGORA: se o pedido mudou depois de salvar a lista, sai o atual
    const pedido = usaPedido(modelo) ? await lerPedidoDoMembro(banco, lista.id, membro.id) : null
    envio = await enviarModelo(api, modelo, membro, Date.now(), pedido)
  } catch (e) {
    const destino = destinoDaFalha(e)
    const mensagem = mensagemDoErro(e)
    registro(`disparo: membro ${membro.id}: ${e instanceof Error ? e.message : 'erro'} → ${destino}`)

    if (destino === 'perder_membro') {
      await gravar(
        'encerrar o membro',
        membros()
          .update({ status: 'perdido', motivo_perda: 'erro_envio_mensagem', data_resultado: new Date().toISOString() })
          .eq('id', membro.id)
          .eq('status', 'aguardando_resposta'),
      )
      await evento({
        membro_id: membro.id,
        tipo_evento: 'erro_envio_mensagem',
        descricao: `A mensagem não saiu para ${membro.nome_cliente?.trim() || membro.telefone}. ${mensagem}`,
      })
      return { ok: false, destino, mensagem }
    }

    const incerto = e instanceof ErroInterleads ? e.contatoId : null
    await gravar(
      'devolver o membro',
      membros()
        .update({
          status: 'aguardando_envio',
          data_envio: null,
          prazo_resposta_limite: null,
          ...(incerto ? { interleads_contato_id: incerto } : {}),
        })
        .eq('id', membro.id)
        .eq('status', 'aguardando_resposta'),
    )
    if (destino === 'parar_fila') {
      const paradas = await gravar(
        'parar a fila',
        banco
          .from('listas_disparo')
          .update({ status: 'em_andamento' })
          .eq('id', lista.id)
          .eq('status', 'disparando')
          .select('id'),
      )
      if (Array.isArray(paradas) && paradas.length) {
        await evento({
          tipo_evento: 'erro_envio_mensagem',
          descricao: `O disparo parou sozinho. ${mensagem} Quem ainda não recebeu continua aguardando envio.`,
          payload: { etapa: 'fila_parada' },
        })
      }
    }
    return { ok: false, destino, mensagem }
  }

  // os números primeiro: o aviso de "não entregue" pode chegar em segundos
  await gravar(
    'guardar os números da Interleads',
    membros()
      .update({
        interleads_contato_id: envio.contato_id,
        interleads_conversa_id: envio.conversa_id,
        interleads_mensagem_id: envio.mensagem_id,
      })
      .eq('id', membro.id),
  )

  // daqui em diante a mensagem JÁ SAIU: nada mais devolve o membro
  let aviso: string | undefined
  try {
    const etiquetas = lerAtendimento(lista.atendimento).etiquetas_envio
    if (envio.conversa_id !== null) await porEtiquetas(api, envio.conversa_id, etiquetas)
    else if (etiquetas.length) aviso = 'As etiquetas não foram postas: a Interleads não disse qual é a conversa.'
  } catch (e) {
    aviso = `As etiquetas não foram postas. ${mensagemDoErro(e)}`
  }
  await evento({
    membro_id: membro.id,
    tipo_evento: 'envio_registrado',
    descricao: `Modelo '${nomeLegivel(modelo.nome)}' enviado pela Interleads.${aviso ? ` ${aviso}` : ''}`,
    payload: envio,
  })
  return { ok: true, aviso }
}
