import type { ReactNode } from 'react'
import { usePermissao } from './usePermissao'

/**
 * Mostra o que está dentro só para quem tem a permissão (ou uma da lista).
 * `setor`: vale só nos setores da pessoa; `gestorDe`: só nos que ela gere.
 */
export function Pode({
  permissao,
  setor,
  gestorDe,
  senao = null,
  children,
}: {
  permissao: string | readonly string[]
  setor?: number | null
  gestorDe?: number | null
  senao?: ReactNode
  children: ReactNode
}) {
  const p = usePermissao()
  const codigos = typeof permissao === 'string' ? [permissao] : permissao
  const libera = codigos.some((c) =>
    gestorDe !== undefined ? p.podeComoGestor(c, gestorDe) : setor !== undefined ? p.podeNoSetor(c, setor) : p.pode(c),
  )
  return <>{libera ? children : senao}</>
}
