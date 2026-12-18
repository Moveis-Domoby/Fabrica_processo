/**
 * A gravação das chamadas (SESSAO-64) — as regras puras, num lugar só (o
 * espelho das regras do banco e da função `chat-gravacao`). Leve: entra no
 * pedaço da tela da chamada; o gravador de verdade só baixa ao tocar "Gravar".
 */

/** O mesmo desenho de e-mail do banco (plt_chat_gravacoes_destino_ck). */
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/

export const normalizarEmail = (s: string) => s.trim().toLowerCase()

export function emailValido(s: string): boolean {
  const e = normalizarEmail(s)
  return e.length <= 254 && EMAIL.test(e)
}

export function ehDaEmpresa(email: string, dominio: string): boolean {
  return normalizarEmail(email).split('@')[1] === dominio.toLowerCase()
}

export type Formato = 'mp4' | 'webm'
export interface FormatoEscolhido {
  mime: string
  formato: Formato
}

/**
 * MP4 primeiro (abre em qualquer lugar: celular, Windows, Mac, o próprio
 * Drive); WebM quando o navegador não grava MP4. Áudio: AAC no MP4 (o mais
 * aceito) e Opus no WebM.
 */
export const CANDIDATOS_VIDEO = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4;codecs=avc1,opus',
  'video/mp4',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=vp9,opus',
  'video/webm',
] as const
/**
 * ↩️ SESSAO-72 (o dono, 04/12: "coloca para baixar em webm e converte para MP4
 * quando subir para o Drive"): na VOZ, WebM primeiro. O Chrome, no MP4, ignora
 * o pedido de qualidade e grava o áudio a 96 kbit/s (medido: 43 MB por hora);
 * no WebM ele respeita os 48 kbit/s mono (~22 MB por hora). O WebM do navegador
 * sai sem a duração no cabeçalho — a troca para MP4 (sem recomprimir, mesmo
 * tamanho, com a duração) é um passo do n8n, preparado e desligado até o
 * servidor ter o programa de conversão (ver o handoff da SESSAO-72).
 */
export const CANDIDATOS_AUDIO = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4;codecs=opus',
  'audio/mp4',
] as const

/** Só para a vitrine e os testes: obriga o caminho do WebM. */
let soWebm = false
export function forcarWebm(sim: boolean) {
  soWebm = sim
}

/** Todos os formatos que o navegador DIZ que grava, na ordem de preferência (o gravador testa de verdade). */
export function formatosAceitos(
  video: boolean,
  suporta?: (mime: string) => boolean,
): FormatoEscolhido[] {
  const teste =
    suporta ??
    ((m: string) =>
      typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
        ? MediaRecorder.isTypeSupported(m)
        : false)
  const lista: FormatoEscolhido[] = []
  for (const mime of video ? CANDIDATOS_VIDEO : CANDIDATOS_AUDIO) {
    const formato: Formato = mime.includes('mp4') ? 'mp4' : 'webm'
    if (soWebm && formato === 'mp4') continue
    if (teste(mime)) lista.push({ mime, formato })
  }
  return lista
}

export function escolherFormato(
  video: boolean,
  suporta?: (mime: string) => boolean,
): FormatoEscolhido | null {
  const teste =
    suporta ??
    ((m: string) =>
      typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
        ? MediaRecorder.isTypeSupported(m)
        : false)
  for (const mime of video ? CANDIDATOS_VIDEO : CANDIDATOS_AUDIO) {
    const formato: Formato = mime.includes('mp4') ? 'mp4' : 'webm'
    if (soWebm && formato === 'mp4') continue
    if (teste(mime)) return { mime, formato }
  }
  return null
}

/** O que falta para gravar aqui; null = dá para gravar. */
export function porqueNaoGrava(video: boolean): string | null {
  const g = globalThis as unknown as Record<string, unknown>
  const semAudio =
    typeof g.AudioContext === 'undefined' && typeof g.webkitAudioContext === 'undefined'
  const semCanvas =
    video &&
    (typeof HTMLCanvasElement === 'undefined' ||
      typeof HTMLCanvasElement.prototype.captureStream !== 'function')
  if (typeof MediaRecorder === 'undefined' || semAudio || semCanvas || !escolherFormato(video)) {
    return 'Este navegador não consegue gravar chamadas. Use o Chrome ou o Edge (no computador ou no Android).'
  }
  return null
}

// ----------------------------------------------------------------------------
// Tamanhos e tempos (o que a tela mostra)
// ----------------------------------------------------------------------------
/** O envio do Google aceita partes múltiplas de 256 kB. */
export const PARTE_MINIMA = 256 * 1024
/** Parte do envio direto: 8 MB (32 × 256 kB). */
export const PARTE_DIRETO = 32 * PARTE_MINIMA
/** Parte do plano B (passa pela função do servidor): 4 MB. */
export const PARTE_PELO_SERVIDOR = 16 * PARTE_MINIMA
/**
 * Vídeo: 1280×720 a no máximo 24 quadros. ↩️ SESSAO-72: ~700 kbit/s (era 1,2
 * Mbit/s — 4,5 MB por 35 s no teste do dono): a grade da chamada mexe pouco;
 * ≈ 340 MB por hora com o som.
 */
export const VIDEO_LARGURA = 1280
export const VIDEO_ALTURA = 720
export const VIDEO_QUADROS = 24
export const VIDEO_BITS = 700_000
/**
 * Áudio: ~48 kbit/s, MONO (↩️ SESSAO-72: o arquivo do teste do dono saiu com 2
 * canais iguais a 96 kbit/s — o misturador agora entrega um canal só; a voz
 * vai em WebM, que respeita os 48 kbit/s: ≈ 22 MB por hora). No vídeo (MP4) o
 * Chrome fixa o som em 96 kbit/s, mono.
 */
export const AUDIO_BITS = 48_000
/** Se a rede some de vez, a memória segura até ~350 MB do que não subiu (≈ 40 min de vídeo). */
export const MEMORIA_MAXIMA = 350 * 1024 * 1024

export function tamanhoLegivel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(0, Math.round(bytes / 1024))} kB`
  const mb = bytes / (1024 * 1024)
  return mb < 10 ? `${mb.toFixed(1).replace('.', ',')} MB` : `${Math.round(mb)} MB`
}

export function duracaoLegivel(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`
  if (m > 0) return `${m} min`
  return `${s} s`
}

/** "12:03" / "1:02:03" — o cronômetro de quem grava. */
export function cronometroGravacao(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

// ----------------------------------------------------------------------------
// Para a JUNÇÃO (SESSAO-66): o texto do aviso na linha do tempo da conversa
// ----------------------------------------------------------------------------
export interface DadosAvisoGravacao {
  por_nome: string
  video: boolean
  situacao: 'gravando' | 'enviando' | 'concluida' | 'falhou'
  duracao_s?: number | null
  /** true quando quem lê é quem gravou. */
  souEu?: boolean
}

/**
 * "⏺ Ana Souza gravou a chamada de vídeo (12 min)" — o aviso "Fulano gravou a
 * chamada" que a junção põe na linha do tempo da conversa.
 */
export function textoDaGravacao(d: DadosAvisoGravacao): string {
  const quem = d.souEu ? 'Você' : d.por_nome || 'Alguém'
  const tipo = d.video ? 'de vídeo' : 'de voz'
  if (d.situacao === 'gravando' || d.situacao === 'enviando') {
    return `⏺ ${quem} ${d.souEu ? 'está gravando' : 'está gravando'} a chamada ${tipo}`
  }
  if (d.situacao === 'falhou')
    return `⏺ A gravação da chamada ${tipo} de ${quem === 'Você' ? 'você' : quem} foi interrompida`
  const duracao = d.duracao_s != null && d.duracao_s > 0 ? ` (${duracaoLegivel(d.duracao_s)})` : ''
  return `⏺ ${quem} gravou a chamada ${tipo}${duracao}`
}

/** Mensagem humana para o que a função devolveu (nada de código na tela). */
export const MSG_GRAVADOR_FALHOU =
  'A gravação parou por um problema neste aparelho. A chamada continua normalmente.'
export const MSG_ENVIO_FALHOU =
  'A internet caiu por muito tempo e a gravação não terminou de subir. O que já tinha subido foi salvo no Drive da empresa.'
