import { Suspense } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { useJaPrecisou } from '@/lib/pedacoDaCasca'
import { alertaCardEsquecido, alertaTrocaSenha } from '@/componentes/pedacosDaCasca'
import { buscarAvisos } from './api'

/** O MESMO cache do sino (ele busca e o canal ao vivo atualiza) — nenhum pedido a mais. */
function useAvisosDoSino(usuarioId: string) {
  return useQuery({
    queryKey: ['avisos', usuarioId],
    queryFn: () => buscarAvisos(usuarioId, 20),
    enabled: false,
    staleTime: Infinity,
  }).data
}

/**
 * SESSAO-90 · a casca monta isto em toda tela do administrador: a janela do
 * pedido de troca de senha (e a biblioteca de janelas) só vem quando há pedido
 * em aberto ou o toque no aviso do sino (`?senhas=1`) — como os avisos urgentes.
 */
export function AlertaTrocaSenhaNaCasca({ usuarioId }: { usuarioId: string }) {
  const [parametros] = useSearchParams()
  const avisos = useAvisosDoSino(usuarioId)
  const precisa =
    parametros.get('senhas') === '1' ||
    (avisos ?? []).some((a) => a.tipo === 'senha_pedido' && a.lida_em === null)
  const montar = useJaPrecisou(precisa)
  if (!montar) return null
  return (
    <Suspense fallback={null}>
      <alertaTrocaSenha.Componente usuarioId={usuarioId} />
    </Suspense>
  )
}

/** SESSAO-90 · "ainda tem alguém neste card?": a janela só vem com aviso em aberto ou pelo sino (`?esquecidos=1`). */
export function AlertaCardEsquecidoNaCasca({ usuarioId }: { usuarioId: string }) {
  const [parametros] = useSearchParams()
  const avisos = useAvisosDoSino(usuarioId)
  const precisa =
    parametros.get('esquecidos') === '1' ||
    (avisos ?? []).some((a) => a.tipo === 'card_esquecido' && a.lida_em === null && a.card_id !== null)
  const montar = useJaPrecisou(precisa)
  if (!montar) return null
  return (
    <Suspense fallback={null}>
      <alertaCardEsquecido.Componente usuarioId={usuarioId} />
    </Suspense>
  )
}
