import { useEffect, useRef, useState } from 'react'
import { Track } from 'livekit-client'
import type { Room } from 'livekit-client'
import { nomeDoSistema } from '../captura'

/**
 * SESSAO-72 — os atalhos de teclado da chamada (como no Meet) e o aviso
 * "Você está no mudo".
 *
 *   Ctrl+D microfone · Ctrl+E câmera · Ctrl+Alt+H mão · Ctrl+Alt+C chat ·
 *   Espaço SEGURADO fala enquanto está no mudo · ? a lista dos atalhos.
 *
 * Os de Ctrl valem em qualquer lugar da chamada (não atrapalham a digitação);
 * o Espaço e o "?" só fora de um campo de texto (no chat da chamada o Espaço é
 * espaço). As letras vão pela TECLA (e.code), não pelo caractere: com o Alt,
 * alguns teclados trocam a letra.
 *
 * SESSAO-72b (o Mac do Guilherme): a TECLA física vale também no Mac, onde o
 * Option troca o caractere (Control+Option+H dá "˙", não "h"). No Mac, ⌘ faz o
 * papel do Ctrl (⌘+D e ⌘+E, como no Meet) — e a lista do "?" mostra as teclas
 * do computador da pessoa.
 *
 * O Espaço NUNCA aperta um botão em que a pessoa não chegou pelo Tab (revisão
 * r2): ao entrar o foco está no "Sair", e depois de um clique ele fica no botão
 * clicado — com o microfone ligado, segurar Espaço encerrava a chamada ou a
 * apresentação. Com o microfone ligado ele não faz nada. O Enter aperta sempre.
 */
export const ATALHOS: ReadonlyArray<{ teclas: string; faz: string }> = [
  { teclas: 'Ctrl + D', faz: 'Liga e desliga o microfone' },
  { teclas: 'Ctrl + E', faz: 'Liga e desliga a câmera' },
  { teclas: 'Ctrl + Alt + H', faz: 'Levanta e abaixa a mão' },
  { teclas: 'Ctrl + Alt + C', faz: 'Abre e fecha o chat da chamada' },
  { teclas: 'Espaço (segurando)', faz: 'Fala enquanto está no mudo; soltou, volta ao mudo' },
  { teclas: '?', faz: 'Mostra esta lista' },
]

/** SESSAO-72b (provisória): a lista do "?" no Mac — as mesmas teclas, com os nomes do Mac. */
export const ATALHOS_MAC: ReadonlyArray<{ teclas: string; faz: string }> = [
  { teclas: '⌘ + D', faz: 'Liga e desliga o microfone (Control + D também)' },
  { teclas: '⌘ + E', faz: 'Liga e desliga a câmera (Control + E também)' },
  { teclas: 'Control + Option + H', faz: 'Levanta e abaixa a mão' },
  { teclas: 'Control + Option + C', faz: 'Abre e fecha o chat da chamada' },
  { teclas: 'Espaço (segurando)', faz: 'Fala enquanto está no mudo; soltou, volta ao mudo' },
  { teclas: '?', faz: 'Mostra esta lista' },
]

/** As teclas do computador da pessoa (Mac pelo texto de identificação do navegador). */
export function atalhosDoComputador(ua?: string): ReadonlyArray<{ teclas: string; faz: string }> {
  return nomeDoSistema(ua) === 'Mac' ? ATALHOS_MAC : ATALHOS
}

export interface AcoesDoTeclado {
  microfone: () => void
  camera: () => void
  mao: () => void
  chat: () => void
  ajuda: () => void
  /** Espaço segurado: true = LIGA, false = DESLIGA (valor explícito, nunca inverte o que está). */
  falarSegurando: (sim: boolean) => void
  microfoneLigado: () => boolean
}

/** Nas janelas (e na da chamada entrando), no seletor de emojis e no chat o Espaço aperta o botão, como em todo lugar. */
const ESPACO_E_DO_BOTAO =
  '[role="dialog"][data-state="open"], [role="alertdialog"], [data-painel-emoji], #chamada-painel-chat'

function ehCampoDeTexto(alvo: EventTarget | null): boolean {
  const el = alvo as HTMLElement | null
  if (!el || typeof el.closest !== 'function') return false
  return Boolean(el.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]'))
}

/** Decide o que a tecla faz (puro: testável sem navegador). */
export function acaoDaTecla(
  e: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'code' | 'key' | 'repeat'>,
  emCampo: boolean,
): keyof Omit<AcoesDoTeclado, 'falarSegurando' | 'microfoneLigado'> | 'espaco' | null {
  const ctrl = e.ctrlKey || e.metaKey
  if (ctrl && !e.altKey && !e.shiftKey && e.code === 'KeyD') return 'microfone'
  if (ctrl && !e.altKey && !e.shiftKey && e.code === 'KeyE') return 'camera'
  if (ctrl && e.altKey && e.code === 'KeyH') return 'mao'
  if (ctrl && e.altKey && e.code === 'KeyC') return 'chat'
  if (emCampo || ctrl || e.altKey) return null
  if (e.key === '?') return 'ajuda'
  if (e.code === 'Space') return 'espaco'
  return null
}

export function useAtalhos(ativo: boolean, acoes: AcoesDoTeclado) {
  const ref = useRef(acoes)
  useEffect(() => {
    ref.current = acoes
  }, [acoes])
  useEffect(() => {
    if (!ativo) return
    let falandoPeloEspaco = false
    /** Este aperto do Espaço é da chamada: até soltar, nenhuma repetição aperta botão (nem se o foco mudar). */
    let espacoPreso = false
    // Espaço num botão: quem chegou nele pelo Tab quer apertar o botão; quem
    // acabou de CLICAR no microfone (o foco ficou nele) e segura Espaço quer falar
    let peloTeclado = false
    const ponteiro = () => {
      peloTeclado = false
    }
    const baixo = (e: KeyboardEvent) => {
      if (e.key === 'Tab') peloTeclado = true
      if (e.defaultPrevented) return
      const emCampo = ehCampoDeTexto(e.target)
      if (e.code === 'Space' && e.repeat && espacoPreso) {
        e.preventDefault()
        return
      }
      const a = acaoDaTecla(e, emCampo)
      if (!a) return
      if (a === 'espaco') {
        const botao = (e.target as HTMLElement | null)?.closest?.('button, a, [role="button"]')
        if (botao && (peloTeclado || botao.closest(ESPACO_E_DO_BOTAO))) return
        // a partir daqui o Espaço é da chamada: o navegador não aperta o botão focado
        e.preventDefault()
        espacoPreso = true
        // repetição de um aperto que começou antes desta tela: só barra, não abre o microfone
        if (e.repeat || ref.current.microfoneLigado()) return
        falandoPeloEspaco = true
        ref.current.falarSegurando(true)
        return
      }
      e.preventDefault()
      ref.current[a]()
    }
    const cima = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !espacoPreso) return
      e.preventDefault()
      sumiu()
    }
    // a aba perdeu o foco com o Espaço apertado: volta ao mudo
    const sumiu = () => {
      espacoPreso = false
      if (!falandoPeloEspaco) return
      falandoPeloEspaco = false
      ref.current.falarSegurando(false)
    }
    document.addEventListener('pointerdown', ponteiro, true)
    window.addEventListener('keydown', baixo)
    window.addEventListener('keyup', cima)
    window.addEventListener('blur', sumiu)
    return () => {
      // minimizou, pôs em espera ou saiu com o Espaço apertado: volta ao mudo
      sumiu()
      document.removeEventListener('pointerdown', ponteiro, true)
      window.removeEventListener('keydown', baixo)
      window.removeEventListener('keyup', cima)
      window.removeEventListener('blur', sumiu)
    }
  }, [ativo])
}

const NADA = () => undefined
const SO_BARRAR: AcoesDoTeclado = {
  microfone: NADA,
  camera: NADA,
  mao: NADA,
  chat: NADA,
  ajuda: NADA,
  falarSegurando: NADA,
  microfoneLigado: () => true,
}
/** Enquanto a chamada ainda conecta (o foco está no "Cancelar"/"Sair"): os atalhos não fazem nada, mas o Espaço também não aperta. */
export function useAtalhosEsperando() {
  useAtalhos(true, SO_BARRAR)
}

/**
 * "Você está no mudo" (recurso escolhido pela sessão, como no Meet e no
 * Teams): com o microfone desligado, uma CÓPIA local da faixa (que nunca sai
 * do aparelho nem toca em lugar nenhum) mede o volume; falou mais de ~1 s →
 * o aviso aparece por 4 s (no máximo 1 a cada 15 s). Tudo solto ao ligar o
 * microfone ou sair da chamada.
 */
export function useAvisoNoMudo(sala: Room, microfoneLigado: boolean): boolean {
  const [aviso, setAviso] = useState(false)
  useEffect(() => {
    if (microfoneLigado) return
    const faixa = sala.localParticipant.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack
    const Ctx = typeof window !== 'undefined' ? window.AudioContext : undefined
    if (!faixa || faixa.readyState !== 'live' || !Ctx) return
    let copia: MediaStreamTrack | null = null
    let ctx: AudioContext | null = null
    let relogio: ReturnType<typeof setInterval> | null = null
    let some: ReturnType<typeof setTimeout> | null = null
    try {
      copia = faixa.clone()
      copia.enabled = true
      ctx = new Ctx()
      const fonte = ctx.createMediaStreamSource(new MediaStream([copia]))
      const analisador = ctx.createAnalyser()
      analisador.fftSize = 512
      fonte.connect(analisador) // NÃO vai para a saída: ninguém ouve esta cópia
      const amostras = new Float32Array(analisador.fftSize)
      let seguidas = 0
      let ultimoAviso = 0
      // relógio da TELA (mede o volume local; não busca dado nenhum)
      relogio = setInterval(() => {
        analisador.getFloatTimeDomainData(amostras)
        let soma = 0
        for (const v of amostras) soma += v * v
        const volume = Math.sqrt(soma / amostras.length)
        seguidas = volume > 0.04 ? seguidas + 1 : 0
        const agora = Date.now()
        if (seguidas >= 5 && agora - ultimoAviso > 15_000) {
          ultimoAviso = agora
          seguidas = 0
          setAviso(true)
          if (some) clearTimeout(some)
          some = setTimeout(() => setAviso(false), 4000)
        }
      }, 200)
    } catch {
      /* sem como medir neste aparelho: sem o aviso */
    }
    return () => {
      if (relogio) clearInterval(relogio)
      if (some) clearTimeout(some)
      copia?.stop()
      void ctx?.close().catch(() => undefined)
      setAviso(false)
    }
  }, [sala, microfoneLigado])
  return aviso && !microfoneLigado
}
