// ============================================================================
// PLATAFORMA DOMOBY · A mensagem da véspera — o servidor (SESSAO-80)
//
//   · rodadaDeAvisos: a rodada das 18h15 (e o "Enviar teste agora"): o banco
//     prepara (plt_fn_aviso_entrega_preparar), e cada aviso sai pelo MESMO envio
//     do disparo (mandarModelo: nunca duas vezes), com a etiqueta que desliga a IA;
//   · responderAoAviso: o toque (ou o texto) do cliente — o banco faz a parte da
//     plataforma (selo, sair da rota, sino) e aqui vai a conversa (resposta,
//     botões, etiqueta, quem atende);
//   · encerrarFluxos: o fim do fluxo devolve a IA (só onde a plataforma pôs a etiqueta).
// Usado pela função aviso-entrega e pela webhook-interleads. O banco e a
// Interleads entram por parâmetro: o `npm test` prova tudo sem rede.
// ============================================================================
import { ErroInterleads, mensagemDoErro } from './interleads.ts'
import type { Interleads } from './interleads.ts'
import { acharContato, destinoDaFalha, mandarModelo, porEtiquetas } from './enviar-modelo.ts'
import type { Banco } from './enviar-modelo.ts'
import { nomeLegivel, resolverNomeInterleads, somarEtiquetas } from './interleads-puro.ts'
import { domingosPrometidos } from './data-envio-puro.ts'
import {
  ETIQUETA_IA,
  diasDoModeloVespera,
  faltasDaVespera,
  lerConfigAviso,
  mensagemComBotoes,
  textoDoFluxo,
  timeDaLogistica,
  usaNomeInterleadsVespera,
  valoresDaVespera,
} from './aviso-entrega-puro.ts'
import type { AcaoResposta, BotaoDoModelo, ConfigAviso } from './aviso-entrega-puro.ts'

export interface AvisoParaEnviar {
  id: number
  modo: 'producao' | 'teste' | 'amostra'
  dia_entrega: string
  rota: number | null
  telefone: string
  cliente_nome: string
  numeros: number[]
  endereco_curto: string | null
  janela_inicio: string
  janela_fim: string
  contato_id: number | null
  incerto: boolean
}

export interface ResumoDaRodada {
  situacao: string
  enviados: number
  tentar_depois: number
  falharam: number
}

type Registro = (linha: string) => void

async function porta<T>(banco: Banco, nome: string, parametros: Record<string, unknown>): Promise<T> {
  const { data, error } = await banco.rpc(nome, parametros)
  if (error) throw new Error(`${nome}: ${error.message}`)
  return data as T
}

/** Grava um fato do aviso (falhar aqui não pode derrubar o que já saiu). */
async function anotar(banco: Banco, avisoId: number, tipo: string, dados: Record<string, unknown>, registro: Registro) {
  try {
    return await porta<boolean>(banco, 'plt_fn_aviso_entrega_anotar', { p_aviso_id: avisoId, p_tipo: tipo, p_dados: dados })
  } catch (e) {
    registro(`aviso-entrega: aviso ${avisoId}: falha ao anotar ${tipo}: ${e instanceof Error ? e.message : e}`)
    return false
  }
}

export async function rodadaDeAvisos(
  banco: Banco,
  api: Interleads,
  opcoes: {
    criar: boolean
    manual?: boolean
    intervaloMs?: number
    dormir?: (ms: number) => Promise<void>
    registro?: Registro
    /** SESSAO-84: o relógio (os testes fixam a hora); a variável "Data" conta do envio de CADA aviso. */
    agora?: () => number
  },
): Promise<ResumoDaRodada> {
  const registro = opcoes.registro ?? (() => {})
  const dormir = opcoes.dormir ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)))
  const preparo = await porta<{ situacao: string; modelo?: unknown; mensagens?: unknown; conversa?: unknown; avisos: AvisoParaEnviar[] }>(
    banco,
    'plt_fn_aviso_entrega_preparar',
    { p_criar: opcoes.criar, p_manual: !!opcoes.manual },
  )
  const resumo: ResumoDaRodada = { situacao: preparo.situacao, enviados: 0, tentar_depois: 0, falharam: 0 }
  if (preparo.situacao === 'desligada') return resumo
  const cfg = lerConfigAviso(preparo)

  for (const [i, aviso] of (preparo.avisos ?? []).entries()) {
    if (i > 0) await dormir(opcoes.intervaloMs ?? 1500)
    // reivindica: duas rodadas juntas não mandam o mesmo aviso duas vezes
    if (!(await anotar(banco, aviso.id, 'enviando', {}, registro))) continue
    const resultado = await enviarUmAviso(banco, api, cfg, aviso, registro, (opcoes.agora ?? Date.now)())
    resumo[resultado] += 1
  }
  try {
    await porta(banco, 'plt_fn_aviso_entrega_fim_rodada', {})
  } catch (e) {
    registro(`aviso-entrega: fim da rodada: ${e instanceof Error ? e.message : e}`)
  }
  return resumo
}

async function enviarUmAviso(
  banco: Banco,
  api: Interleads,
  cfg: ConfigAviso,
  aviso: AvisoParaEnviar,
  registro: Registro,
  agoraMs: number,
): Promise<'enviados' | 'tentar_depois' | 'falharam'> {
  const modelo = cfg.modelo
  let envio
  let reserva: string | null = null
  try {
    if (!modelo) throw new ErroInterleads('modelo', 'A mensagem da véspera está sem modelo. Escolha o modelo em Configurações.')
    let achado
    let nomeInterleads: string | undefined
    if (usaNomeInterleadsVespera(modelo)) {
      achado = await acharContato(api, aviso.telefone)
      const r = resolverNomeInterleads(achado ? (achado.name ?? '') : null, aviso.cliente_nome)
      nomeInterleads = r.nome
      reserva = r.reserva
    }
    const dados = {
      cliente_nome: aviso.cliente_nome,
      nome_interleads: nomeInterleads,
      numeros: aviso.numeros,
      dia_entrega: aviso.dia_entrega,
      janela_inicio: aviso.janela_inicio,
      janela_fim: aviso.janela_fim,
      endereco_curto: aviso.endereco_curto,
      agora_ms: agoraMs,
    }
    // D-561: falta o dado numa variável → não sai para este cliente, com o motivo
    const faltas = faltasDaVespera(modelo, dados)
    if (faltas.length) throw new ErroInterleads('dado', `${faltas.join('. ')}.`)
    envio = await mandarModelo(api, modelo, valoresDaVespera(modelo, dados), aviso.telefone, aviso.cliente_nome, {
      conferirAntes: aviso.incerto,
      agoraMs,
      achado,
    })
  } catch (e) {
    const destino = destinoDaFalha(e)
    const motivo = mensagemDoErro(e)
    registro(`aviso-entrega: aviso ${aviso.id}: ${e instanceof Error ? e.message : 'erro'} → ${destino}`)
    if (destino === 'tentar_depois') {
      await anotar(banco, aviso.id, 'tentar_depois', {
        motivo,
        ...(e instanceof ErroInterleads && e.contatoId ? { contato_id: e.contatoId } : {}),
      }, registro)
      return 'tentar_depois'
    }
    await anotar(banco, aviso.id, 'falhou', { motivo }, registro)
    return 'falharam'
  }

  // a mensagem JÁ SAIU: daqui em diante nada a devolve
  let jaEstava: boolean | null = null
  let posta = false
  if (envio.conversa_id !== null && cfg.conversa.etiquetas_envio.length) {
    try {
      const antes = await porEtiquetas(api, envio.conversa_id, cfg.conversa.etiquetas_envio)
      jaEstava = antes.includes(ETIQUETA_IA)
      posta = cfg.conversa.etiquetas_envio.includes(ETIQUETA_IA) && !jaEstava
    } catch (e) {
      await anotar(banco, aviso.id, 'falha_interleads', { etapa: 'etiquetas', motivo: mensagemDoErro(e) }, registro)
    }
  }
  await anotar(banco, aviso.id, 'enviado', {
    contato_id: envio.contato_id,
    conversa_id: envio.conversa_id,
    mensagem_id: envio.mensagem_id,
    texto: envio.conteudo,
    botoes: modelo!.botoes,
    agente_off_ja_estava: jaEstava,
    agente_off_posta: posta,
  }, registro)
  if (reserva) await anotar(banco, aviso.id, 'nome_interleads_reserva', { motivo: reserva }, registro)
  // SESSAO-84: a data de domingo avisa a logística — só na Produção (o teste e a
  // amostra não), um aviso por dia de envio (a trava mora no banco); falhou, segue
  if (aviso.modo === 'producao') {
    const domingos = domingosPrometidos(diasDoModeloVespera(modelo!), agoraMs)
    if (domingos.length) {
      try {
        await porta(banco, 'plt_fn_aviso_entrega_domingo_avisar', {
          p_aviso_id: aviso.id,
          p_domingos: domingos,
          p_modelo: nomeLegivel(modelo!.nome),
          p_enviado_em: new Date(agoraMs).toISOString(),
        })
      } catch (e) {
        registro(`aviso-entrega: aviso ${aviso.id}: o aviso do domingo não saiu: ${e instanceof Error ? e.message : e}`)
      }
    }
  }
  return 'enviados'
}

// ----------------------------------------------------------------------------
// A resposta
// ----------------------------------------------------------------------------
export interface AvisoAchado {
  id: number
  modo: 'producao' | 'teste' | 'amostra'
  dia_entrega: string
  numeros: number[]
  cliente_nome: string
  janela_inicio: string
  janela_fim: string
  conversa_id: number | null
  contato_id: number | null
  botoes: BotaoDoModelo[] | null
  enviado_em: string
  resposta: string | null
  lembrete_em: string | null
  agente_off_posta: boolean
  agente_off_tirada_em: string | null
  config: { mensagens?: unknown; conversa?: unknown } | null
}

export async function acharAviso(
  banco: Banco,
  conversaId: number | null,
  telefone: string,
  respondida: number | null,
): Promise<AvisoAchado | null> {
  return (
    (await porta<AvisoAchado | null>(banco, 'plt_fn_aviso_entrega_achar', {
      p_conversa_id: conversaId,
      p_telefone: telefone || null,
      p_respondida: respondida,
    })) ?? null
  )
}

/** O texto e as ligações da mensagem que chegou (o toque num botão chega como texto). */
export function dadosDaEntrada(evento: unknown): { mensagemId: number | null; texto: string; respondida: number | null } {
  const e = (typeof evento === 'object' && evento ? evento : {}) as Record<string, unknown>
  const extra = (typeof e.content_attributes === 'object' && e.content_attributes ? e.content_attributes : {}) as Record<string, unknown>
  const numero = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : null)
  return {
    mensagemId: numero(e.id),
    texto: typeof e.content === 'string' ? e.content : '',
    respondida: numero(extra.in_reply_to),
  }
}

interface Decidido {
  repetido: boolean
  atrasada?: boolean
  amostra?: boolean
  resposta?: string
  removidos?: number[]
  /** revisão r2: a etiqueta é da plataforma AGORA? (o banco devolve depois de reabrir o fluxo) */
  agente_off_posta?: boolean
  agente_off_tirada_em?: string | null
}

/**
 * Trata a resposta: o banco grava e decide (na hora, dentro da chamada do
 * webhook); a conversa (mensagem, etiqueta, time) vai em `depois` — depois de
 * responder à Interleads. O mesmo evento duas vezes: nada.
 */
export async function responderAoAviso(
  banco: Banco,
  api: Interleads,
  aviso: AvisoAchado,
  acao: AcaoResposta,
  entrada: { mensagemId: number | null; texto: string; conversaId: number | null },
  registro: Registro = () => {},
): Promise<{ decidido: Decidido; depois?: () => Promise<void> }> {
  const decidido = await porta<Decidido>(banco, 'plt_fn_aviso_entrega_responder', {
    p_aviso_id: aviso.id,
    p_acao: acao,
    p_mensagem_id: entrada.mensagemId,
    p_texto: entrada.texto || null,
  })
  // repetido ou atrasado: só fica registrado (nenhuma resposta automática)
  if (decidido.repetido || decidido.atrasada) return { decidido }
  const conversa = entrada.conversaId ?? aviso.conversa_id
  if (conversa === null) return { decidido }
  return { decidido, depois: () => conversarComCliente(banco, api, aviso, decidido, conversa, registro) }
}

async function conversarComCliente(
  banco: Banco,
  api: Interleads,
  aviso: AvisoAchado,
  decidido: Decidido,
  conversa: number,
  registro: Registro,
): Promise<void> {
  const cfg = lerConfigAviso({ mensagens: aviso.config?.mensagens, conversa: aviso.config?.conversa })
  const dados = {
    cliente_nome: aviso.cliente_nome,
    numeros: aviso.numeros,
    dia_entrega: aviso.dia_entrega,
    janela_inicio: aviso.janela_inicio,
    janela_fim: aviso.janela_fim,
  }
  const falhou = (etapa: string, e: unknown) =>
    anotar(banco, aviso.id, 'falha_interleads', { etapa, motivo: mensagemDoErro(e) }, registro)
  const mandar = async (oque: string, mensagem: Record<string, unknown>, comBotoes = false) => {
    try {
      const m = await api.mandarNaConversa(conversa, mensagem)
      await anotar(banco, aviso.id, comBotoes ? 'mensagem_com_botoes' : 'mensagem_enviada', { mensagem_id: m?.id ?? null, oque }, registro)
    } catch (e) {
      await falhou(oque, e)
    }
  }
  const passarPara = async (oque: 'logistica' | 'loja') => {
    if (aviso.modo === 'amostra') return // a amostra do teste não passa a conversa para ninguém
    try {
      let time: { id: number; nome: string } | null = null
      if (oque === 'logistica') {
        time = cfg.conversa.logistica_time_id
          ? { id: cfg.conversa.logistica_time_id, nome: cfg.conversa.logistica_time_nome ?? 'Logística' }
          : timeDaLogistica(await api.times())
        if (!time) throw new ErroInterleads('nao_encontrado', 'A Interleads não tem um time chamado Logística.')
      } else if (cfg.conversa.loja_time_id) {
        time = { id: cfg.conversa.loja_time_id, nome: cfg.conversa.loja_time_nome ?? 'loja' }
      }
      if (!time) return
      await api.atribuir(conversa, { team_id: time.id })
      await anotar(banco, aviso.id, 'conversa_passada', { time_id: time.id, time_nome: time.nome }, registro)
    } catch (e) {
      await falhou(`passar a conversa (${oque})`, e)
    }
  }

  // a IA continua fora (menos quando o cliente escolhe a loja): a etiqueta sumiu? põe de novo
  if (decidido.resposta !== 'loja' && cfg.conversa.etiquetas_envio.includes(ETIQUETA_IA)) {
    try {
      const atuais = await api.etiquetasDaConversa(conversa)
      if (!atuais.includes(ETIQUETA_IA)) {
        await api.trocarEtiquetasDaConversa(conversa, somarEtiquetas(atuais, [ETIQUETA_IA]))
        await anotar(banco, aviso.id, 'etiqueta_reposta', { etiqueta: ETIQUETA_IA }, registro)
      }
    } catch (e) {
      await falhou('conferir a etiqueta', e)
    }
  }

  const m = cfg.mensagens
  switch (decidido.resposta) {
    case 'confirmou':
      await mandar('confirma', { content: textoDoFluxo(m.confirma, dados) })
      break
    case 'nao_confirmou':
      await mandar('nao_confirma', { content: textoDoFluxo(m.nao_confirma, dados) })
      await passarPara('logistica')
      break
    case 'outro_assunto':
      await mandar(
        'outro_assunto',
        mensagemComBotoes(textoDoFluxo(m.outro_assunto.texto, dados), [m.outro_assunto.botao_loja, m.outro_assunto.botao_logistica]),
        true,
      )
      break
    case 'loja':
      // a IA volta: só a etiqueta que a PLATAFORMA pôs sai (a que já estava fica)
      const posta = decidido.agente_off_posta ?? aviso.agente_off_posta
      const tirada = decidido.agente_off_tirada_em !== undefined ? decidido.agente_off_tirada_em : aviso.agente_off_tirada_em
      if (posta && !tirada) {
        try {
          const atuais = await api.etiquetasDaConversa(conversa)
          if (atuais.includes(ETIQUETA_IA))
            await api.trocarEtiquetasDaConversa(conversa, atuais.filter((x) => x !== ETIQUETA_IA))
          await anotar(banco, aviso.id, 'ia_devolvida', { porque: 'loja' }, registro)
        } catch (e) {
          await falhou('devolver a IA', e)
        }
      }
      await mandar('loja', { content: textoDoFluxo(m.loja, dados) })
      await passarPara('loja')
      break
    case 'logistica':
      await mandar('logistica', { content: textoDoFluxo(m.logistica, dados) })
      await passarPara('logistica')
      break
    case 'texto':
      await mandar(
        'lembrete',
        mensagemComBotoes(
          textoDoFluxo(m.lembrete, dados),
          (aviso.botoes ?? []).map((b) => b.titulo),
        ),
        true,
      )
      break
    case 'texto_depois_lembrete':
      // nada automático: a conversa vai para a logística (a IA continua fora)
      await passarPara('logistica')
      break
    // revisão r1: texto depois de um botão que já fechou a conversa (confirmou, não
    // confirmou, logística) ou depois de ir para a logística — só fica registrado, sem
    // nada automático por cima do atendimento; a IA segue fora (a etiqueta conferida acima)
    case 'so_registro':
      break
  }
}

// ----------------------------------------------------------------------------
// O fim do fluxo
// ----------------------------------------------------------------------------
export async function encerrarFluxos(banco: Banco, api: Interleads, registro: Registro = () => {}): Promise<number> {
  const lista = await porta<{ id: number; conversa_id: number | null }[]>(banco, 'plt_fn_aviso_entrega_para_encerrar', {})
  let devolvidas = 0
  for (const a of lista ?? []) {
    try {
      if (a.conversa_id !== null) {
        const atuais = await api.etiquetasDaConversa(a.conversa_id)
        if (atuais.includes(ETIQUETA_IA))
          await api.trocarEtiquetasDaConversa(a.conversa_id, atuais.filter((x) => x !== ETIQUETA_IA))
      }
      await anotar(banco, a.id, 'ia_devolvida', { porque: 'fim_do_fluxo' }, registro)
      await anotar(banco, a.id, 'fim_do_fluxo', {}, registro)
      devolvidas += 1
    } catch (e) {
      // fica aberto: a próxima chamada tenta de novo
      await anotar(banco, a.id, 'falha_interleads', { etapa: 'devolver a IA', motivo: mensagemDoErro(e) }, registro)
    }
  }
  return devolvidas
}
