import type { Ref } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCheck, Settings2, Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  apagarAviso,
  apagarLidas,
  destinoDoAviso,
  marcarAvisoLido,
  marcarTodosLidos,
  urgenteAberto,
  ID_AVISOS_URGENTES,
} from './api'
import type { Aviso } from './api'

function quando(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * SESSAO-90 · o painel do sino (a lista dos avisos e os botões), pedaço próprio
 * do pacote: a casca guarda o botão, o número, o canal ao vivo e a leitura
 * (`SinoNotificacoes`) e passa para cá o que já tem — nenhum pedido a mais.
 */
export function PainelDoSino({
  refPainel,
  usuarioId,
  avisos,
  naoLidos,
  painelLado,
  linkAvisos,
  fechar,
}: {
  refPainel: Ref<HTMLDivElement>
  usuarioId: string
  avisos: Aviso[]
  naoLidos: Aviso[]
  painelLado: 'esquerda' | 'direita' | 'esquerda-baixo'
  linkAvisos: boolean
  fechar: () => void
}) {
  const clienteQuery = useQueryClient()
  const navegar = useNavigate()
  const setAberto = (abrir: boolean) => {
    if (!abrir) fechar()
  }
  // SESSAO-86: o urgente só sai pelo "Li" do cartão — "Marcar todas" e "Apagar lidas" não o levam
  const comunsNaoLidos = naoLidos.filter((a) => !a.urgente)

  const invalidar = () => clienteQuery.invalidateQueries({ queryKey: ['avisos'] })
  const lerUm = useMutation({ mutationFn: marcarAvisoLido, onSuccess: invalidar })
  const lerTodos = useMutation({
    mutationFn: () => marcarTodosLidos(usuarioId),
    onSuccess: invalidar,
  })
  // Só o aviso LIDO se apaga (regra do banco); o fato segue em plt_eventos.
  const apagarUm = useMutation({ mutationFn: apagarAviso, onSuccess: invalidar })
  const apagarTodasLidas = useMutation({
    mutationFn: () => apagarLidas(usuarioId),
    onSuccess: invalidar,
  })

  return (
    <div
      ref={refPainel}
      role="region"
      aria-label="Notificações"
      // Painel fixo, ancorado à borda da PÁGINA (nunca no sino) e com
      // altura limitada pela própria tela: não é cortado em viewport
      // nenhum, com a sidebar aberta ou recolhida.
      // SESSAO-38: vai para o fim do body (portal) — fora do aside, cujo
      // translate prendia o "fixed" à barra (E-48); camada 58: acima da
      // gaveta do celular (55) e do seletor de tema (56), abaixo dos
      // avisos passageiros (60).
      className={cn(
        'fixed z-[58] flex max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-dm-lg border border-borda bg-superficie shadow-lg',
        painelLado === 'direita' && 'top-12 right-3',
        painelLado === 'esquerda' && 'top-16 left-3',
        painelLado === 'esquerda-baixo' && 'bottom-16 left-3',
      )}
    >
      <header className="flex items-center justify-between gap-2 border-b border-borda px-3 py-2">
        <span className="text-sm font-semibold text-texto">Notificações</span>
        {comunsNaoLidos.length > 0 && (
          <button
            type="button"
            onClick={() => lerTodos.mutate()}
            disabled={lerTodos.isPending}
            className="inline-flex min-h-toque-md items-center gap-1 rounded-dm px-2 text-xs font-medium text-texto-suave hover:bg-superficie-sutil"
          >
            <CheckCheck aria-hidden className="size-4" />
            Marcar todas como lidas
          </button>
        )}
      </header>

      <ul className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {avisos.length === 0 && (
          <li className="px-3 py-6 text-center text-sm text-texto-fraco">
            Nenhum aviso por aqui.
          </li>
        )}
        {avisos.map((aviso) => (
          <li
            key={aviso.id}
            className="flex items-stretch border-b border-borda last:border-b-0"
          >
            <button
              type="button"
              onClick={() => {
                // SESSAO-86: o urgente em aberto leva ao cartão (no canto da tela) — o "Li" é lá
                if (urgenteAberto(aviso)) {
                  setAberto(false)
                  document.getElementById(ID_AVISOS_URGENTES)?.focus()
                  return
                }
                if (aviso.lida_em === null && !aviso.urgente) lerUm.mutate(aviso.id)
                const destino = destinoDoAviso(aviso)
                if (destino) {
                  setAberto(false)
                  navegar(destino)
                }
              }}
              className={cn(
                'flex min-w-0 flex-1 flex-col gap-0.5 px-3 py-2.5 text-left transition-colors hover:bg-superficie-sutil',
                aviso.lida_em === null && 'bg-superficie-sutil',
              )}
            >
              {aviso.urgente && (
                <span className="inline-flex items-center gap-1 self-start rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-semibold text-danificado-texto">
                  <AlertTriangle aria-hidden className="size-3.5" />
                  Urgente
                </span>
              )}
              <span className="flex items-baseline justify-between gap-2">
                <span
                  className={cn(
                    'text-sm text-texto',
                    aviso.lida_em === null && 'font-semibold',
                  )}
                >
                  {aviso.titulo}
                </span>
                <span className="shrink-0 text-xs text-texto-fraco tabular-nums">
                  {quando(aviso.criada_em)}
                </span>
              </span>
              <span className="text-xs text-texto-suave">{aviso.corpo}</span>
              {urgenteAberto(aviso) ? (
                <span className="text-xs font-medium text-acao-ativa">Toque para ver o aviso</span>
              ) : destinoDoAviso(aviso) ? (
                <span className="text-xs font-medium text-acao-ativa">Toque para abrir</span>
              ) : (
                aviso.lida_em === null && (
                  <span className="text-xs font-medium text-acao-ativa">
                    Toque para marcar como lida
                  </span>
                )
              )}
            </button>
            {aviso.lida_em !== null && !aviso.urgente && (
              <button
                type="button"
                aria-label={`Apagar o aviso "${aviso.titulo}"`}
                disabled={apagarUm.isPending}
                onClick={() => apagarUm.mutate(aviso.id)}
                className="toque-seguro flex w-10 shrink-0 items-center justify-center text-texto-fraco transition-colors hover:bg-superficie-sutil hover:text-danificado-forte"
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {/* SESSAO-23: o histórico completo mora numa tela própria, paginada
          no servidor — aqui só os mais recentes. */}
      <div className="flex border-t border-borda">
        {avisos.some((a) => a.lida_em !== null && !a.urgente) && (
          <button
            type="button"
            disabled={apagarTodasLidas.isPending}
            onClick={() => apagarTodasLidas.mutate()}
            className="flex min-h-toque-md flex-1 items-center justify-center gap-1.5 border-r border-borda text-sm font-medium text-texto-suave hover:bg-superficie-sutil hover:text-danificado-forte"
          >
            <Trash2 aria-hidden className="size-4" />
            Apagar lidas
          </button>
        )}
        <Link
          to="/inicio/avisos"
          onClick={() => setAberto(false)}
          className="flex min-h-toque-md flex-1 items-center justify-center text-sm font-medium text-texto hover:bg-superficie-sutil"
        >
          Ver todos
        </Link>
        {/* D-202: o atalho para escolher os avisos (quem vê Configurações). */}
        {linkAvisos && (
          <Link
            to="/configuracoes/avisos"
            onClick={() => setAberto(false)}
            aria-label="Escolher os avisos"
            title="Escolher os avisos"
            className="flex min-h-toque-md w-12 shrink-0 items-center justify-center border-l border-borda text-texto-suave hover:bg-superficie-sutil hover:text-texto"
          >
            <Settings2 aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </div>
  )
}
