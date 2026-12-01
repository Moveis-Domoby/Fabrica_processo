import { useEffect, useState } from 'react'

/** A hora de agora, de segundo em segundo, só enquanto `ligado` — o relógio da TELA (cronômetro), não busca dado. */
export function useRelogioDaTela(ligado: boolean): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!ligado) return
    const r = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(r)
  }, [ligado])
  return agora
}
