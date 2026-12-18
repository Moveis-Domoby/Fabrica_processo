// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · a credencial e o aviso do LiveKit — SESSAO-63
//
// Sem SDK: só a Web Crypto (existe no Deno, no Node e no navegador).
//
// · `assinarCredencial`: o JWT que deixa UMA pessoa entrar em UMA sala do
//   LiveKit — HS256 com o segredo da chave da API; validade curta (o
//   bastante para entrar: depois de conectado, o próprio LiveKit renova);
//   permissão mínima: entrar na sala certa, publicar e ouvir; nada de
//   administrar a sala, gravar ou listar salas.
// · `conferirAviso`: o aviso (webhook) do LiveKit chega com um JWT no
//   cabeçalho Authorization, assinado com o mesmo segredo, que traz o resumo
//   (sha256, base64) do corpo. Confere assinatura, emissor, validade e o
//   resumo — corpo trocado no caminho é recusado.
//
// O formato das salas é "plt-chamada-{id}" (o mesmo do banco).
// ============================================================================

const codificador = new TextEncoder()

function base64url(bytes: Uint8Array): string {
  let binario = ''
  for (const b of bytes) binario += String.fromCharCode(b)
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function deBase64url(texto: string): Uint8Array<ArrayBuffer> {
  const normal = texto.replace(/-/g, '+').replace(/_/g, '/')
  const binario = atob(normal + '='.repeat((4 - (normal.length % 4)) % 4))
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
  return bytes
}

const jsonBase64url = (valor: unknown) => base64url(codificador.encode(JSON.stringify(valor)))

async function chaveHmac(segredo: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', codificador.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

export interface PedidoCredencial {
  chave: string
  segredo: string
  sala: string
  /** A pessoa da plataforma (uuid): é a identidade dentro da sala. */
  identidade: string
  nome: string
  /** Segundos de validade (padrão: 10 minutos). */
  validadeS?: number
  /** Relógio (ms) — injetável no teste. */
  agoraMs?: number
}

export const VALIDADE_PADRAO_S = 600

export async function assinarCredencial(p: PedidoCredencial): Promise<string> {
  const agora = Math.floor((p.agoraMs ?? Date.now()) / 1000)
  const cabecalho = { alg: 'HS256', typ: 'JWT' }
  const corpo = {
    iss: p.chave,
    sub: p.identidade,
    name: p.nome,
    nbf: agora - 5,
    exp: agora + (p.validadeS ?? VALIDADE_PADRAO_S),
    video: {
      room: p.sala,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
      canPublishSources: ['microphone', 'camera', 'screen_share', 'screen_share_audio'],
      canUpdateOwnMetadata: false,
      // nada de: roomAdmin, roomCreate, roomList, roomRecord, ingressAdmin, hidden
    },
  }
  const conteudo = `${jsonBase64url(cabecalho)}.${jsonBase64url(corpo)}`
  const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(p.segredo), codificador.encode(conteudo))
  return `${conteudo}.${base64url(new Uint8Array(assinatura))}`
}

/** Lê o corpo de um JWT sem conferir (só para os testes e o diagnóstico). */
export function lerCorpoJwt(token: string): Record<string, unknown> {
  const partes = token.split('.')
  if (partes.length !== 3) throw new Error('não é um JWT')
  return JSON.parse(new TextDecoder().decode(deBase64url(partes[1])))
}

export interface AvisoLiveKit {
  evento: string
  sala: string | null
  identidade: string | null
}

export type ResultadoAviso = { ok: true; aviso: AvisoLiveKit } | { ok: false; motivo: string }

async function resumoBase64(corpo: string): Promise<string> {
  const resumo = new Uint8Array(await crypto.subtle.digest('SHA-256', codificador.encode(corpo)))
  let binario = ''
  for (const b of resumo) binario += String.fromCharCode(b)
  return btoa(binario)
}

export async function conferirAviso(
  autorizacao: string | null,
  corpo: string,
  chave: string,
  segredo: string,
  agoraMs: number = Date.now(),
): Promise<ResultadoAviso> {
  const token = (autorizacao ?? '').replace(/^Bearer\s+/i, '').trim()
  const partes = token.split('.')
  if (partes.length !== 3) return { ok: false, motivo: 'sem assinatura' }
  let cabecalho: Record<string, unknown>
  let reivindicacoes: Record<string, unknown>
  try {
    cabecalho = JSON.parse(new TextDecoder().decode(deBase64url(partes[0])))
    reivindicacoes = JSON.parse(new TextDecoder().decode(deBase64url(partes[1])))
  } catch {
    return { ok: false, motivo: 'assinatura ilegível' }
  }
  if (cabecalho.alg !== 'HS256') return { ok: false, motivo: 'algoritmo inesperado' }
  // SESSAO-67 (auditoria): assinatura em base64 malformado vira recusa (era erro 500)
  let valida = false
  try {
    valida = await crypto.subtle.verify(
      'HMAC',
      await chaveHmac(segredo),
      deBase64url(partes[2]),
      codificador.encode(`${partes[0]}.${partes[1]}`),
    )
  } catch {
    return { ok: false, motivo: 'assinatura ilegível' }
  }
  if (!valida) return { ok: false, motivo: 'assinatura não confere' }
  if (reivindicacoes.iss !== chave) return { ok: false, motivo: 'emissor diferente' }
  const agora = Math.floor(agoraMs / 1000)
  if (typeof reivindicacoes.exp === 'number' && agora > reivindicacoes.exp + 30) {
    return { ok: false, motivo: 'assinatura vencida' }
  }
  if (typeof reivindicacoes.nbf === 'number' && agora + 30 < reivindicacoes.nbf) {
    return { ok: false, motivo: 'assinatura do futuro' }
  }
  if (reivindicacoes.sha256 !== (await resumoBase64(corpo))) return { ok: false, motivo: 'corpo diferente do assinado' }

  let dados: Record<string, unknown>
  try {
    dados = JSON.parse(corpo)
  } catch {
    return { ok: false, motivo: 'corpo ilegível' }
  }
  const sala = (dados.room as { name?: unknown } | undefined)?.name
  const pessoa = (dados.participant as { identity?: unknown } | undefined)?.identity
  return {
    ok: true,
    aviso: {
      evento: String(dados.event ?? ''),
      sala: typeof sala === 'string' ? sala : null,
      identidade: typeof pessoa === 'string' ? pessoa : null,
    },
  }
}

/** Assina um aviso como o LiveKit assina (para os testes e a vitrine). */
export async function assinarAviso(corpo: string, chave: string, segredo: string, agoraMs = Date.now()) {
  const agora = Math.floor(agoraMs / 1000)
  const conteudo = `${jsonBase64url({ alg: 'HS256', typ: 'JWT' })}.${jsonBase64url({
    iss: chave,
    nbf: agora,
    exp: agora + 300,
    sha256: await resumoBase64(corpo),
  })}`
  const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(segredo), codificador.encode(conteudo))
  return `${conteudo}.${base64url(new Uint8Array(assinatura))}`
}

/**
 * SESSAO-68: o token de ADMINISTRAÇÃO mínimo para conferir a conta (a chave
 * "Chamadas" de Configurações → Chat): só listar salas, válido por 60 s. Não
 * entra em sala nenhuma, não cria nem grava nada.
 */
export async function assinarTokenConferir(chave: string, segredo: string, agoraMs = Date.now()): Promise<string> {
  const agora = Math.floor(agoraMs / 1000)
  const conteudo = `${jsonBase64url({ alg: 'HS256', typ: 'JWT' })}.${jsonBase64url({
    iss: chave,
    nbf: agora - 5,
    exp: agora + 60,
    video: { roomList: true },
  })}`
  const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(segredo), codificador.encode(conteudo))
  return `${conteudo}.${base64url(new Uint8Array(assinatura))}`
}

/**
 * SESSAO-72: o token de ADMINISTRAÇÃO mínimo para MODERAR (silenciar, tirar da
 * chamada): só a sala daquela chamada, válido por 60 s. Não cria, não lista
 * outras salas, não grava. Quem pode pedir isso já foi conferido no banco
 * (plt_fn_chat_chamada_moderar: quem administra o grupo).
 */
export async function assinarTokenModerar(chave: string, segredo: string, sala: string, agoraMs = Date.now()): Promise<string> {
  const agora = Math.floor(agoraMs / 1000)
  const conteudo = `${jsonBase64url({ alg: 'HS256', typ: 'JWT' })}.${jsonBase64url({
    iss: chave,
    nbf: agora - 5,
    exp: agora + 60,
    video: { room: sala, roomAdmin: true },
  })}`
  const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(segredo), codificador.encode(conteudo))
  return `${conteudo}.${base64url(new Uint8Array(assinatura))}`
}

/** O endereço HTTP da API do servidor (o do navegador é ws:// ou wss://). */
export function enderecoDaApi(url: string): string {
  return url.replace(/^ws(s?):\/\//i, 'http$1://').replace(/\/+$/, '')
}
