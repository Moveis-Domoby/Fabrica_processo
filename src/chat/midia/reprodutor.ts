import { useSyncExternalStore } from 'react'
import { ligarMini } from './miniAtivo'

/**
 * O reprodutor de áudio do chat (SESSAO-61): UM elemento de áudio para a
 * plataforma inteira — tocar um áudio para o que estava tocando (como no
 * WhatsApp); o áudio continua ao trocar de tela (o mini reprodutor); ao
 * acabar, toca o próximo áudio seguido da conversa. A velocidade (1×, 1,5×,
 * 2×) fica lembrada no aparelho. Fechar solta o arquivo da memória.
 */
export interface Faixa {
  mensagemId: number
  conversaId: number
  caminho: string
  autorNome: string
  autorFoto: string | null
  duracao_s: number
  minha: boolean
}

export interface ProximaFaixa {
  faixa: Faixa
  url: string
}

interface Opcoes {
  /** O próximo áudio seguido depois da faixa que acabou (chamado ao acabar). */
  seguinte?: (acabou: Faixa) => Promise<ProximaFaixa | null>
  /** Começou a tocar (a 1ª vez de um áudio dos outros marca "ouvido"). */
  aoComecar?: (faixa: Faixa) => void
}

export interface EstadoReprodutor {
  faixa: Faixa | null
  tocando: boolean
  carregando: boolean
  posicao: number
  velocidade: number
  erro: string | null
}

export const VELOCIDADES = [1, 1.5, 2] as const
const CHAVE_VELOCIDADE = 'plt-chat-audio-velocidade'

function velocidadeGuardada(): number {
  try {
    const v = Number(localStorage.getItem(CHAVE_VELOCIDADE))
    return (VELOCIDADES as readonly number[]).includes(v) ? v : 1
  } catch {
    return 1
  }
}

let estado: EstadoReprodutor = { faixa: null, tocando: false, carregando: false, posicao: 0, velocidade: velocidadeGuardada(), erro: null }
let opcoes: Opcoes = {}
let audio: HTMLAudioElement | null = null
const ouvintes = new Set<() => void>()

function mudar(parte: Partial<EstadoReprodutor>) {
  estado = { ...estado, ...parte }
  for (const o of ouvintes) o()
}

function elemento(): HTMLAudioElement {
  if (audio) return audio
  const a = new Audio()
  a.preload = 'auto'
  a.addEventListener('timeupdate', () => mudar({ posicao: a.currentTime }))
  a.addEventListener('playing', () => mudar({ tocando: true, carregando: false, erro: null }))
  a.addEventListener('waiting', () => mudar({ carregando: true }))
  a.addEventListener('pause', () => mudar({ tocando: false }))
  a.addEventListener('ended', () => void aoAcabar())
  a.addEventListener('error', () => {
    if (!a.getAttribute('src')) return
    // SESSAO-67 (auditoria): formato que o aparelho não toca (código 4) não é culpa da internet
    const erro =
      a.error?.code === 4
        ? 'Este aparelho não toca este formato de áudio. Baixe o áudio para ouvir.'
        : 'Não deu para tocar este áudio. Confira a internet e toque de novo.'
    mudar({ tocando: false, carregando: false, erro })
  })
  audio = a
  return a
}

async function aoAcabar() {
  const fim = estado.faixa
  const seguinte = opcoes.seguinte
  mudar({ tocando: false, posicao: 0 })
  if (!fim || !seguinte) return
  try {
    const prox = await seguinte(fim)
    // a pessoa pode ter tocado outro enquanto o próximo era procurado
    if (prox && estado.faixa?.mensagemId === fim.mensagemId) tocar(prox.faixa, prox.url, { ...opcoes })
  } catch {
    // sem o próximo: para aqui
  }
}

/** Toca (ou continua) um áudio. `aPartirDe`: o ponto da onda tocado (segundos). */
export function tocar(faixa: Faixa, url: string, novas: Opcoes = {}, aPartirDe?: number) {
  const a = elemento()
  opcoes = novas
  const mesma = estado.faixa?.mensagemId === faixa.mensagemId && a.getAttribute('src') === url
  if (!mesma) {
    a.src = url
    mudar({ faixa, posicao: aPartirDe ?? 0, carregando: true, erro: null })
    ligarMini()
  }
  if (aPartirDe !== undefined) a.currentTime = aPartirDe
  a.playbackRate = estado.velocidade
  const promessa = a.play()
  if (promessa) {
    promessa.catch((e: unknown) => {
      if ((e as { name?: string })?.name === 'AbortError') return
      mudar({ tocando: false, carregando: false, erro: 'O navegador não deixou tocar. Toque no ▶ de novo.' })
    })
  }
  if (!mesma || estado.posicao === 0) opcoes.aoComecar?.(faixa)
}

export function pausar() {
  audio?.pause()
}

/** Continua o que está carregado (o ▶ do mini reprodutor). */
export function continuar() {
  const a = audio
  if (!a || !estado.faixa || !a.getAttribute('src')) return
  a.playbackRate = estado.velocidade
  void a.play().catch(() => mudar({ erro: 'O navegador não deixou tocar. Toque no ▶ de novo.' }))
}

/** Pular para um ponto (a onda clicada ou arrastada). */
export function pular(segundos: number) {
  const a = audio
  if (!a || !estado.faixa) return
  const alvo = Math.max(0, Math.min(segundos, estado.faixa.duracao_s))
  a.currentTime = alvo
  mudar({ posicao: alvo })
}

export function trocarVelocidade(): number {
  const i = VELOCIDADES.indexOf(estado.velocidade as (typeof VELOCIDADES)[number])
  const nova = VELOCIDADES[(i + 1) % VELOCIDADES.length]
  try {
    localStorage.setItem(CHAVE_VELOCIDADE, String(nova))
  } catch {
    // aparelho sem armazenamento: vale só agora
  }
  if (audio) audio.playbackRate = nova
  mudar({ velocidade: nova })
  return nova
}

/** Fecha o reprodutor: para e solta o arquivo da memória. */
export function fechar() {
  const a = audio
  if (a) {
    a.pause()
    a.removeAttribute('src')
    a.load()
  }
  opcoes = {}
  mudar({ faixa: null, tocando: false, carregando: false, posicao: 0, erro: null })
}

export function estadoAtual(): EstadoReprodutor {
  return estado
}

function assinar(o: () => void) {
  ouvintes.add(o)
  return () => {
    ouvintes.delete(o)
  }
}

export function useReprodutor(): EstadoReprodutor {
  return useSyncExternalStore(assinar, () => estado)
}

/** As bolhas de áudio à vista (o mini reprodutor aparece quando a do áudio tocando sai da tela). */
const bolhasNaTela = new Map<number, number>()
export function bolhaMontada(mensagemId: number): () => void {
  bolhasNaTela.set(mensagemId, (bolhasNaTela.get(mensagemId) ?? 0) + 1)
  mudar({})
  return () => {
    const n = (bolhasNaTela.get(mensagemId) ?? 1) - 1
    if (n <= 0) bolhasNaTela.delete(mensagemId)
    else bolhasNaTela.set(mensagemId, n)
    mudar({})
  }
}
export function bolhaNaTela(mensagemId: number | undefined): boolean {
  return mensagemId !== undefined && bolhasNaTela.has(mensagemId)
}
