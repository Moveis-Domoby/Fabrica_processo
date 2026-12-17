import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * Os canais PRIVADOS de websocket do chat (SESSAO-26): um por tópico, com
 * contagem de quem ouve. O banco empurra (Broadcast); o navegador só ouve.
 *
 *   plt-chat-u:{pessoa}   — os sinais da pessoa (badge, lista) — 1 por login
 *   plt-chat-c:{conversa} — as mensagens de UMA conversa aberta
 *
 * Por que um registro: `supabase.channel(t)` DEVOLVE o canal que já existe com
 * aquele tópico, e sair dele é assíncrono. Fechar e reabrir a conversa (ou o
 * StrictMode montando o efeito duas vezes) reaproveitaria um canal saindo —
 * e o `subscribe` de um canal nesse estado não faz nada, calado. Aqui: quem
 * volta em até 1,5 s reaproveita o canal vivo; depois disso ele sai de fato, e
 * um canal novo só nasce quando o antigo terminou de sair.
 */
/**
 * SESSAO-85: o terceiro argumento diz se o aviso é REPRISE (o servidor está
 * repetindo o que saiu enquanto o canal entrava ou estava fora) — quem age
 * sobre o "agora" (a janela da ligação) não pode tratar a reprise como novidade.
 */
export interface InfoAviso {
  reprise: boolean
}
export type OuvinteCanal = (evento: string, dados: Record<string, unknown>, info: InfoAviso) => void
export type OuvinteStatus = (status: string) => void

interface Entrada {
  canal: RealtimeChannel | null
  ouvintes: Set<OuvinteCanal>
  ouvintesStatus: Set<OuvinteStatus>
  status: string
  saida: ReturnType<typeof setTimeout> | null
  /** SESSAO-85: o canal entrou pedindo reprise — e pede de novo em toda reconexão. */
  comReprise: boolean
  /** Hora local do último aviso recebido (null = nenhum ainda). */
  ultimoAvisoEm: number | null
  /** Hora local em que o canal ficou SUBSCRIBED pela última vez. */
  entrouEm: number | null
}

const registro = new Map<string, Entrada>()
const ESPERA_ANTES_DE_SAIR = 1500

/**
 * SESSAO-32 (Lei §2): a abertura do app lê tudo numa requisição ANTES de o
 * canal pessoal existir. Para nada escapar entre ler e ouvir, o canal entra
 * pedindo ao servidor a REPRISE do que saiu desde a leitura (Broadcast replay
 * dos canais privados).
 *
 * ↩️ SESSAO-85 (a janela de ligação que voltava sozinha): o pedido de entrada
 * NÃO vale uma vez só — a biblioteca guarda o pedido e o REPETE em toda
 * reconexão (provado na 2.112.4: três entradas, as três com o mesmo "desde").
 * Cada queda de internet trazia de volta até 25 avisos antigos, com o "tocar"
 * de ligações que já tinham acabado. Agora, a cada queda, o pedido da próxima
 * entrada é trocado (`updateJoinPayload`) para "desde o último aviso recebido"
 * (na hora do servidor, com folga): só o que faltou.
 */
const reprises = new Map<string, number>()
export function pedirReprise(topico: string, desdeMs: number) {
  reprises.set(topico, desdeMs)
}
/** O servidor reprisa no máximo 25 mensagens por entrada (documentação do Supabase). */
const REPRISE_LIMITE = 25
/**
 * SESSAO-85: a folga da reprise na reconexão. O aviso chega um pouco depois de
 * sair do banco (e a hora do servidor é estimada): pedir a mais só repete o
 * último aviso (inofensivo — os ouvintes ignoram repetido); pedir a menos perde.
 */
export const FOLGA_REPRISE_MS = 5_000
/**
 * SESSAO-85: se o servidor não marcar a reprise (`meta.replayed`), vale como
 * reprise tudo o que chega enquanto o canal entra e até este tempo depois.
 */
export const JANELA_REPRISE_MS = 1_500

/** O tópico já está aberto (ou abrindo)? A reprise só vale para quem entra agora. */
export const canalAberto = (topico: string) => registro.has(topico)

/**
 * A hora do SERVIDOR (SESSAO-32): a reprise pede "desde quando" no relógio do
 * banco, e o relógio do tablet pode estar adiantado ou atrasado. A abertura
 * traz a hora do banco; daqui sai a diferença (a demora da resposta só deixa a
 * conta um pouco para trás — reprisar a mais é inofensivo, a menos não).
 */
let desvioDoServidorMs: number | null = null
export function acertarRelogio(agoraServidorMs: number) {
  desvioDoServidorMs = agoraServidorMs - Date.now()
}
/** null enquanto a hora do banco não chegou (abertura pelo caminho de reserva). */
export const horaDoServidor = (msLocal: number): number | null =>
  desvioDoServidorMs === null ? null : msLocal + desvioDoServidorMs

/**
 * "Ao vivo pausado" (Lei §10): a conexão de algum canal caiu e não voltou —
 * a tela avisa e oferece "atualizar" (nunca liga relógio). Fica ligado
 * enquanto houver canal fora do ar.
 */
const fora = new Set<string>()
const ouvintesPausa = new Set<() => void>()
function marcarSituacao(topico: string, status: string) {
  const antes = fora.size
  if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') fora.add(topico)
  else if (status === 'SUBSCRIBED') fora.delete(topico)
  if (fora.size !== antes) for (const avisar of ouvintesPausa) avisar()
}
export function assinarPausa(avisar: () => void): () => void {
  ouvintesPausa.add(avisar)
  return () => ouvintesPausa.delete(avisar)
}
export const aoVivoPausado = () => fora.size > 0

async function aguardarCanalAntigoSair(topico: string) {
  const alvo = `realtime:${topico}`
  for (let tentativa = 0; tentativa < 60; tentativa++) {
    if (!supabase.getChannels().some((c) => c.topic === alvo)) return
    await new Promise((resolver) => setTimeout(resolver, 50))
  }
}

/**
 * SESSAO-85: troca o "desde quando" da PRÓXIMA entrada do canal (a reconexão)
 * pelo último aviso recebido — mantendo o resto do pedido (privado, presença,
 * e a credencial, que a biblioteca guarda à parte e junta por cima).
 */
export function pedidoDaReconexao(atual: unknown, desdeServidorMs: number): { config: Record<string, unknown> } {
  const config = ((atual as { config?: Record<string, unknown> } | null)?.config ?? {}) as {
    broadcast?: Record<string, unknown>
  }
  return {
    config: {
      ...config,
      private: true,
      broadcast: {
        ...(config.broadcast ?? {}),
        replay: { since: desdeServidorMs - FOLGA_REPRISE_MS, limit: REPRISE_LIMITE },
      },
    },
  }
}

function reprisarSoOQueFaltou(entrada: Entrada) {
  const canal = entrada.canal
  if (!canal || !entrada.comReprise || entrada.ultimoAvisoEm === null) return
  const desde = horaDoServidor(entrada.ultimoAvisoEm)
  if (desde === null) return
  canal.updateJoinPayload(pedidoDaReconexao(canal.joinPush.payload(), desde))
}

function avisarStatus(topico: string, entrada: Entrada, status: string) {
  entrada.status = status
  if (status === 'SUBSCRIBED') entrada.entrouEm = Date.now()
  else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
    entrada.entrouEm = null
    reprisarSoOQueFaltou(entrada)
  }
  if (registro.get(topico) === entrada) marcarSituacao(topico, status)
  for (const ouvinte of entrada.ouvintesStatus) ouvinte(status)
}

async function conectar(topico: string, entrada: Entrada) {
  await aguardarCanalAntigoSair(topico)
  if (registro.get(topico) !== entrada || entrada.ouvintes.size === 0) return
  const desde = reprises.get(topico)
  reprises.delete(topico)
  entrada.comReprise = desde !== undefined
  const canal = supabase.channel(topico, {
    config:
      desde === undefined
        ? { private: true }
        : { private: true, broadcast: { replay: { since: desde, limit: REPRISE_LIMITE } } },
  })
  canal.on('broadcast', { event: '*' }, (mensagem) => {
    const dados = (mensagem.payload ?? {}) as Record<string, unknown>
    const agora = Date.now()
    entrada.ultimoAvisoEm = agora
    // SESSAO-85: a marca do servidor; sem ela, o que chega enquanto o canal
    // entra (ou logo depois) num canal que pediu reprise conta como reprise
    const marcada = (mensagem as { meta?: { replayed?: boolean } }).meta?.replayed === true
    const entrando = entrada.entrouEm === null || agora - entrada.entrouEm < JANELA_REPRISE_MS
    const info: InfoAviso = { reprise: marcada || (entrada.comReprise && entrando) }
    for (const ouvinte of entrada.ouvintes) ouvinte(String(mensagem.event), dados, info)
  })
  entrada.canal = canal
  canal.subscribe((status) => avisarStatus(topico, entrada, status))
}

/** Ouve um tópico enquanto precisar; devolve a função de parar de ouvir. */
export function ouvirCanal(
  topico: string,
  ouvinte: OuvinteCanal,
  aoStatus?: OuvinteStatus,
): () => void {
  let entrada = registro.get(topico)
  if (entrada?.saida) {
    clearTimeout(entrada.saida)
    entrada.saida = null
  }
  if (!entrada) {
    entrada = {
      canal: null,
      ouvintes: new Set(),
      ouvintesStatus: new Set(),
      status: 'CONECTANDO',
      saida: null,
      comReprise: false,
      ultimoAvisoEm: null,
      entrouEm: null,
    }
    registro.set(topico, entrada)
    entrada.ouvintes.add(ouvinte)
    void conectar(topico, entrada)
  } else {
    entrada.ouvintes.add(ouvinte)
  }
  if (aoStatus) {
    entrada.ouvintesStatus.add(aoStatus)
    aoStatus(entrada.status)
  }

  const minha = entrada
  return () => {
    minha.ouvintes.delete(ouvinte)
    if (aoStatus) minha.ouvintesStatus.delete(aoStatus)
    if (minha.ouvintes.size > 0 || minha.saida) return
    minha.saida = setTimeout(() => {
      minha.saida = null
      if (minha.ouvintes.size > 0) return
      registro.delete(topico)
      marcarSituacao(topico, 'SUBSCRIBED') // saiu de propósito: não conta como queda
      if (minha.canal) void supabase.removeChannel(minha.canal)
    }, ESPERA_ANTES_DE_SAIR)
  }
}

/**
 * SESSAO-60: transmite DO NAVEGADOR num tópico que a pessoa pode escrever —
 * só os efêmeros da conversa (digitando / gravando áudio; o banco confere).
 * Canal ainda não ouvindo: não manda (efêmero perdido não faz falta).
 */
export function transmitir(topico: string, evento: string, dados: Record<string, unknown>): void {
  const entrada = registro.get(topico)
  if (!entrada?.canal || entrada.status !== 'SUBSCRIBED') return
  void entrada.canal.send({ type: 'broadcast', event: evento, payload: dados })
}

export const topicoDaPessoa = (usuarioId: string) => `plt-chat-u:${usuarioId}`
export const topicoDaConversa = (conversaId: number) => `plt-chat-c:${conversaId}`
/** SESSAO-60: os efêmeros da conversa (o participante escreve e ouve). */
export const topicoDosEfemeros = (conversaId: number) => `plt-chat-e:${conversaId}`
