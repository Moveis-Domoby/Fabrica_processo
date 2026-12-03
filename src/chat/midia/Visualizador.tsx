import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro, WheelEvent } from 'react'
import { createPortal } from 'react-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, CornerUpRight, Download, LocateFixed, Loader2, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useNotificacao } from '@/componentes/ui'
import { emOrdem } from '../cacheMensagens'
import type { CacheMensagens } from '../cacheMensagens'
import { chaveMensagens } from '../consultas'
import { horaDaMensagem } from '../formato'
import type { MensagemChat } from '../tipos'
import { buscarMidia } from './api'
import type { ArquivoDaMensagem } from './api'
import { linkDeBaixar } from './armario'
import { useAcoesDaMidia } from './contexto'
import { ehMidiaDaBolha } from './arquivos'
import { tentarDeNovo, useLink } from './links'
import { useFocoDeVolta } from '../foco'

/**
 * O VISUALIZADOR (SESSAO-61 — pedaço próprio, só baixa ao tocar numa foto):
 * tela cheia, zoom (roda do mouse, pinça, botões, duplo toque), setas e
 * deslizar entre as fotos e vídeos DA CONVERSA (os já carregados; chegando à
 * mais antiga, a página anterior vem pela aba de mídia — 1 leitura por
 * página), baixar, encaminhar e ir para a mensagem. Esc fecha.
 */
interface Item {
  mensagem: MensagemChat | null
  mensagemId: number
  autorNome: string
  criadaEm: string
  arquivo: ArquivoDaMensagem
}

function itensDaMensagem(m: MensagemChat): Item[] {
  const lista = ((m.dados as { arquivos?: ArquivoDaMensagem[] } | null)?.arquivos ?? []).filter(ehMidiaDaBolha)
  return lista.map((arquivo) => ({ mensagem: m, mensagemId: m.id, autorNome: m.autor_nome, criadaEm: m.criada_em, arquivo }))
}

/** SESSAO-69: o link falhou duas vezes — diz o que houve e deixa tentar de novo (nada de ↻ sem fim). */
function NaoAbriu({ caminho, video }: { caminho: string; video?: boolean }) {
  return (
    <div role="alert" className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 text-center text-white">
      <p className="text-base font-medium">{video ? 'Não deu para abrir este vídeo' : 'Não deu para abrir esta imagem'}</p>
      <button
        type="button"
        onClick={() => tentarDeNovo(caminho)}
        className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-white/40 bg-white/10 px-4 text-sm font-medium hover:bg-white/20"
      >
        <RotateCw aria-hidden className="size-4" />
        Tentar de novo
      </button>
    </div>
  )
}

export default function Visualizador({
  mensagem,
  indiceInicial,
  aoFechar,
}: {
  mensagem: MensagemChat
  indiceInicial: number
  aoFechar: () => void
}) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const cliente = useQueryClient()
  const notificar = useNotificacao()
  const acoes = useAcoesDaMidia()

  // a galeria: as mídias das mensagens carregadas da conversa (da mais antiga à mais nova)
  const daConversa = useMemo(() => {
    const cache = cliente.getQueryData<CacheMensagens>(chaveMensagens(eu, mensagem.conversa_id))
    const lista = emOrdem(cache).filter((m) => m.tipo === 'anexo' && !m.apagada_em && !m.local)
    const itens = lista.flatMap(itensDaMensagem)
    return itens.length > 0 && itens.some((i) => i.mensagemId === mensagem.id) ? itens : itensDaMensagem(mensagem)
  }, [cliente, eu, mensagem])
  const [antigas, setAntigas] = useState<Item[]>([])
  const [acabou, setAcabou] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const itens = useMemo(() => [...antigas, ...daConversa], [antigas, daConversa])
  const inicial = Math.max(0, daConversa.findIndex((i) => i.mensagemId === mensagem.id) + indiceInicial)
  const [indice, setIndice] = useState(inicial)
  const atual = itens[indice] ?? itens[0]

  const [zoom, setZoom] = useState(1)
  const [desloca, setDesloca] = useState({ x: 0, y: 0 })
  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const inicioGesto = useRef<{ dist: number; zoom: number; x: number; y: number; dx: number; dy: number } | null>(null)
  const fechar = useRef<HTMLButtonElement>(null)

  const video = atual?.arquivo.mime.startsWith('video/')
  const { url: original, falhou: originalFalhou } = useLink(atual?.arquivo.caminho, Boolean(atual) && !atual.arquivo.local_url)
  const { url: mini } = useLink(atual?.arquivo.miniatura, Boolean(atual?.arquivo.miniatura))

  const carregarAnteriores = useCallback(async () => {
    if (acabou || buscando || itens.length === 0) return
    setBuscando(true)
    try {
      const primeiro = itens[0]
      const pagina = await buscarMidia(mensagem.conversa_id, 'midia', { id: primeiro.mensagemId, ordem: -1 })
      const novos: Item[] = pagina
        .filter((p) => p.arquivo && p.mensagem_id < primeiro.mensagemId)
        .map((p) => ({ mensagem: null, mensagemId: p.mensagem_id, autorNome: p.autor_nome, criadaEm: p.criada_em, arquivo: p.arquivo! }))
        .reverse()
      if (novos.length === 0) setAcabou(true)
      else {
        setAntigas((a) => [...novos, ...a])
        setIndice((i) => i + novos.length - 1)
      }
    } catch (e) {
      notificar({ titulo: 'Não deu para trazer as fotos anteriores', descricao: e instanceof Error ? e.message : undefined, tom: 'atencao' })
    } finally {
      setBuscando(false)
    }
  }, [acabou, buscando, itens, mensagem.conversa_id, notificar])

  const ir = useCallback(
    (passo: number) => {
      setZoom(1)
      setDesloca({ x: 0, y: 0 })
      if (passo < 0 && indice === 0) {
        void carregarAnteriores()
        return
      }
      setIndice((i) => Math.max(0, Math.min(itens.length - 1, i + passo)))
    },
    [indice, itens.length, carregarAnteriores],
  )

  useFocoDeVolta() // SESSAO-67 (auditoria): ao fechar, o foco volta para onde estava
  useEffect(() => {
    fechar.current?.focus()
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        aoFechar()
      } else if (e.key === 'ArrowLeft') ir(-1)
      else if (e.key === 'ArrowRight') ir(1)
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(5, z * 1.25))
      else if (e.key === '-') setZoom((z) => Math.max(1, z / 1.25))
    }
    document.addEventListener('keydown', aoTeclar)
    const rolagem = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = rolagem
    }
  }, [aoFechar, ir])

  function aoRodar(e: WheelEvent<HTMLDivElement>) {
    if (video) return
    setZoom((z) => {
      const novo = Math.max(1, Math.min(5, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
      if (novo === 1) setDesloca({ x: 0, y: 0 })
      return novo
    })
  }

  function aoApertar(e: EventoPonteiro<HTMLDivElement>) {
    if (video) return
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* ponteiro já solto */ }
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const dist = pts.length >= 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0
    inicioGesto.current = { dist, zoom, x: e.clientX, y: e.clientY, dx: desloca.x, dy: desloca.y }
  }
  function aoMover(e: EventoPonteiro<HTMLDivElement>) {
    if (!ponteiros.current.has(e.pointerId) || !inicioGesto.current) return
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const g = inicioGesto.current
    if (pts.length >= 2 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      setZoom(Math.max(1, Math.min(5, g.zoom * (dist / g.dist))))
    } else if (zoom > 1) {
      setDesloca({ x: g.dx + (e.clientX - g.x), y: g.dy + (e.clientY - g.y) })
    }
  }
  function aoSoltar(e: EventoPonteiro<HTMLDivElement>) {
    const g = inicioGesto.current
    const eraUm = ponteiros.current.size === 1
    ponteiros.current.delete(e.pointerId)
    if (ponteiros.current.size === 0) inicioGesto.current = null
    // deslizar para o lado (sem zoom) troca de foto
    if (g && eraUm && zoom === 1) {
      const dx = e.clientX - g.x
      if (Math.abs(dx) > 60 && Math.abs(e.clientY - g.y) < 80) ir(dx > 0 ? -1 : 1)
    }
  }

  async function baixar() {
    if (!atual) return
    try {
      const url = await linkDeBaixar(atual.arquivo.caminho, atual.arquivo.nome)
      const a = document.createElement('a')
      a.href = url
      a.download = atual.arquivo.nome
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (e) {
      notificar({ titulo: 'Não deu para baixar', descricao: e instanceof Error ? e.message : undefined, tom: 'atencao' })
    }
  }

  if (!atual) return null
  const botao = 'toque-seguro inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15'
  const fonte = atual.arquivo.local_url ?? original
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Foto de ${atual.autorNome}`} className="fixed inset-0 z-[70] flex flex-col bg-grafite-950 text-white">
      <header className="flex items-center gap-1 px-2 py-1.5">
        <div className="min-w-0 flex-1 pl-2">
          <p className="truncate text-sm font-semibold">{atual.autorNome}</p>
          <p className="truncate text-xs opacity-75">
            {horaDaMensagem(atual.criadaEm)} · {indice + 1} de {itens.length}
            {!acabou && indice === 0 ? ' (há mais antigas)' : ''}
          </p>
        </div>
        {!video && (
          <>
            <button type="button" className={`${botao} hidden sm:inline-flex`} aria-label="Diminuir" onClick={() => setZoom((z) => Math.max(1, z / 1.25))}>
              <ZoomOut aria-hidden className="size-5" />
            </button>
            <button type="button" className={`${botao} hidden sm:inline-flex`} aria-label="Aumentar" onClick={() => setZoom((z) => Math.min(5, z * 1.25))}>
              <ZoomIn aria-hidden className="size-5" />
            </button>
          </>
        )}
        <button type="button" className={botao} aria-label="Baixar" onClick={() => void baixar()}>
          <Download aria-hidden className="size-5" />
        </button>
        {acoes && atual.mensagem && (
          <button
            type="button"
            className={botao}
            aria-label="Encaminhar"
            onClick={() => {
              const m = atual.mensagem!
              aoFechar()
              acoes.encaminhar(m)
            }}
          >
            <CornerUpRight aria-hidden className="size-5" />
          </button>
        )}
        {acoes && (
          <button
            type="button"
            className={botao}
            aria-label="Ir para a mensagem"
            onClick={() => {
              aoFechar()
              acoes.irPara(atual.mensagemId)
            }}
          >
            <LocateFixed aria-hidden className="size-5" />
          </button>
        )}
        <button ref={fechar} type="button" className={botao} aria-label="Fechar (Esc)" onClick={aoFechar}>
          <X aria-hidden className="size-6" />
        </button>
      </header>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden select-none"
        onWheel={aoRodar}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
        onDoubleClick={() => {
          setZoom((z) => (z > 1 ? 1 : 2.5))
          setDesloca({ x: 0, y: 0 })
        }}
        style={{ touchAction: 'none' }}
      >
        {video ? (
          fonte ? (
            <video key={atual.arquivo.caminho} src={fonte} controls autoPlay playsInline className="max-h-full max-w-full" />
          ) : originalFalhou ? (
            <NaoAbriu video caminho={atual.arquivo.caminho} />
          ) : (
            <Loader2 aria-hidden className="size-8 animate-spin" />
          )
        ) : (
          <>
            {!fonte && mini && <img src={mini} alt="" className="max-h-full max-w-full scale-100 object-contain blur-sm" />}
            {fonte && (
              <img
                key={atual.arquivo.caminho}
                src={fonte}
                alt={atual.arquivo.nome}
                draggable={false}
                className="max-h-full max-w-full object-contain transition-transform duration-75"
                style={{ transform: `translate(${desloca.x}px, ${desloca.y}px) scale(${zoom})` }}
              />
            )}
            {!fonte && originalFalhou && <NaoAbriu caminho={atual.arquivo.caminho} />}
            {!fonte && !mini && !originalFalhou && <Loader2 aria-hidden className="size-8 animate-spin" />}
          </>
        )}
        {(indice > 0 || !acabou) && (
          <span className="absolute top-1/2 left-2 -translate-y-1/2">
            <button type="button" className={`${botao} bg-black/40`} aria-label="Foto anterior" onClick={() => ir(-1)}>
              {buscando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <ChevronLeft aria-hidden className="size-6" />}
            </button>
          </span>
        )}
        {indice < itens.length - 1 && (
          <span className="absolute top-1/2 right-2 -translate-y-1/2">
            <button type="button" className={`${botao} bg-black/40`} aria-label="Próxima foto" onClick={() => ir(1)}>
              <ChevronRight aria-hidden className="size-6" />
            </button>
          </span>
        )}
      </div>
    </div>,
    document.body,
  )
}
