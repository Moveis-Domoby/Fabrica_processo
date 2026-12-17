import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Image as IconeCapa,
  ImageOff,
  Loader2,
  Mic,
  Trash2,
  X,
} from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { baixarArquivo } from '@/chat/midia/armario'
import { useZoom } from '@/chat/midia/zoom'
import { cn } from '@/lib/cn'
import type { CapaDoCard } from '../tipos'
import { listarAnexosDoCard, tamanhoLegivel } from '../janela/api'
import type { AnexoDoCard } from '../janela/api'
import { useGestosDoAnexo } from './capa'
import { BOTAO_ESCURO, ControlesDeZoom, NaoAbriu } from './controles'
import { ARMARIO_ANEXOS, tentarAnexoDeNovo, useLinkDoAnexo } from './links'
import { PreviaDoAnexo } from './PreviaDoAnexo'
import { borradaDe, previaDoMime, rotuloDoTipo } from './previa'

// o pdf.js é o pedaço mais pesado da plataforma: só quando o anexo É um PDF
const PaginasDoPdf = lazy(() => import('./PaginasDoPdf'))

export interface VisualizadorProps {
  cardId: number
  /** O anexo em que abre. */
  anexoId: number
  /** Os anexos que a janela já tem; sem eles (ou faltando), 1 leitura na abertura. */
  anexos?: AnexoDoCard[]
  total?: number
  /** A capa atual do card (o botão diz "Tornar capa" ou "Remover capa"). */
  capa?: CapaDoCard | null
  /** Quem pode anexar, fora do PCP e fora do tablet (a janela do tablet é só para ver). */
  podeMudarCapa: boolean
  somenteVer?: boolean
  /** SESSAO-76c: tirar anexo é uma permissão própria (a janela pergunta e passa aqui). */
  podeTirar?: boolean
  aoFechar: () => void
}

/**
 * O VISUALIZADOR DOS ANEXOS (SESSAO-73 — "clicar já abre direto"): tela cheia,
 * em pedaço próprio. Imagem com o zoom do chat, PDF desenhado aqui dentro,
 * áudio com o tocador; o que não tem prévia, o quadro com Baixar e Abrir em uma
 * nova guia. Setas, ← → e deslizar passam entre os anexos do card. Esc fecha
 * SÓ ele (a janela do card continua) e o foco volta para onde estava.
 */
export default function VisualizadorDeAnexos({
  cardId,
  anexoId,
  anexos: daJanela,
  total,
  capa,
  podeMudarCapa,
  somenteVer = false,
  podeTirar = true,
  aoFechar,
}: VisualizadorProps) {
  const notificar = useNotificacao()
  // quem tinha o foco ao abrir (a capa, a miniatura): volta para lá ao fechar
  const [antes] = useState(() => document.activeElement)
  const faltam = !daJanela || (total ?? 0) > daJanela.length
  const lista = useQuery({
    queryKey: ['card-anexos', cardId, false],
    queryFn: () => listarAnexosDoCard(cardId, false),
    enabled: faltam,
    gcTime: 0,
  })
  const anexos = (faltam ? lista.data : undefined) ?? daJanela
  const [atualId, setAtualId] = useState(anexoId)
  const [ultimoIndice, setUltimoIndice] = useState(0)
  const achado = anexos?.findIndex((a) => a.id === atualId) ?? -1
  // o anexo da tela foi tirado: mostra o que ficou no lugar dele
  const indice = achado >= 0 ? achado : Math.min(ultimoIndice, (anexos?.length ?? 1) - 1)
  const atual = anexos?.[indice]
  if (achado >= 0 && achado !== ultimoIndice) setUltimoIndice(achado)

  const { capa: mudarCapa, tirar, reler } = useGestosDoAnexo(cardId)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  // a capa como o último gesto daqui deixou, até o quadro ou a janela relerem
  const ehCapa = atual !== undefined && (mudarCapa.isPending ? mudarCapa.variables : capa?.anexo_id) === atual.id

  const n = anexos?.length ?? 0
  const ir = useCallback(
    (passo: number) => {
      const proximo = anexos?.[indice + passo]
      if (!proximo) return
      setConfirmando(null)
      setAtualId(proximo.id)
    },
    [anexos, indice],
  )
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === 'AUDIO') return // as setas são do tocador
      if (e.key === 'ArrowLeft') ir(-1)
      else if (e.key === 'ArrowRight') ir(1)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [ir])
  // tiraram o último anexo: não há mais o que mostrar
  const acabou = anexos !== undefined && anexos.length === 0 && !lista.isFetching
  useEffect(() => {
    if (acabou) aoFechar()
  }, [acabou, aoFechar])

  const { url, falhou } = useLinkDoAnexo(atual?.caminho)
  const fechar = useRef<HTMLButtonElement>(null)
  const nome = atual?.nome_arquivo ?? capa?.nome ?? 'Anexo'
  const acao =
    'inline-flex min-h-toque-md min-w-toque-md flex-col items-center justify-center gap-0.5 rounded-dm px-2 text-xs text-white hover:bg-white/15 disabled:opacity-40 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm [&>svg]:size-5 [&>svg]:shrink-0'

  return (
    <Dialog.Root open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            fechar.current?.focus()
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            if (antes instanceof HTMLElement && antes.isConnected) antes.focus()
          }}
          // clicar num aviso do canto não fecha o arquivo
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed inset-0 z-[70] flex h-dvh flex-col bg-grafite-950 text-white outline-none"
        >
          <header className="flex items-center gap-2 px-2 py-1.5">
            <div className="min-w-0 flex-1 pl-2">
              <Dialog.Title className="truncate text-sm font-semibold sm:text-base">{nome}</Dialog.Title>
              <p className="truncate text-xs text-white/80">
                {atual
                  ? `Adicionado em ${new Date(atual.enviado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} por ${atual.enviado_por_nome ?? 'alguém'} · ${tamanhoLegivel(atual.tamanho)}`
                  : 'Abrindo…'}
              </p>
            </div>
            {n > 1 && (
              <span className="shrink-0 text-sm whitespace-nowrap tabular-nums" aria-live="polite">
                {indice + 1} de {n}
              </span>
            )}
            <button ref={fechar} type="button" className={BOTAO_ESCURO} aria-label="Fechar (Esc)" onClick={aoFechar}>
              <X aria-hidden className="size-6" />
            </button>
          </header>

          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {atual ? (
              <Palco key={atual.id} anexo={atual} url={url} falhou={falhou} aoPassar={ir} aoGanharMiniatura={() => void reler()} />
            ) : lista.isError ? (
              <NaoAbriu texto="Não deu para abrir os anexos deste card" aoTentarDeNovo={() => void lista.refetch()} />
            ) : (
              // do quadro: a capa que a pessoa tocou fica na tela até a lista chegar
              <>
                {capa && capa.anexo_id === anexoId && (
                  <PreviaDoAnexo {...capa} className="size-full !bg-transparent text-white" />
                )}
                <Loader2 aria-label="Abrindo" className="absolute size-8 animate-spin" />
              </>
            )}
            {indice > 0 && (
              <span className="absolute top-1/2 left-2 -translate-y-1/2">
                <button
                  type="button"
                  className={cn(BOTAO_ESCURO, 'bg-black/60')}
                  aria-label="Anexo anterior"
                  onClick={() => ir(-1)}
                >
                  <ChevronLeft aria-hidden className="size-6" />
                </button>
              </span>
            )}
            {indice < n - 1 && (
              <span className="absolute top-1/2 right-2 -translate-y-1/2">
                <button
                  type="button"
                  className={cn(BOTAO_ESCURO, 'bg-black/60')}
                  aria-label="Próximo anexo"
                  onClick={() => ir(1)}
                >
                  <ChevronRight aria-hidden className="size-6" />
                </button>
              </span>
            )}
          </div>

          {atual && (
            <footer className="flex min-h-14 flex-wrap items-center justify-center gap-1 border-t border-white/15 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
              {confirmando === atual.id ? (
                <div role="alertdialog" aria-label="Tirar o anexo" className="flex flex-wrap items-center justify-center gap-2">
                  <span className="text-sm">Tirar este anexo do card?</span>
                  <button
                    type="button"
                    autoFocus
                    className={cn(acao, 'bg-danificado-forte hover:bg-danificado-forte/80')}
                    disabled={tirar.isPending}
                    onClick={() => tirar.mutate(atual.id, { onSettled: () => setConfirmando(null) })}
                  >
                    Tirar
                  </button>
                  <button type="button" className={acao} onClick={() => setConfirmando(null)}>
                    Não
                  </button>
                </div>
              ) : (
                <>
                  <a
                    className={cn(acao, !url && 'pointer-events-none opacity-40')}
                    href={url ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Abrir em uma nova guia"
                  >
                    <ExternalLink aria-hidden />
                    <span className="sm:hidden">Nova guia</span>
                    <span className="hidden sm:inline">Abrir em uma nova guia</span>
                  </a>
                  <button
                    type="button"
                    className={acao}
                    onClick={() =>
                      void baixarArquivo(atual.caminho, atual.nome_arquivo, ARMARIO_ANEXOS).catch((e: unknown) =>
                        notificar({
                          titulo: 'Não deu para baixar',
                          descricao: e instanceof Error ? e.message : undefined,
                          tom: 'atencao',
                        }),
                      )
                    }
                  >
                    <Download aria-hidden />
                    Baixar
                  </button>
                  {podeMudarCapa && !somenteVer && previaDoMime(atual.mime) !== 'audio' && (
                    <button
                      type="button"
                      className={acao}
                      disabled={mudarCapa.isPending}
                      onClick={() => mudarCapa.mutate(ehCapa ? null : atual.id)}
                    >
                      {ehCapa ? <ImageOff aria-hidden /> : <IconeCapa aria-hidden />}
                      {ehCapa ? 'Remover capa' : 'Tornar capa'}
                    </button>
                  )}
                  {atual.pode_tirar && podeTirar && !somenteVer && (
                    <button type="button" className={acao} onClick={() => setConfirmando(atual.id)}>
                      <Trash2 aria-hidden />
                      Tirar
                    </button>
                  )}
                </>
              )}
            </footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** O arquivo no meio da tela, pelo tipo. Trocar de anexo monta de novo (o zoom recomeça). */
function Palco({
  anexo,
  url,
  falhou,
  aoPassar,
  aoGanharMiniatura,
}: {
  anexo: AnexoDoCard
  url: string | null
  falhou: boolean
  aoPassar: (passo: -1 | 1) => void
  aoGanharMiniatura: () => void
}) {
  const previa = previaDoMime(anexo.mime)
  const { zoom, aumentar, diminuir, propsDoPalco, estiloDaImagem } = useZoom(true, aoPassar)
  const [estado, setEstado] = useState<'abrindo' | 'pronta' | 'estragada'>('abrindo')
  // o link desta abertura: renovar (1 h) não reabre o que está na tela
  const [fonte, setFonte] = useState(url)
  if (!fonte && url) setFonte(url)
  const deNovo = () => {
    setFonte(null)
    setEstado('abrindo')
    tentarAnexoDeNovo(anexo.caminho)
  }
  useEffect(() => {
    if (previa !== 'imagem') return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') aumentar()
      else if (e.key === '-') diminuir()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [previa, aumentar, diminuir])

  if (previa === 'pdf') {
    const girando = <Loader2 aria-label="Abrindo o PDF" className="size-8 animate-spin" />
    if (!fonte) return falhou ? <NaoAbriu texto="Não deu para abrir este PDF" aoTentarDeNovo={deNovo} /> : girando
    return (
      <Suspense fallback={girando}>
        <PaginasDoPdf
          key={fonte}
          url={fonte}
          anexo={anexo}
          aoPassar={aoPassar}
          aoGanharMiniatura={aoGanharMiniatura}
          aoTentarDeNovo={deNovo}
        />
      </Suspense>
    )
  }
  if (previa === 'imagem') {
    const borrada = borradaDe(anexo.thumbhash)
    const ruim = (!fonte && falhou) || estado === 'estragada'
    return (
      <>
        <div {...propsDoPalco} className="flex size-full items-center justify-center overflow-hidden select-none">
          {fonte && !ruim && (
            <img
              src={fonte}
              alt={anexo.nome_arquivo}
              draggable={false}
              onLoad={() => setEstado('pronta')}
              onError={() => setEstado('estragada')}
              className="max-h-full max-w-full object-contain transition-transform duration-75"
              style={estiloDaImagem}
            />
          )}
        </div>
        {estado === 'abrindo' && !ruim && (
          <>
            {borrada && <img src={borrada.url} alt="" className="pointer-events-none absolute inset-0 size-full object-contain opacity-60" />}
            <Loader2 aria-label="Abrindo a imagem" className="absolute size-8 animate-spin" />
          </>
        )}
        {ruim ? (
          <NaoAbriu texto="Não deu para abrir esta imagem" aoTentarDeNovo={deNovo} />
        ) : (
          <ControlesDeZoom zoom={zoom} aoDiminuir={diminuir} aoAumentar={aumentar} />
        )}
      </>
    )
  }
  return (
    <div {...propsDoPalco} className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
      {previa === 'audio' ? <Mic aria-hidden className="size-16" /> : <FileText aria-hidden className="size-16" />}
      <p className="text-3xl font-bold tracking-wide">{previa === 'audio' ? 'ÁUDIO' : rotuloDoTipo(anexo.nome_arquivo, previa)}</p>
      <p className="max-w-full text-sm break-words">{anexo.nome_arquivo}</p>
      {previa === 'audio' ? (
        fonte && (
          <audio
            controls
            src={fonte}
            className="w-full max-w-md"
            onPointerDown={(e) => e.stopPropagation()} // o dedo na barra do áudio não passa de anexo
          />
        )
      ) : (
        <p className="text-sm text-white/80">Este tipo não tem prévia. Baixe ou abra em uma nova guia.</p>
      )}
    </div>
  )
}
