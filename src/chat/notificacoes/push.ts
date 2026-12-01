import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'

function mensagemDeErroDeRede(e: unknown, padrao: string): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : ''
  return m ? mensagemDeErro(m) : padrao
}

/**
 * Os avisos com o SISTEMA FECHADO (Web Push, SESSAO-66, P18), do lado do
 * navegador. Nada aqui roda sozinho: tudo nasce de um toque da pessoa
 * ("Ativar"), nunca um pedido de permissão do navegador de surpresa.
 *
 *   ativar(): permissão → service worker mínimo (/sw-avisos.js) → a chave
 *   pública do push (1 pedido à função chat-push) → a assinatura do navegador
 *   → grava no banco (uma porta). desativar(): o inverso.
 */

export type EstadoPush =
  | 'sem-suporte' //   navegador sem push (ex.: Safari antigo)
  | 'iphone-sem-instalar' // iPhone/iPad fora do app instalado na tela inicial
  | 'negado' //        a pessoa bloqueou os avisos no navegador
  | 'desligado' //     pode ligar
  | 'ligado' //        este aparelho recebe

const SW = '/sw-avisos.js'

export function ehIphone(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & { platform?: string } = navigator): boolean {
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1)
}

function instalado(): boolean {
  try {
    return (
      window.matchMedia?.('(display-mode: standalone)').matches === true ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  } catch {
    return false
  }
}

function temSuporte(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined'
}

/** Como está este aparelho (sem rede: só pergunta ao navegador). */
export async function estadoDoPush(): Promise<EstadoPush> {
  if (!temSuporte()) return ehIphone() && !instalado() ? 'iphone-sem-instalar' : 'sem-suporte'
  if (ehIphone() && !instalado()) return 'iphone-sem-instalar'
  if (Notification.permission === 'denied') return 'negado'
  try {
    const reg = await navigator.serviceWorker.getRegistration(SW)
    const assinatura = await reg?.pushManager.getSubscription()
    return assinatura && Notification.permission === 'granted' ? 'ligado' : 'desligado'
  } catch {
    return 'desligado'
  }
}

/** Um nome para o aparelho na lista de Meu Perfil ("Chrome no Android"). */
export function nomeDoAparelho(ua = navigator.userAgent): string {
  const navegador = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Chrome\//.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Navegador'
  const sistema = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iPhone'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'computador'
  return `${navegador} no ${sistema}`
}

function bytesDaChave(b64: string): Uint8Array<ArrayBuffer> {
  const s = b64.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function b64(buf: ArrayBuffer | null): string {
  if (!buf) return ''
  let s = ''
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const URL_FUNCAO = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/chat-push`

async function chavePublica(): Promise<string> {
  const r = await fetch(URL_FUNCAO, { headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' } })
  if (!r.ok) throw new Error('Os avisos com o sistema fechado ainda não foram ligados na plataforma. Fale com o administrador.')
  const { publica } = (await r.json()) as { publica?: string }
  if (!publica) throw new Error('Os avisos com o sistema fechado ainda não foram ligados na plataforma.')
  return publica
}

export const MSG_NEGADO =
  'Os avisos estão bloqueados neste navegador. Para liberar: toque no cadeado ao lado do endereço do site, em "Notificações", escolha "Permitir" e depois toque em Ativar de novo.'
export const MSG_IPHONE =
  'No iPhone, os avisos com o sistema fechado só funcionam com o app instalado: no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início". Abra o Domoby pelo ícone e ative aqui.'

/** Liga os avisos neste aparelho (sempre a partir de um toque). */
export async function ativarPush(): Promise<void> {
  if (ehIphone() && !instalado()) throw new Error(MSG_IPHONE)
  if (!temSuporte()) throw new Error('Este navegador não recebe avisos com o sistema fechado. Use o Chrome, o Edge ou o Firefox atualizados.')
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') throw new Error(MSG_NEGADO)
  try {
    const reg = await navigator.serviceWorker.register(SW, { scope: '/' })
    await navigator.serviceWorker.ready
    let assinatura = await reg.pushManager.getSubscription()
    if (!assinatura) {
      assinatura = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDaChave(await chavePublica()) })
    }
    const { error } = await supabase.rpc('plt_fn_chat_push_assinar', {
      p_endpoint: assinatura.endpoint,
      p_p256dh: b64(assinatura.getKey('p256dh')),
      p_auth: b64(assinatura.getKey('auth')),
      p_aparelho: nomeDoAparelho(),
    })
    if (error) throw new Error(error.message)
  } catch (e) {
    // SESSAO-67 (auditoria): a recusa do próprio navegador (serviço de avisos
    // fora, Brave…) vinha em inglês; diz o que fazer
    if (typeof DOMException !== 'undefined' && e instanceof DOMException) {
      throw new Error('Este navegador não conseguiu ligar os avisos. Tente pelo Chrome ou pelo Edge atualizados.', { cause: e })
    }
    throw new Error(mensagemDeErroDeRede(e, 'Não deu para ligar os avisos. Tente de novo.'), { cause: e })
  }
}

/** Desliga NESTE aparelho (cancela no navegador e apaga do banco). */
export async function desativarPush(): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration(SW)
  const assinatura = await reg?.pushManager.getSubscription()
  if (assinatura) {
    const { error } = await supabase.rpc('plt_fn_chat_push_cancelar', { p_endpoint: assinatura.endpoint })
    await assinatura.unsubscribe().catch(() => false)
    if (error) throw new Error(mensagemDeErroDeRede(error, 'Não deu para desligar os avisos. Tente de novo.'))
  }
}

export interface AparelhoAssinado {
  id: number
  aparelho: string | null
  criada_em: string
  usada_em: string | null
  /** o fim do endereço do aparelho (a porta nunca devolve o endereço inteiro) */
  endpoint_fim?: string | null
  /** revisão r1: é ESTE navegador (o fim do endereço bate com a assinatura daqui) */
  este?: boolean
}

/** O endereço da assinatura DESTE navegador (sem rede: pergunta ao navegador). */
async function enderecoDaqui(): Promise<string | null> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration(SW)
    return (await reg?.pushManager.getSubscription())?.endpoint ?? null
  } catch {
    return null
  }
}

/** Os meus aparelhos com aviso ligado (só no clique, em Meu Perfil) — marca este. */
export async function lerMeusAparelhos(): Promise<AparelhoAssinado[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_push_meus')
  if (error) throw new Error(mensagemDeErroDeRede(error, 'Não deu para ler os aparelhos.'))
  const daqui = await enderecoDaqui()
  return ((data ?? []) as AparelhoAssinado[]).map((a) => ({
    ...a,
    este: Boolean(daqui && a.endpoint_fim && daqui.endsWith(a.endpoint_fim)),
  }))
}

/**
 * Desliga um aparelho da lista. Revisão r1: se for ESTE, desliga de verdade
 * (cancela no navegador e apaga no banco) — só apagar a linha deixava o
 * navegador achando que recebia push, e ele ficava sem aviso nenhum.
 */
export async function desligarAparelho(a: Pick<AparelhoAssinado, 'id' | 'este'>): Promise<void> {
  if (a.este) {
    await desativarPush()
    return
  }
  const { error } = await supabase.rpc('plt_fn_chat_push_cancelar', { p_id: a.id })
  if (error) throw new Error(mensagemDeErroDeRede(error, 'Não deu para desligar este aparelho.'))
}

const CHAVE_CONVITE = 'plt-chat-convite-avisos'
/** O convite discreto do chat: "Agora não" esconde por 30 dias. */
export function conviteDispensado(agora = Date.now()): boolean {
  try {
    const ate = Number(localStorage.getItem(CHAVE_CONVITE) ?? 0)
    return ate > agora
  } catch {
    return false
  }
}
export function dispensarConvite(agora = Date.now()) {
  try {
    localStorage.setItem(CHAVE_CONVITE, String(agora + 30 * 24 * 3600 * 1000))
  } catch {
    /* sem armazenamento: o convite volta na próxima vez */
  }
}
