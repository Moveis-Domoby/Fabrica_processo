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
  diasDoModelo,
  faltasParaEnviar,
  formasDoTelefone,
  lerAtendimento,
  lerModelo,
  montarProcessedParams,
  motivoNaoSuportado,
  nomeLegivel,
  normalizarTelefone,
  resolverNomeInterleads,
  somarEtiquetas,
  telefoneE164,
  telefoneValido,
  textoFinal,
  usaNomeInterleads,
  usaPedido,
  valoresDasVariaveis,
} from './interleads-puro.ts'
import type { ModeloDaLista, PedidoDoMembro } from './interleads-puro.ts'
import { domingosPrometidos } from './data-envio-puro.ts'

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
  /** SESSAO-80: o modelo usava o nome na Interleads e caiu no do sistema — o porquê (para o histórico). */
  nome_reserva?: string
}

/** SESSAO-80: o que o envio precisa saber do modelo (o do disparo e o da véspera). */
export type ModeloParaEnviar = Pick<ModeloDaLista, 'nome' | 'idioma' | 'categoria' | 'texto'>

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
export async function conferirModelo(api: Interleads, modelo: ModeloParaEnviar): Promise<void> {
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

/**
 * SESSAO-80: o contato pelo telefone (as duas formas do 9º dígito), SEM criar —
 * o que está na caixa primeiro, depois o de atividade mais recente.
 */
export async function acharContato(api: Interleads, telefone: string): Promise<ContatoInterleads | null> {
  const formas = formasDoTelefone(telefone)
  const achados = new Map<number, ContatoInterleads>()
  for (const f of formas) {
    for (const c of await api.buscarContatos(telefoneE164(f))) {
      if (formas.includes(normalizarTelefone(c.phone_number))) achados.set(c.id, c)
    }
  }
  const [contato] = [...achados.values()].sort(
    (a, b) =>
      Number(!!naCaixa(api, b)) - Number(!!naCaixa(api, a)) || instante(b.last_activity_at) - instante(a.last_activity_at),
  )
  return contato ?? null
}

const naCaixa = (api: Interleads, c: ContatoInterleads) =>
  c.contact_inboxes?.find((ci) => ci.inbox?.id === api.caixaId)?.source_id

/** `achado`: o contato que já se procurou antes (undefined = procura agora). */
async function acharOuCriarContato(api: Interleads, nome: string, telefone: string, achado?: ContatoInterleads | null) {
  const contato = achado === undefined ? await acharContato(api, telefone) : achado
  if (contato) {
    const digitos = `55${normalizarTelefone(contato.phone_number)}`
    return { id: contato.id, sourceId: naCaixa(api, contato) ?? (await api.ligarContatoNaCaixa(contato.id, digitos)) }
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
  // problemas DESTE cliente: nem chega a chamar a Interleads
  if (!telefoneValido(telefone)) throw new ErroInterleads('recusado', 'o telefone está incompleto.', true)
  // SESSAO-80: o nome na Interleads é lido do contato achado pelo telefone (o
  // mesmo que o envio usa); sem contato ou com nome estranho, vale o do sistema
  let achado: ContatoInterleads | null | undefined
  let nomeInterleads: string | undefined
  let reserva: string | null = null
  if (usaNomeInterleads(modelo)) {
    achado = await acharContato(api, telefone)
    const resolvido = resolverNomeInterleads(achado ? (achado.name ?? '') : null, membro.nome_cliente)
    nomeInterleads = resolvido.nome
    reserva = resolvido.reserva
  }
  // SESSAO-78: a mesma conta do aviso da tela — falta o nome de pessoa ou o dado do pedido
  const faltas = faltasParaEnviar(modelo, membro.nome_cliente, pedido, nomeInterleads)
  if (faltas.length) throw new ErroInterleads('dado', `${faltas.join('. ')}.`)
  // SESSAO-84: a variável "Data" conta do dia DESTE envio (o relógio entra por parâmetro)
  const valores = valoresDasVariaveis(modelo, membro.nome_cliente, pedido, nomeInterleads, agoraMs)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { conteudo: _conteudo, ...envio } = await mandarModelo(api, modelo, valores, telefone, (membro.nome_cliente ?? '').trim(), {
    conferirAntes: !!membro.interleads_contato_id,
    agoraMs,
    achado,
  })
  return reserva ? { ...envio, nome_reserva: reserva } : envio
}

/**
 * O envio comum (o disparo do Comercial e a mensagem da véspera): confere o
 * modelo, acha ou cria o contato, usa a conversa aberta e NUNCA manda duas vezes
 * (`conferirAntes`: a tentativa anterior caiu no meio — procura a mensagem antes).
 */
export async function mandarModelo(
  api: Interleads,
  modelo: ModeloParaEnviar,
  valores: Record<string, string>,
  telefone: string,
  nomeParaCriar: string,
  opcoes: { conferirAntes: boolean; agoraMs?: number; achado?: ContatoInterleads | null },
): Promise<Envio & { conteudo: string }> {
  const agoraMs = opcoes.agoraMs ?? Date.now()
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

  const contato = await acharOuCriarContato(api, nomeParaCriar, telefone, opcoes.achado)
  const conversas = (await api.conversasDoContato(contato.id)).filter((c) => c.inbox_id === api.caixaId)

  // a tentativa anterior caiu no meio: a mensagem já saiu?
  if (opcoes.conferirAntes) {
    const desde = agoraMs - 24 * 3600_000
    for (const c of conversas.slice(0, 3)) {
      const saiu = (await api.mensagensDaConversa(c.id)).find((m) => nossa(m) && instante(m.created_at) >= desde)
      if (saiu) return { contato_id: contato.id, conversa_id: c.id, mensagem_id: saiu.id, conteudo }
    }
  }

  const aberta = conversas.find((c) => c.status === 'open' || c.status === 'pending')
  try {
    if (aberta) {
      const m = await api.mandarNaConversa(aberta.id, mensagem)
      return { contato_id: contato.id, conversa_id: aberta.id, mensagem_id: m?.id ?? null, conteudo }
    }
    const nova = await api.abrirConversa(contato.id, contato.sourceId, mensagem)
    let mensagemId = nova?.messages?.find(nossa)?.id ?? null
    if (nova?.id && mensagemId === null) {
      // sem o número da mensagem, o aviso de "não entregue" não acharia o cliente.
      // A mensagem JÁ SAIU: um erro nesta leitura não pode devolver o membro à fila
      const mensagens = await api.mensagensDaConversa(nova.id).catch(() => [])
      mensagemId = mensagens.find(nossa)?.id ?? null
    }
    return { contato_id: contato.id, conversa_id: nova?.id ?? null, mensagem_id: mensagemId, conteudo }
  } catch (e) {
    if (e instanceof ErroInterleads && e.categoria === 'fora_do_ar') e.contatoId = contato.id
    throw e
  }
}

/**
 * Soma etiquetas às que a conversa já tem (o POST troca a lista inteira).
 * Devolve as que a conversa tinha ANTES (SESSAO-80: a véspera guarda se a
 * `agente-off` já estava — essa a plataforma nunca tira).
 */
export async function porEtiquetas(api: Interleads, conversaId: number, novas: string[]): Promise<string[]> {
  if (!novas.length) return []
  const atuais = await api.etiquetasDaConversa(conversaId)
  const todas = somarEtiquetas(atuais, novas)
  if (todas.length > atuais.length) await api.trocarEtiquetasDaConversa(conversaId, todas)
  return atuais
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
 * SESSAO-84 · a mensagem que JÁ SAIU promete um domingo (D+1 no sábado, D+2 na
 * sexta…; D não conta): a logística é avisada uma vez por lista e por domingo —
 * a trava e o registro no histórico moram no banco. Nunca atrapalha o envio:
 * falhou, registra e segue. Devolve quantos avisos nasceram (0 = já tinha avisado).
 */
export async function avisarDomingoDaLista(
  banco: Banco,
  listaId: string,
  modelo: ModeloDaLista,
  agoraMs: number,
  registro: (linha: string) => void = console.error,
): Promise<number> {
  const domingos = domingosPrometidos(diasDoModelo(modelo), agoraMs)
  if (!domingos.length) return 0
  try {
    const { data, error } = await banco.rpc('plt_fn_disparo_domingo_avisar', {
      p_lista_id: listaId,
      p_domingos: domingos,
      p_modelo: nomeLegivel(modelo.nome),
      p_enviado_em: new Date(agoraMs).toISOString(),
    })
    if (error) throw new Error(error.message)
    return typeof data === 'number' ? data : 0
  } catch (e) {
    registro(`disparo: lista ${listaId}: o aviso do domingo não saiu: ${e instanceof Error ? e.message : e}`)
    return 0
  }
}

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
  /** SESSAO-84: o relógio (os testes fixam a hora); a data da mensagem conta daqui. */
  agora: () => number = Date.now,
): Promise<ResultadoDoDisparo> {
  const agoraMs = agora()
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
    envio = await enviarModelo(api, modelo, membro, agoraMs, pedido)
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
  const { nome_reserva: reserva, ...numeros } = envio
  await evento({
    membro_id: membro.id,
    tipo_evento: 'envio_registrado',
    descricao: `Modelo '${nomeLegivel(modelo.nome)}' enviado pela Interleads.${reserva ? ` ${reserva}` : ''}${aviso ? ` ${aviso}` : ''}`,
    payload: numeros,
  })
  // SESSAO-84: a data de domingo avisa a logística (depois de tudo: nunca devolve o membro)
  await avisarDomingoDaLista(banco, lista.id, modelo!, agoraMs, registro)
  return { ok: true, aviso }
}
