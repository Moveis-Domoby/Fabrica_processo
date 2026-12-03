import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { thumbHashToDataURL } from 'thumbhash'
import {
  Download,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  ImageOff,
  Loader2,
  Play,
  RotateCw,
  X,
} from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { TextoFormatado } from '../mensagem/formatacao'
import { duracaoCurta } from '../mensagem/previa'
import type { PropsCorpo } from '../mensagem/porTipo'
import type { ArquivoDaMensagem } from './api'
import { linkDeBaixar } from './armario'
import { cancelarEnvio, soltarEnvio, useAndamento } from './envios'
import { extensaoDe, tamanhoLegivel } from './limites'
import { tentarDeNovo, useLink } from './links'
import { ehMidiaDaBolha } from './arquivos'

const Visualizador = lazy(() => import('./Visualizador'))

/**
 * A bolha de ANEXO (SESSAO-61): as fotos e os vídeos em mosaico (até 4, o
 * 4º com "+N"), com a proporção certa reservada antes de carregar e a prévia
 * borrada por baixo; o vídeo único toca ali mesmo; os documentos com ícone
 * pelo tipo, nome, tamanho e "baixar"; a legenda embaixo. Enquanto sobe: a
 * barra do andamento e "Cancelar".
 */
function arquivosDe(dados: unknown): ArquivoDaMensagem[] {
  const lista = (dados as { arquivos?: unknown } | null)?.arquivos
  return Array.isArray(lista) ? (lista as ArquivoDaMensagem[]) : []
}


function prevBorrada(hash: string | undefined): string | undefined {
  if (!hash) return undefined
  try {
    const bin = atob(hash)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return thumbHashToDataURL(bytes)
  } catch {
    return undefined
  }
}

export function IconeDoArquivo({ mime, nome, className }: { mime: string; nome: string; className?: string }) {
  const ext = extensaoDe(nome)
  const Icone = mime.startsWith('image/')
    ? FileImage
    : mime.startsWith('video/')
      ? FileVideo
      : mime.startsWith('audio/')
        ? FileAudio
        : ['zip', 'rar', '7z', 'gz', 'tar'].includes(ext)
          ? FileArchive
          : ['xls', 'xlsx', 'csv', 'ods'].includes(ext)
            ? FileSpreadsheet
            : ['pdf', 'doc', 'docx', 'odt', 'txt', 'rtf'].includes(ext)
              ? FileText
              : File
  return <Icone aria-hidden className={className} />
}

/**
 * Uma foto/vídeo do mosaico: o espaço reservado na proporção de verdade, a
 * prévia borrada por baixo (nunca um quadro preto), a miniatura assinada.
 * SESSAO-69: se o link falhar duas vezes, a bolha diz "Não deu para abrir
 * esta imagem" com "Tentar de novo" (no lugar do ↻ sem fim).
 */
function Ladrilho({
  a,
  ligado,
  className,
  estilo,
  mais,
  aoAbrir,
}: {
  a: ArquivoDaMensagem
  ligado: boolean
  className?: string
  estilo?: React.CSSProperties
  mais?: number
  aoAbrir: () => void
}) {
  const borrada = useMemo(() => prevBorrada(a.thumbhash), [a.thumbhash])
  const pedido = a.miniatura ?? (a.mime.startsWith('image/') ? a.caminho : undefined)
  const { url, falhou } = useLink(pedido, ligado && !a.local_url)
  const fonte = a.local_url && a.mime.startsWith('image/') ? a.local_url : url
  const [carregou, setCarregou] = useState(false)
  const [quebrou, setQuebrou] = useState(false)
  const video = a.mime.startsWith('video/')
  const fundo: React.CSSProperties = {
    ...estilo,
    backgroundImage: borrada ? `url(${borrada})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
  if ((falhou || quebrou) && !a.local_url) {
    return (
      <div
        role="group"
        aria-label={`${video ? 'Vídeo' : 'Foto'} ${a.nome}`}
        className={cn('relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-superficie-sutil p-3 text-center', className)}
        style={fundo}
      >
        <span className="absolute inset-0 bg-superficie/75" aria-hidden />
        <span className="relative flex items-center gap-1.5 text-sm font-medium text-texto">
          <ImageOff aria-hidden className="size-4 shrink-0" />
          {video ? 'Não deu para abrir este vídeo' : 'Não deu para abrir esta imagem'}
        </span>
        <button
          type="button"
          onClick={() => {
            setQuebrou(false)
            if (pedido) tentarDeNovo(pedido)
          }}
          className="toque-seguro relative inline-flex min-h-toque-md items-center gap-1.5 rounded-dm border border-borda-forte bg-superficie px-3 text-sm font-medium text-texto hover:bg-superficie-sutil"
        >
          <RotateCw aria-hidden className="size-4" />
          Tentar de novo
        </button>
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label={video ? `Ver o vídeo ${a.nome}` : `Ver a foto ${a.nome}`}
      className={cn('relative block overflow-hidden bg-superficie-sutil', className)}
      style={fundo}
    >
      {fonte && (
        <img
          src={fonte}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setCarregou(true)}
          onError={() => setQuebrou(true)}
          className={cn('absolute inset-0 size-full object-cover transition-opacity duration-200', carregou ? 'opacity-100' : 'opacity-0')}
        />
      )}
      {video && !fonte && a.local_url && (
        <video src={a.local_url} muted playsInline preload="metadata" className="absolute inset-0 size-full object-cover" />
      )}
      {video && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-black/55 text-white">
            <Play aria-hidden className="size-6 fill-current" />
          </span>
          {typeof a.duracao_s === 'number' && (
            <span className="absolute bottom-1 left-1.5 rounded bg-black/55 px-1 text-xs text-white tabular-nums">{duracaoCurta(a.duracao_s)}</span>
          )}
        </span>
      )}
      {!fonte && !borrada && !video && (
        // sem prévia borrada (foto antiga): o ícone da foto, discreto, enquanto o link chega
        <span className="absolute inset-0 flex items-center justify-center text-texto-fraco" aria-hidden>
          <FileImage className="size-8" />
        </span>
      )}
      {mais !== undefined && mais > 0 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-semibold text-white">+{mais}</span>
      )}
    </button>
  )
}

/** O vídeo único: a capa; tocar troca pelo vídeo ali mesmo (o arquivo só baixa no toque). */
function VideoNaBolha({ a, ligado, estilo }: { a: ArquivoDaMensagem; ligado: boolean; estilo: React.CSSProperties }) {
  const [tocar, setTocar] = useState(false)
  const { url } = useLink(a.caminho, ligado && tocar && !a.local_url)
  const fonte = a.local_url ?? url
  if (tocar) {
    return (
      <div className="relative overflow-hidden rounded-dm bg-black" style={estilo}>
        {fonte ? (
          <video src={fonte} controls autoPlay playsInline className="absolute inset-0 size-full" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-white">
            <Loader2 aria-hidden className="size-6 animate-spin" />
          </span>
        )}
      </div>
    )
  }
  return <Ladrilho a={a} ligado={ligado} className="rounded-dm" estilo={estilo} aoAbrir={() => setTocar(true)} />
}

/**
 * O espaço da foto única, reservado ANTES de carregar, na proporção de
 * verdade (largura/altura que vêm com a mensagem), com teto e piso — nem
 * muito alta nem muito baixa (como o WhatsApp): de 9:16 a 16:9 no balão.
 */
function medidasDaUnica(a: Pick<ArquivoDaMensagem, 'largura' | 'altura'>): React.CSSProperties {
  const l = a.largura && a.largura > 0 ? a.largura : 4
  const h = a.altura && a.altura > 0 ? a.altura : 3
  const proporcao = Math.min(16 / 9, Math.max(9 / 16, l / h))
  return { width: 'min(66vw, 17rem)', aspectRatio: String(Math.round(proporcao * 1000) / 1000) }
}

export function CorpoAnexo({ mensagem, minha }: PropsCorpo) {
  const notificar = useNotificacao()
  const arquivos = arquivosDe(mensagem.dados)
  const local = Boolean(mensagem.local)
  const andamento = useAndamento(local ? mensagem.cliente_id : null)
  const [aberto, setAberto] = useState<number | null>(null)
  const midias = arquivos.filter(ehMidiaDaBolha)
  const docs = arquivos.filter((a) => !ehMidiaDaBolha(a))
  const ligado = !mensagem.apagada_em

  // a bolha local sai da tela (gravou ou foi cancelada): solta as prévias do aparelho
  useEffect(() => {
    if (!local || !mensagem.cliente_id) return
    const id = mensagem.cliente_id
    return () => {
      queueMicrotask(() => {
        if (!document.querySelector(`[data-envio-local="${id}"]`)) soltarEnvio(id)
      })
    }
  }, [local, mensagem.cliente_id])

  if (mensagem.apagada_em) return <p className="text-sm italic opacity-75">Mensagem apagada</p>

  async function baixar(a: ArquivoDaMensagem) {
    if (a.local_url) return
    try {
      const url = await linkDeBaixar(a.caminho, a.nome)
      const link = document.createElement('a')
      link.href = url
      link.rel = 'noopener'
      link.download = a.nome
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (e) {
      notificar({ titulo: 'Não deu para baixar', descricao: e instanceof Error ? e.message : undefined, tom: 'atencao' })
    }
  }

  const mosaico =
    midias.length === 0 ? null : midias.length === 1 ? (
      midias[0].mime.startsWith('video/') ? (
        <VideoNaBolha a={midias[0]} ligado={ligado} estilo={medidasDaUnica(midias[0])} />
      ) : (
        <Ladrilho a={midias[0]} ligado={ligado} className="rounded-dm" estilo={medidasDaUnica(midias[0])} aoAbrir={() => setAberto(0)} />
      )
    ) : (
      <div className="grid w-[min(66vw,17rem)] grid-cols-2 gap-0.5 overflow-hidden rounded-dm">
        {midias.slice(0, 4).map((a, i) => (
          <Ladrilho
            key={a.caminho || i}
            a={a}
            ligado={ligado}
            className={cn('aspect-square', midias.length === 3 && i === 0 && 'col-span-2 aspect-[2/1]')}
            mais={i === 3 ? midias.length - 4 : undefined}
            aoAbrir={() => setAberto(i)}
          />
        ))}
      </div>
    )

  return (
    <div className="flex flex-col gap-1.5" data-envio-local={local ? (mensagem.cliente_id ?? undefined) : undefined}>
      {mosaico}
      {docs.map((a, i) => (
        <div
          key={a.caminho || `d${i}`}
          className={cn('flex w-[min(66vw,17rem)] items-center gap-2 rounded-dm p-2', minha ? 'bg-white/10' : 'bg-black/5')}
        >
          <IconeDoArquivo mime={a.mime} nome={a.nome} className="size-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={a.nome}>
              {a.nome}
            </p>
            <p className={cn('text-xs tabular-nums', minha ? 'opacity-75' : 'text-texto-suave')}>
              {tamanhoLegivel(a.tamanho)} · {(extensaoDe(a.nome) || 'arquivo').toUpperCase()}
            </p>
          </div>
          {!local && (
            <button
              type="button"
              onClick={() => void baixar(a)}
              aria-label={`Baixar ${a.nome}`}
              className={cn('toque-seguro inline-flex size-10 shrink-0 items-center justify-center rounded-full', minha ? 'hover:bg-white/15' : 'hover:bg-black/10')}
            >
              <Download aria-hidden className="size-5" />
            </button>
          )}
        </div>
      ))}
      {local && andamento && (
        <div className="flex items-center gap-2" role="status" aria-live="polite">
          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-black/15" aria-hidden>
            <div className={cn('h-full rounded-full transition-[width]', minha ? 'bg-acao' : 'bg-info-forte')} style={{ width: `${Math.round(andamento.fracao * 100)}%` }} />
          </div>
          <span className="shrink-0 text-xs tabular-nums">
            {andamento.etapa === 'preparando' ? 'Preparando…' : andamento.etapa === 'gravando' ? 'Gravando…' : `${Math.round(andamento.fracao * 100)}%`}
          </span>
          {andamento.etapa !== 'gravando' && mensagem.cliente_id && (
            <button
              type="button"
              onClick={() => cancelarEnvio(mensagem.cliente_id!)}
              aria-label="Cancelar o envio"
              className="toque-seguro inline-flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-black/10"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
      )}
      {mensagem.texto ? (
        <div className="text-sm">
          <TextoFormatado texto={mensagem.texto} />
        </div>
      ) : null}
      {aberto !== null && (
        <Suspense fallback={null}>
          <Visualizador mensagem={mensagem} indiceInicial={aberto} aoFechar={() => setAberto(null)} />
        </Suspense>
      )}
    </div>
  )
}
