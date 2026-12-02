import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { ultimaAtividade } from '@/autenticacao/inatividade'
import { CARENCIA_MS } from '@/tablet/presenca'
import { estadoPeloGesto, lerRetrato, TOPICO_ONLINE } from './presenca'
import type { EstadoPresenca } from './presenca'

/**
 * SESSAO-68 — o motor da presença (o canal, o temporizador do "ausente", a
 * trava de uma aba por navegador). Mora num pedaço próprio, baixado logo
 * depois da abertura: o pacote inicial leva só o retrato (presenca.ts).
 */
type Recado = { tipo: 'retrato'; retrato: [string, EstadoPresenca][] } | { tipo: 'pedir' }

export function ligarPresenca(
  eu: string,
  publicar: (m: Map<string, EstadoPresenca>) => void,
  mapaAtual: () => Map<string, EstadoPresenca>,
): () => void {
  let desligado = false
  let canal: RealtimeChannel | null = null
  let estado: EstadoPresenca = 'online'
  let ultimo = Date.now()
  let relogio: ReturnType<typeof setTimeout> | null = null
  let liberarTrava: (() => void) | null = null
  const bc = typeof BroadcastChannel === 'function' ? new BroadcastChannel(`plt-chat-presenca:${eu}`) : null
  const travas = typeof navigator !== 'undefined' ? navigator.locks : undefined

  const anunciar = () => {
    if (canal) void canal.track({ estado })
  }
  const passarRetrato = (m: Map<string, EstadoPresenca>) => {
    publicar(m)
    bc?.postMessage({ tipo: 'retrato', retrato: [...m] } satisfies Recado)
  }
  // o temporizador de tela: acorda quando o tempo de "ausente" vence
  const agendar = () => {
    if (relogio) clearTimeout(relogio)
    const falta = Math.max(1_000, ultimo + CARENCIA_MS - Date.now())
    relogio = setTimeout(conferir, falta)
  }
  function conferir() {
    relogio = null
    // o gesto pode ter sido em outra aba (o aparelho guarda o último)
    const guardado = ultimaAtividade()
    if (guardado !== null && guardado > ultimo) ultimo = guardado
    const novo = estadoPeloGesto(ultimo)
    if (novo !== estado) {
      estado = novo
      anunciar()
    }
    if (estado === 'online') agendar()
  }
  const aoGesto = () => {
    ultimo = Date.now()
    if (estado === 'ausente') {
      estado = 'online'
      anunciar()
      agendar()
    } else if (!relogio && canal) {
      agendar()
    }
  }
  // o gesto noutra aba do mesmo navegador (inatividade.ts grava no aparelho)
  const aoGuardar = (e: StorageEvent) => {
    if (e.key === 'domoby:ultima-atividade') aoGesto()
  }

  const entrar = () => {
    if (desligado || canal) return
    const novo = supabase.channel(TOPICO_ONLINE, { config: { private: true, presence: { key: eu } } })
    novo.on('presence', { event: 'sync' }, () => {
      passarRetrato(lerRetrato(novo.presenceState() as Record<string, Array<{ estado?: unknown }>>))
    })
    novo.subscribe((status) => {
      if (status === 'SUBSCRIBED') anunciar()
    })
    canal = novo
    // abrir (ou assumir no lugar da aba que fechou) é estar na plataforma agora
    ultimo = Date.now()
    estado = 'online'
    agendar()
    window.addEventListener('pointerdown', aoGesto, { capture: true, passive: true })
    window.addEventListener('keydown', aoGesto, { capture: true })
    window.addEventListener('storage', aoGuardar)
  }

  if (bc) {
    bc.onmessage = (e: MessageEvent<Recado>) => {
      if (e.data?.tipo === 'retrato' && !canal) publicar(new Map(e.data.retrato))
      else if (e.data?.tipo === 'pedir' && canal) bc.postMessage({ tipo: 'retrato', retrato: [...mapaAtual()] } satisfies Recado)
    }
  }

  if (travas && bc) {
    // uma aba por navegador no canal; quando ela fecha, a próxima assume
    void travas
      .request(`plt-chat-presenca:${eu}`, () => {
        if (desligado) return
        entrar()
        return new Promise<void>((liberar) => {
          liberarTrava = liberar
        })
      })
      .catch(() => entrar())
    bc.postMessage({ tipo: 'pedir' } satisfies Recado)
  } else {
    entrar()
  }

  return () => {
    desligado = true
    if (relogio) clearTimeout(relogio)
    window.removeEventListener('pointerdown', aoGesto, { capture: true })
    window.removeEventListener('keydown', aoGesto, { capture: true })
    window.removeEventListener('storage', aoGuardar)
    if (canal) {
      void supabase.removeChannel(canal)
      canal = null
    }
    liberarTrava?.()
    bc?.close()
    publicar(new Map())
  }
}
