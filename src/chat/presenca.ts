import { useEffect, useSyncExternalStore } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * "Online agora" (SESSAO-60 · P14): só a bolinha — sem "visto por último".
 * Um canal privado da empresa (plt-chat-online) com a Presença do Realtime:
 * entra quando a aba está à vista e sai 30 s depois de ela ficar escondida
 * (trocar de aba rapidinho não pisca para os outros). Nada se grava no banco.
 */
export const TOPICO_ONLINE = 'plt-chat-online'
const ESPERA_PARA_SAIR_MS = 30_000

let online = new Set<string>()
const ouvintes = new Set<() => void>()
function publicar(novos: Set<string>) {
  online = novos
  for (const o of ouvintes) o()
}

/** Está online agora? (re-desenha quando muda) */
export function useOnline(usuarioId: string | null | undefined): boolean {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o)
      return () => ouvintes.delete(o)
    },
    () => (usuarioId ? online.has(usuarioId) : false),
  )
}

/** Liga a presença da pessoa (uma vez, no provedor do chat). */
export function usePresenca(eu: string, ligada = true) {
  useEffect(() => {
    // SESSAO-66: a conta do tablet do setor não aparece como "online agora"
    // (é um aparelho, não uma pessoa)
    if (!ligada) return
    let canal: RealtimeChannel | null = null
    let saida: ReturnType<typeof setTimeout> | null = null

    const entrar = () => {
      if (saida) {
        clearTimeout(saida)
        saida = null
      }
      if (canal) return
      const novo = supabase.channel(TOPICO_ONLINE, {
        config: { private: true, presence: { key: eu } },
      })
      novo.on('presence', { event: 'sync' }, () => {
        publicar(new Set(Object.keys(novo.presenceState())))
      })
      novo.subscribe((status) => {
        if (status === 'SUBSCRIBED') void novo.track({})
      })
      canal = novo
    }
    const sair = () => {
      if (!canal) return
      const velho = canal
      canal = null
      void supabase.removeChannel(velho)
      publicar(new Set())
    }
    const aoMudar = () => {
      if (document.visibilityState === 'visible') entrar()
      else if (!saida) saida = setTimeout(sair, ESPERA_PARA_SAIR_MS)
    }
    aoMudar()
    document.addEventListener('visibilitychange', aoMudar)
    return () => {
      document.removeEventListener('visibilitychange', aoMudar)
      if (saida) clearTimeout(saida)
      sair()
    }
  }, [eu, ligada])
}
