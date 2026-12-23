import { Suspense, lazy } from 'react'
import { useQuery } from '@tanstack/react-query'
import { buscarAvisos, urgenteAberto } from './api'

// o cartão é pedaço próprio do pacote: só vem quando há aviso urgente em aberto (Lei §9)
const AvisosUrgentes = lazy(() => import('./AvisosUrgentes').then((m) => ({ default: m.AvisosUrgentes })))

/**
 * SESSAO-86: a casca monta isto em toda tela — lê o MESMO cache do sino (nenhum
 * pedido a mais) e só traz o cartão urgente quando há um em aberto.
 */
export function AvisosUrgentesNaCasca({ usuarioId }: { usuarioId: string }) {
  const { data: avisos = [] } = useQuery({
    queryKey: ['avisos', usuarioId],
    queryFn: () => buscarAvisos(usuarioId, 20),
    enabled: false,
    staleTime: Infinity,
  })
  if (!avisos.some(urgenteAberto)) return null
  return (
    <Suspense fallback={null}>
      <AvisosUrgentes usuarioId={usuarioId} />
    </Suspense>
  )
}
