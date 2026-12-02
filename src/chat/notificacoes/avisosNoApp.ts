import { previaDoTipo } from '../mensagem/previa'
import type { SinalMensagem } from '../tipos'
import { recursosAgora } from '../recursos'

/**
 * As notificações DENTRO do app (SESSAO-66, P18) — sem rede nenhuma além do
 * som (3,9 kB, baixado só na 1ª vez que precisar tocar):
 *
 *   · som curto e leve quando chega mensagem e a aba está escondida ou a
 *     conversa não está aberta (conversa silenciada não toca; menção toca);
 *   · o contador no título da aba: "(3) Domoby";
 *   · o aviso do navegador quando a aba está aberta mas ESCONDIDA (nome,
 *     prévia pelo tipo, foto; tocar abre a conversa). A etiqueta é a mesma do
 *     push ("c-{conversa}"): se o push também chegar, o aparelho mostra UM.
 */

const CHAVE_SOM = 'plt-chat-som'
let audio: HTMLAudioElement | null = null
let ultimoSom = 0

/** O som está ligado neste aparelho? (Meu Perfil desliga.) */
export function somLigado(): boolean {
  try {
    return localStorage.getItem(CHAVE_SOM) !== 'desligado'
  } catch {
    return true
  }
}

export function definirSom(ligado: boolean) {
  try {
    if (ligado) localStorage.removeItem(CHAVE_SOM)
    else localStorage.setItem(CHAVE_SOM, 'desligado')
  } catch {
    /* navegador sem armazenamento: o som segue o padrão (ligado) */
  }
}

/** Toca o "plim" (no máximo 1 a cada 2 s — dez mensagens seguidas não viram uma sirene). */
export function tocarSom(agora = Date.now()): boolean {
  if (!somLigado() || agora - ultimoSom < 2000) return false
  ultimoSom = agora
  try {
    audio ??= new Audio('/sons/mensagem.wav')
    audio.volume = 0.6
    audio.currentTime = 0
    // o navegador pode recusar som antes do 1º toque na página: fica calado
    void audio.play()?.catch(() => undefined)
    return true
  } catch {
    return false
  }
}

/** Só nos testes: volta ao começo (sem o "1 a cada 2 s"). */
export function _zerarSom() {
  ultimoSom = 0
  audio = null
}

const MARCA = /^\(\d+\+?\) /

/** "(3) Domoby" — o contador no título da aba (some no zero). */
export function tituloComContador(tituloAtual: string, naoLidas: number): string {
  const base = tituloAtual.replace(MARCA, '')
  if (naoLidas <= 0) return base
  return `(${naoLidas > 99 ? '99+' : naoLidas}) ${base}`
}

export interface AvisoNavegador {
  titulo: string
  corpo: string
  icone: string | null
  etiqueta: string
  url: string
}

/** O texto do aviso de uma mensagem (o mesmo vocabulário da lista). */
export function avisoDaMensagem(sinal: SinalMensagem, urlFoto: (c: string | null) => string | null): AvisoNavegador {
  const previa = previaDoTipo({ tipo: sinal.tipo, texto: sinal.previa, previaDados: sinal.previa_dados ?? null })
  const particular = sinal.tipo_conversa === 'particular'
  const autor = sinal.autor_nome || 'Alguém'
  return {
    titulo: particular ? autor : sinal.nome_conversa || 'Conversa',
    corpo: `${sinal.menciona ? 'Mencionou você · ' : ''}${particular ? previa : `${autor}: ${previa}`}`.slice(0, 180),
    icone: urlFoto(sinal.autor_foto) ?? '/icones/domoby-192.png',
    etiqueta: `c-${sinal.conversa_id}`,
    url: `/inicio/chat?c=${sinal.conversa_id}`,
  }
}

/**
 * Mostra o aviso do navegador (só com a permissão já dada — nunca pede aqui).
 * Pelo service worker quando ele existe (no Android o `new Notification` não
 * funciona); senão, pelo aviso simples da página.
 */
export async function mostrarAvisoNavegador(aviso: AvisoNavegador, abrir: (url: string) => void): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  const opcoes: NotificationOptions & { renotify?: boolean } = {
    body: aviso.corpo,
    icon: aviso.icone ?? undefined,
    badge: '/icones/domoby-mascara-192.png',
    tag: aviso.etiqueta,
    renotify: true,
    data: { url: aviso.url },
  }
  try {
    const registro = await navigator.serviceWorker?.getRegistration?.()
    // este aparelho recebe o push: o aviso do sistema vem por ele (mesma
    // etiqueta) — a página não mostra outro (um toque só, não dois)
    // SESSAO-68: só quando a chave da empresa está ligada (desligada, o push
    // não sai — a página mostra o dela)
    if (registro && recursosAgora().avisos && (await registro.pushManager?.getSubscription?.())) return false
    if (registro) {
      await registro.showNotification(aviso.titulo, opcoes)
      return true
    }
  } catch {
    /* cai no aviso simples */
  }
  try {
    const n = new Notification(aviso.titulo, opcoes)
    n.onclick = () => {
      window.focus()
      abrir(aviso.url)
      n.close()
    }
    return true
  } catch {
    return false
  }
}

/**
 * A decisão (pura, testada): avisar desta mensagem? Como avisar?
 *   · minha mensagem, de sistema ou de chamada (a chamada tem o próprio toque): nada;
 *   · conversa aberta e aba à vista: nada (a pessoa está vendo);
 *   · silenciada: só se me mencionou;
 *   · aba escondida: som + aviso do navegador; aba à vista em outra tela: só o som.
 */
export function comoAvisar(p: {
  sinal: Pick<SinalMensagem, 'autor_id' | 'tipo' | 'menciona'>
  eu: string
  conversaAberta: boolean
  abaVisivel: boolean
  silenciada: boolean
}): { som: boolean; navegador: boolean } {
  const nada = { som: false, navegador: false }
  if (!p.sinal.autor_id || p.sinal.autor_id === p.eu) return nada
  if (p.sinal.tipo === 'sistema' || p.sinal.tipo === 'chamada' || p.sinal.tipo === 'aniversario') return nada
  if (p.conversaAberta && p.abaVisivel) return nada
  if (p.silenciada && !p.sinal.menciona) return nada
  return { som: true, navegador: !p.abaVisivel }
}
