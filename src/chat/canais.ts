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
export type OuvinteCanal = (evento: string, dados: Record<string, unknown>) => void
export type OuvinteStatus = (status: string) => void

interface Entrada {
  canal: RealtimeChannel | null
  ouvintes: Set<OuvinteCanal>
  ouvintesStatus: Set<OuvinteStatus>
  status: string
  saida: ReturnType<typeof setTimeout> | null
}

const registro = new Map<string, Entrada>()
const ESPERA_ANTES_DE_SAIR = 1500

/**
 * SESSAO-32 (Lei §2): a abertura do app lê tudo numa requisição ANTES de o
 * canal pessoal existir. Para nada escapar entre ler e ouvir, o canal entra
 * pedindo ao servidor a REPRISE do que saiu desde a leitura (Broadcast replay
 * dos canais privados). Usado uma vez, na 1ª conexão do tópico.
 */
const reprises = new Map<string, number>()
export function pedirReprise(topico: string, desdeMs: number) {
  reprises.set(topico, desdeMs)
}
/** O servidor reprisa no máximo 25 mensagens por entrada (documentação do Supabase). */
const REPRISE_LIMITE = 25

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

function avisarStatus(topico: string, entrada: Entrada, status: string) {
  entrada.status = status
  if (registro.get(topico) === entrada) marcarSituacao(topico, status)
  for (const ouvinte of entrada.ouvintesStatus) ouvinte(status)
}

async function conectar(topico: string, entrada: Entrada) {
  await aguardarCanalAntigoSair(topico)
  if (registro.get(topico) !== entrada || entrada.ouvintes.size === 0) return
  const desde = reprises.get(topico)
  reprises.delete(topico)
  const canal = supabase.channel(topico, {
    config:
      desde === undefined
        ? { private: true }
        : { private: true, broadcast: { replay: { since: desde, limit: REPRISE_LIMITE } } },
  })
  canal.on('broadcast', { event: '*' }, (mensagem) => {
    const dados = (mensagem.payload ?? {}) as Record<string, unknown>
    for (const ouvinte of entrada.ouvintes) ouvinte(String(mensagem.event), dados)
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
