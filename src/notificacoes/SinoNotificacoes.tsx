import { Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ouvirCanal, topicoDaPessoa } from '@/chat/canais'
import { buscarAvisos, urgenteAberto } from './api'
import { painelDoSino } from '@/componentes/pedacosDaCasca'
import type { Aviso, ExtraDoUrgente } from './api'

/** O sino guarda os 20 mais recentes (a página de Avisos tem o resto). */
const NO_SINO = 20

/**
 * O sino do topo (SESSAO-06 / Q-18): onde o líder/admin vê os avisos que o
 * banco gera sozinho — 🟡/🔴 na entrega, divergência no recebimento, chegada
 * em ESTOQUE. Quem não recebe aviso nenhum vê a caixa vazia; o RLS garante que
 * cada um só enxerga os seus.
 */
export function SinoNotificacoes({
  usuarioId,
  painelLado = 'direita',
  linkAvisos = false,
  compacto = false,
}: {
  usuarioId: string
  /** D-202: quem vê Configurações tem, no painel, o atalho para escolher os avisos. */
  linkAvisos?: boolean
  /** De que borda da PÁGINA o painel abre — nunca ancorado no próprio sino
   *  (ancorar nele estouraria a tela). ↩️ 06/11: o sino da barra lateral
   *  desceu para o rodapé, ao lado do nome — o painel abre de baixo
   *  (`esquerda-baixo`), logo acima do bloco do usuário. */
  painelLado?: 'esquerda' | 'direita' | 'esquerda-baixo'
  /** ↩️ 06/11: o sino da barra de cima, desenhado em 36 px (alvo de 44 mantido). */
  compacto?: boolean
}) {
  const clienteQuery = useQueryClient()
  const { pathname } = useLocation()
  // SESSAO-38 (D-162): o painel fica aberto só na tela em que foi aberto —
  // trocar de tela fecha sozinho (derivado, sem efeito que mexe em estado).
  const [abertoEm, setAbertoEm] = useState<string | null>(null)
  const aberto = abertoEm === pathname
  const setAberto = (abrir: boolean) => setAbertoEm(abrir ? pathname : null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const painelRef = useRef<HTMLDivElement>(null)

  // SESSAO-38 (D-162, pedido do dono): QUALQUER toque/clique fora do painel
  // fecha na hora — na barra lateral, na página, no mapa, no balão do chat,
  // numa janela aberta. Escuta na fase de CAPTURA da janela: roda antes de
  // todo mundo, então nem o mapa (que segura os próprios eventos) nem quem
  // chama stopPropagation impedem o fechamento. Não chama preventDefault: o
  // clique que fecha segue normalmente para o elemento tocado (antes, um fundo
  // invisível "comia" o clique — e, preso dentro da barra lateral pelo
  // translate dela, só cobria a própria barra: o resto da tela não fechava).
  useEffect(() => {
    if (abertoEm === null) return
    const fechar = () => setAbertoEm(null)
    const aoTocar = (evento: PointerEvent) => {
      const alvo = evento.target
      if (!(alvo instanceof Node)) return fechar()
      if (painelRef.current?.contains(alvo)) return
      // O próprio sino alterna no clique dele — não fechar aqui (senão o
      // clique reabriria).
      if (botaoRef.current?.contains(alvo)) return
      fechar()
    }
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return
      fechar()
      botaoRef.current?.focus()
    }
    window.addEventListener('pointerdown', aoTocar, true)
    window.addEventListener('keydown', aoTeclar, true)
    return () => {
      window.removeEventListener('pointerdown', aoTocar, true)
      window.removeEventListener('keydown', aoTeclar, true)
    }
  }, [abertoEm])

  // SESSAO-31 (Lei §4): sem relógio — o aviso novo chega pelo canal da pessoa
  // (o mesmo do chat) e entra no cache; assina ANTES de ler; ao reconectar,
  // uma releitura de recuperação.
  const [ouvindo, setOuvindo] = useState(false)
  useEffect(() => {
    let caiu = false
    const desistir = setTimeout(() => setOuvindo(true), 4000)
    const parar = ouvirCanal(
      topicoDaPessoa(usuarioId),
      (evento, dados) => {
        // SESSAO-86: o "Li" (ou o "X") num aparelho tira o cartão de todos os aparelhos da pessoa
        if (evento === 'aviso_lido') {
          const { id, lida_em, fechada_em } = dados as { id: number; lida_em?: string; fechada_em?: string }
          clienteQuery.setQueryData<Aviso[]>(['avisos', usuarioId], (atual) =>
            atual?.map((a) =>
              a.id === Number(id)
                ? { ...a, lida_em: lida_em ?? a.lida_em, fechada_em: fechada_em ?? a.fechada_em, extra: null }
                : a,
            ),
          )
          return
        }
        // SESSAO-86: alguém remarcou o pedido — o cartão de quem não leu muda ao vivo
        if (evento === 'aviso_mudou') {
          const { id, extra } = dados as { id: number; extra: ExtraDoUrgente }
          clienteQuery.setQueryData<Aviso[]>(['avisos', usuarioId], (atual) =>
            atual?.map((a) => (a.id === Number(id) ? { ...a, extra } : a)),
          )
          return
        }
        if (evento !== 'aviso') return
        const novo = dados as unknown as Aviso
        clienteQuery.setQueryData<Aviso[]>(['avisos', usuarioId], (atual) =>
          atual && !atual.some((a) => a.id === novo.id)
            ? // o urgente em aberto nunca sai da lista pelo corte dos 20 (é o cartão)
              [novo, ...atual].filter((a, i) => i < NO_SINO || urgenteAberto(a))
            : atual,
        )
        void clienteQuery.invalidateQueries({ queryKey: ['avisos', 'historico'] })
      },
      (status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(desistir)
          setOuvindo(true)
          if (caiu) {
            caiu = false
            void clienteQuery.invalidateQueries({ queryKey: ['avisos', usuarioId] })
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          caiu = true
        }
      },
    )
    return () => {
      clearTimeout(desistir)
      parar()
    }
  }, [usuarioId, clienteQuery])

  const { data: avisos = [] } = useQuery({
    queryKey: ['avisos', usuarioId],
    queryFn: () => buscarAvisos(usuarioId, NO_SINO),
    enabled: ouvindo,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const naoLidos = avisos.filter((a) => a.lida_em === null && !a.fechada_em)
  return (
    <div className="relative">
      <button
        ref={botaoRef}
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-label={
          naoLidos.length > 0
            ? `Notificações: ${naoLidos.length} não lida${naoLidos.length === 1 ? '' : 's'}`
            : 'Notificações'
        }
        aria-expanded={aberto}
        title="Notificações"
        className={cn(
          'toque-seguro relative inline-flex shrink-0 items-center justify-center rounded-dm text-grafite-100 transition-colors hover:bg-grafite-600',
          compacto ? 'size-9' : 'h-toque-md w-toque-md',
        )}
      >
        <Bell aria-hidden className="size-5" />
        {naoLidos.length > 0 && (
          <span
            className={cn(
              'absolute inline-flex min-w-5 items-center justify-center rounded-full bg-danificado-forte px-1 text-xs font-semibold text-white tabular-nums',
              compacto ? '-top-1 -right-1' : 'top-1 right-1',
            )}
          >
            {naoLidos.length > 9 ? '9+' : naoLidos.length}
          </span>
        )}
      </button>

      {aberto &&
        createPortal(
          // SESSAO-90: o painel (a lista e os botões) é pedaço próprio — o botão e o
          // número ficam na casca; o navegador já pediu o pedaço quando ficou parado.
          <Suspense fallback={null}>
            <painelDoSino.Componente
              refPainel={painelRef}
              usuarioId={usuarioId}
              avisos={avisos}
              naoLidos={naoLidos}
              painelLado={painelLado}
              linkAvisos={linkAvisos}
              fechar={() => setAberto(false)}
            />
          </Suspense>,
          document.body,
        )}
    </div>
  )
}
