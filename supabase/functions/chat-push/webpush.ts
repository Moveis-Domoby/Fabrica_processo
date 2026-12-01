// ============================================================================
// Web Push escrito à mão (SESSAO-66) — só Web Crypto, nenhuma biblioteca.
//
//   · VAPID (RFC 8292): um JWT ES256 assinado com a chave privada da empresa,
//     que o serviço de push do navegador (Google, Mozilla, Apple, Microsoft)
//     confere com a chave pública que o navegador recebeu ao assinar.
//   · O conteúdo cifrado para AQUELE navegador (RFC 8291, aes128gcm): só o
//     navegador que assinou lê; o serviço de push só repassa.
//
// Roda igual no Deno (função do servidor) e no Node 20+ (os testes do Vitest).
// ============================================================================

type Bytes = Uint8Array<ArrayBuffer>
const enc = new TextEncoder()

export function b64url(bytes: Bytes): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function deB64url(texto: string): Bytes {
  const s = texto.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function juntar(...partes: Bytes[]): Bytes {
  const total = partes.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let i = 0
  for (const p of partes) {
    out.set(p, i)
    i += p.length
  }
  return out
}

/** A chave privada VAPID (d, 32 bytes) + a pública (65 bytes, 0x04‖x‖y) → chave de assinar. */
async function chaveDeAssinar(publica: Bytes, privada: Bytes): Promise<CryptoKey> {
  if (publica.length !== 65 || publica[0] !== 4 || privada.length !== 32) {
    throw new Error('Chaves VAPID em formato inesperado (pública 65 bytes, privada 32 bytes, base64url).')
  }
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: b64url(publica.slice(1, 33)),
      y: b64url(publica.slice(33, 65)),
      d: b64url(privada),
      ext: false,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
}

/** O cabeçalho Authorization do VAPID para um endereço de push. */
export async function cabecalhoVapid(
  endpoint: string,
  vapid: { publica: string; privada: string; contato: string },
  agoraS = Math.floor(Date.now() / 1000),
): Promise<string> {
  const publica = deB64url(vapid.publica)
  const chave = await chaveDeAssinar(publica, deB64url(vapid.privada))
  const cab = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const sub = vapid.contato.startsWith('mailto:') || vapid.contato.startsWith('https:') ? vapid.contato : `mailto:${vapid.contato}`
  const corpo = b64url(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: agoraS + 12 * 3600, sub })))
  const assinatura = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, enc.encode(`${cab}.${corpo}`)),
  )
  return `vapid t=${cab}.${corpo}.${b64url(assinatura)}, k=${vapid.publica}`
}

async function hkdf(sal: Bytes, ikm: Bytes, info: Bytes, tamanho: number): Promise<Bytes> {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, base, tamanho * 8))
}

/**
 * Cifra o conteúdo para um navegador (RFC 8291 + RFC 8188, um registro só).
 * `p256dh` e `auth` são as chaves que o navegador entregou ao assinar.
 */
export async function cifrar(
  conteudo: Bytes,
  p256dh: string,
  auth: string,
  sorte: { sal?: Bytes; par?: CryptoKeyPair } = {},
): Promise<Bytes> {
  const uaPublica = deB64url(p256dh)
  const segredoAuth = deB64url(auth)
  const par =
    sorte.par ??
    ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair)
  const asPublica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey))
  const chaveUa = await crypto.subtle.importKey('raw', uaPublica, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveUa }, par.privateKey, 256))
  const ikm = await hkdf(segredoAuth, ecdh, juntar(enc.encode('WebPush: info\0'), uaPublica, asPublica), 32)
  const sal = sorte.sal ?? crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const chave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, chave, juntar(conteudo, new Uint8Array([2]))),
  )
  const rs = new Uint8Array([0, 0, 16, 0]) // 4096
  return juntar(sal, rs, new Uint8Array([asPublica.length]), asPublica, cifrado)
}

export interface EnvioPush {
  endpoint: string
  p256dh: string
  auth: string
  conteudo: unknown
  /** segundos que o serviço guarda se o aparelho estiver desligado */
  ttl: number
  urgencia: 'high' | 'normal'
  /** o serviço troca o aviso pendente de mesmo tópico (agrupar por conversa) */
  topico?: string
}

/** Monta o pedido HTTP para o serviço de push (quem chama faz o fetch). */
export async function montarPedido(
  envio: EnvioPush,
  vapid: { publica: string; privada: string; contato: string },
): Promise<{ url: string; init: RequestInit }> {
  const corpo = await cifrar(enc.encode(JSON.stringify(envio.conteudo)), envio.p256dh, envio.auth)
  const cab: Record<string, string> = {
    Authorization: await cabecalhoVapid(envio.endpoint, vapid),
    'Content-Encoding': 'aes128gcm',
    'Content-Type': 'application/octet-stream',
    TTL: String(envio.ttl),
    Urgency: envio.urgencia,
  }
  if (envio.topico) cab.Topic = envio.topico.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32)
  return { url: envio.endpoint, init: { method: 'POST', headers: cab, body: corpo } }
}
