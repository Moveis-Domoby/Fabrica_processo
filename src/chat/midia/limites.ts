/**
 * As regras dos arquivos do chat (SESSAO-61 · P6 e P7) — num lugar só. O banco
 * confere tudo de novo (o navegador pode ser enganado); aqui é para a pessoa
 * saber ANTES de enviar.
 */
export const BALDE_CHAT = 'plt-chat'
export const LIMITE_BYTES = 25 * 1024 * 1024
export const MAX_ARQUIVOS = 10
export const AUDIO_MAX_S = 15 * 60
export const AUDIO_AVISO_S = 14 * 60
export const AUDIO_MIN_MS = 1000

/** P6: programas e instaladores (pela extensão). SESSAO-67 (auditoria): + os scripts e atalhos do Windows. */
export const EXTENSOES_BLOQUEADAS = [
  'exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'ps1', 'vbs', 'js', 'jar', 'apk', 'dll', 'lnk',
  'hta', 'wsf', 'vbe', 'jse', 'msc', 'reg', 'cpl', 'pif', 'scf',
] as const

const MIMES_BLOQUEADOS = new Set([
  'application/x-msdownload', 'application/x-msdos-program', 'application/x-ms-installer',
  'application/x-msi', 'application/vnd.microsoft.portable-executable', 'application/x-dosexec',
  'application/x-bat', 'application/x-ms-shortcut', 'application/java-archive',
  'application/vnd.android.package-archive', 'application/javascript', 'text/javascript',
  'application/x-javascript', 'text/vbscript',
])

/** SESSAO-67 (auditoria): sem os pontos e espaços do fim — o Windows os ignora ("script.bat." roda). */
function semPontoFinal(nome: string): string {
  return nome.replace(/[.\s]+$/, '')
}

export function extensaoDe(nome: string): string {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(semPontoFinal(nome))
  return m ? m[1].toLowerCase() : ''
}

/** O tipo sem os parâmetros ("audio/webm;codecs=opus" → "audio/webm"), minúsculo. */
export function mimeBase(mime: string): string {
  return (mime.split(';')[0] ?? '').trim().toLowerCase()
}

/** O tipo que vai ao armário e ao banco: o do navegador, ou um seguro quando ele não sabe. */
export function mimeDoArquivo(arquivo: { type: string }): string {
  const m = mimeBase(arquivo.type)
  return /^[a-z0-9.+-]{1,40}\/[a-z0-9.+-]{1,80}$/.test(m) ? m : 'application/octet-stream'
}

/**
 * O nome que aparece na conversa: sem barras nem caracteres de controle, até
 * 120 letras (guardando a extensão). O arquivo no armário NUNCA usa este nome
 * (o caminho é um código único) — é só o que a pessoa lê.
 */
export function nomeLimpo(nome: string): string {
  // eslint-disable-next-line no-control-regex -- é exatamente o controle que sai
  const base = semPontoFinal(nome.replace(/[\u0000-\u001f\u007f/\\]/g, '_')).trim() || 'arquivo'
  if (base.length <= 120) return base
  const ext = extensaoDe(base)
  const corte = ext ? 120 - ext.length - 1 : 120
  return ext ? `${base.slice(0, corte)}.${ext}` : base.slice(0, 120)
}

/** SESSAO-67 (auditoria): o começo de um atalho do Windows (.lnk). */
const CABECA_ATALHO = [0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00]

/** Os primeiros bytes que denunciam um programa (Windows "MZ", Linux ELF, atalho do Windows). */
export function pareceExecutavel(cabeca: Uint8Array): boolean {
  if (cabeca.length >= 2 && cabeca[0] === 0x4d && cabeca[1] === 0x5a) return true // MZ (exe, dll, scr, com)
  if (cabeca.length >= CABECA_ATALHO.length && CABECA_ATALHO.every((b, i) => cabeca[i] === b)) return true // .lnk
  if (cabeca.length >= 4 && cabeca[0] === 0x7f && cabeca[1] === 0x45 && cabeca[2] === 0x4c && cabeca[3] === 0x46) return true // ELF
  return false
}

async function lerCabeca(arquivo: Blob): Promise<Uint8Array> {
  const pedaco = arquivo.slice(0, 8)
  if (typeof pedaco.arrayBuffer === 'function') return new Uint8Array(await pedaco.arrayBuffer())
  return new Promise((resolver) => {
    const leitor = new FileReader()
    leitor.onload = () => resolver(new Uint8Array(leitor.result as ArrayBuffer))
    leitor.onerror = () => resolver(new Uint8Array())
    leitor.readAsArrayBuffer(pedaco)
  })
}

/** Por que este arquivo não pode ir (ou null). Confere extensão, tipo, conteúdo e tamanho. */
export async function problemaDoArquivo(arquivo: File): Promise<string | null> {
  const ext = extensaoDe(arquivo.name)
  if ((EXTENSOES_BLOQUEADAS as readonly string[]).includes(ext) || MIMES_BLOQUEADOS.has(mimeBase(arquivo.type))) {
    return 'Programas e instaladores não podem ser enviados no chat (segurança).'
  }
  if (arquivo.size === 0) return 'O arquivo está vazio.'
  if (arquivo.size > LIMITE_BYTES) return `Passa de 25 MB (tem ${tamanhoLegivel(arquivo.size)}). Mande um link ou divida o arquivo.`
  if (pareceExecutavel(await lerCabeca(arquivo))) {
    return 'Este arquivo é um programa disfarçado — não pode ser enviado no chat (segurança).'
  }
  return null
}

/** "1,2 MB", "830 kB", "12 B". */
export function tamanhoLegivel(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024 / 1024).toFixed(2).replace('.', ',')} GB`
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} kB`
  return `${bytes} B`
}

/** Foto que o navegador sabe abrir e comprimir (GIF fica como está: perde a animação). */
export function ehFotoComprimivel(mime: string): boolean {
  return ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'].includes(mime)
}

/** Vai para a aba Mídia (foto ou vídeo que o navegador mostra). */
export function ehMidia(mime: string): boolean {
  return (mime.startsWith('image/') && mime !== 'image/svg+xml' && mime !== 'image/heic' && mime !== 'image/heif' && mime !== 'image/tiff')
    || mime === 'video/mp4' || mime === 'video/webm' || mime === 'video/quicktime'
}
