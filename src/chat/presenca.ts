import { useEffect, useSyncExternalStore } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * "Online agora" (SESSAO-60 · P14): só a bolinha — sem "visto por último".
 * Um canal privado da empresa (plt-chat-online) com a Presença do Realtime:
 * entra quando a aba está à vista e sai 5 min depois de ela ficar escondida
 * (trocar de aba ou de programa não pisca para os outros). Nada se grava no banco.
 *
 * SESSAO-67 (auditoria): eram 30 s — cada saída e cada volta chegam a TODOS os
 * que estão online (≈ 0,8 milhão de mensagens do Realtime por mês com 30
 * pessoas, de um plano de 2 milhões). Com 5 min, a troca rápida de aba não
 * gasta nada; fechar a aba continua tirando a pessoa na hora.
 */
export const TOPICO_ONLINE = 'plt-chat-online'
export const ESPERA_PARA_SAIR_MS = 5 * 60_000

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
    // SESSAO-67 (auditoria): a saída do canal ainda em curso — entrar de novo
    // antes dela terminar devolvia o canal que estava saindo (e nada assinava)
    let saindo: Promise<unknown> | null = null
    let desligado = false

    const entrar = () => {
      if (saida) {
        clearTimeout(saida)
        saida = null
      }
      if (canal || desligado) return
      if (saindo) {
        void saindo.then(() => {
          if (document.visibilityState === 'visible') entrar()
        })
        return
      }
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
      saindo = supabase.removeChannel(velho).finally(() => {
        saindo = null
      })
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
      desligado = true
      if (saida) clearTimeout(saida)
      sair()
    }
  }, [eu, ligada])
}
