import { useSyncExternalStore } from 'react'

/**
 * O interruptor do mini reprodutor (SESSAO-61) — fica no pacote inicial (o
 * provedor do chat está em toda tela), por isso é só isto: um "já tocou
 * algum áudio nesta aba?". O mini reprodutor de verdade só baixa depois.
 */
let ativo = false
const ouvintes = new Set<() => void>()

/** SESSAO-90: algum áudio já tocou nesta aba? (o provedor só fecha o reprodutor se sim) */
export function miniLigado(): boolean {
  return ativo
}

export function ligarMini() {
  if (ativo) return
  ativo = true
  for (const o of ouvintes) o()
}

export function useMiniAtivo(): boolean {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o)
      return () => ouvintes.delete(o)
    },
    () => ativo,
  )
}
