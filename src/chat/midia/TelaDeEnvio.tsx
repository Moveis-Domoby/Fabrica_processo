import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Plus, SendHorizontal, X } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { Botao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { aparelhoDeToque } from '../aparelho'
import type { PropsEncaixe } from '../compositor/contrato'
import { useFocoDeVolta } from '../foco'
import { IconeDoArquivo } from './CorpoAnexo'
import { novoEnvioDeArquivos } from './envios'
import { ehFotoComprimivel, ehMidia, MAX_ARQUIVOS, mimeDoArquivo, problemaDoArquivo, tamanhoLegivel } from './limites'

/**
 * A TELA DE ENVIO (SESSAO-61 — como no WhatsApp Web): a prévia grande, as
 * miniaturas para escolher entre várias, tirar uma, adicionar mais, a
 * legenda, "Enviar como arquivo (qualidade original)" nas fotos, e os avisos
 * ANTES de enviar (mais de 25 MB, programa bloqueado). Esc fecha. Enter envia
 * (no aparelho de toque, quebra a linha — SESSAO-67).
 * Uma mensagem por envio (até 10 arquivos, uma legenda).
 */
export default function TelaDeEnvio({
  arquivos,
  conversaId,
  enviar,
  aoMudar,
  aoAdicionar,
  aoFechar,
}: {
  arquivos: File[]
  conversaId: number
  enviar: PropsEncaixe['enviar']
  aoMudar: (lista: File[]) => void
  aoAdicionar: () => void
  aoFechar: () => void
}) {
  const { perfil } = useSessao()
  const [atual, setAtual] = useState(0)
  const [legenda, setLegenda] = useState('')
  const [original, setOriginal] = useState(false)
  const [problemas, setProblemas] = useState<Map<File, string>>(new Map())
  // SESSAO-67 (auditoria): enquanto o conteúdo dos arquivos é conferido, o envio fica
  // travado (botão e Enter) — "conferida" é a lista que já teve a resposta
  const [conferida, setConferida] = useState<File[] | null>(null)
  const conferindo = conferida !== arquivos
  const [toque] = useState(aparelhoDeToque)
  const campo = useRef<HTMLTextAreaElement>(null)

  // as prévias do aparelho: criadas uma vez por arquivo e soltas ao fechar.
  // SESSAO-68 (portão: "zero erro no console"): o modo estrito do React desmonta
  // e remonta o efeito na hora — soltar ali quebrava as imagens ainda em uso. A
  // soltura fica para o próximo instante e é cancelada se o MESMO conjunto voltar.
  const previas = useMemo(() => {
    const m = new Map<File, string>()
    for (const f of arquivos) if (ehMidia(mimeDoArquivo(f))) m.set(f, URL.createObjectURL(f))
    return m
  }, [arquivos])
  const soltura = useRef<{ previas: Map<File, string>; relogio: ReturnType<typeof setTimeout> } | null>(null)
  useEffect(() => {
    if (soltura.current?.previas === previas) {
      clearTimeout(soltura.current.relogio)
      soltura.current = null
    }
    return () => {
      const relogio = setTimeout(() => {
        for (const u of previas.values()) URL.revokeObjectURL(u)
      }, 0)
      soltura.current = { previas, relogio }
    }
  }, [previas])

  // os bloqueios (tamanho, programa) conferidos antes de enviar
  useEffect(() => {
    let vivo = true
    void Promise.all(arquivos.map(async (f) => [f, await problemaDoArquivo(f)] as const)).then((r) => {
      if (!vivo) return
      setProblemas(new Map(r.filter(([, p]) => p).map(([f, p]) => [f, p as string])))
      setConferida(arquivos)
    })
    return () => {
      vivo = false
    }
  }, [arquivos])

  useFocoDeVolta() // SESSAO-67 (auditoria): ao fechar, o foco volta para onde estava
  useEffect(() => {
    campo.current?.focus()
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        aoFechar()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  const i = Math.min(atual, arquivos.length - 1)
  const arquivo = arquivos[i]
  const mime = arquivo ? mimeDoArquivo(arquivo) : ''
  const temFoto = arquivos.some((f) => ehFotoComprimivel(mimeDoArquivo(f)))
  const demais = arquivos.length > MAX_ARQUIVOS
  const bloqueados = arquivos.filter((f) => problemas.has(f))
  const podeEnviar = arquivos.length > 0 && !demais && bloqueados.length === 0 && !conferindo

  function tirar(indice: number) {
    const lista = arquivos.filter((_, j) => j !== indice)
    if (lista.length === 0) aoFechar()
    else {
      aoMudar(lista)
      setAtual(Math.max(0, Math.min(indice, lista.length - 1)))
    }
  }

  function mandar() {
    if (!podeEnviar || !perfil) return
    const itens = arquivos.map((f) => ({ arquivo: f, original: original && ehMidia(mimeDoArquivo(f)) }))
    const envio = novoEnvioDeArquivos(conversaId, perfil.id, itens)
    void enviar({ tipo: 'anexo', texto: legenda.trim().slice(0, 2000), dados: envio.dadosLocais, preparar: envio.preparar }).catch(() => undefined)
    aoFechar()
  }

  if (!arquivo) return null
  const previa = previas.get(arquivo)
  const problema = problemas.get(arquivo)

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Enviar arquivos" className="fixed inset-0 z-[65] flex flex-col bg-superficie">
      <header className="flex items-center gap-2 border-b border-borda px-2 py-1.5">
        <button
          type="button"
          onClick={aoFechar}
          aria-label="Fechar sem enviar (Esc)"
          className="toque-seguro inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
        >
          <X aria-hidden className="size-6" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-texto" title={arquivo.name}>
            {arquivo.name}
          </p>
          <p className="text-xs text-texto-suave tabular-nums">
            {tamanhoLegivel(arquivo.size)} · {arquivos.length} {arquivos.length === 1 ? 'arquivo' : 'arquivos'}
          </p>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center bg-superficie-sutil p-3">
        {previa && mime.startsWith('image/') ? (
          <img src={previa} alt={`Prévia de ${arquivo.name}`} className="max-h-full max-w-full rounded-dm object-contain shadow" />
        ) : previa && mime.startsWith('video/') ? (
          <video src={previa} controls playsInline className="max-h-full max-w-full rounded-dm bg-black" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-center text-texto">
            <IconeDoArquivo mime={mime} nome={arquivo.name} className="size-20 text-texto-suave" />
            <p className="max-w-[80vw] truncate text-base font-semibold">{arquivo.name}</p>
            <p className="text-sm text-texto-suave">{tamanhoLegivel(arquivo.size)}</p>
          </div>
        )}
        {problema && (
          <p role="alert" className="absolute inset-x-3 top-3 flex items-start gap-2 rounded-dm border border-danificado-borda bg-danificado-fundo px-3 py-2 text-sm text-danificado-texto">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong>Este arquivo não vai:</strong> {problema} Tire-o da lista para enviar os outros.
            </span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-borda p-2">
        {demais && (
          <p role="alert" className="text-sm text-atencao-texto">
            No máximo {MAX_ARQUIVOS} arquivos por envio — tire {arquivos.length - MAX_ARQUIVOS}.
          </p>
        )}
        {temFoto && (
          <label className="flex min-h-toque-md items-center gap-2 text-sm text-texto">
            <input type="checkbox" checked={original} onChange={(e) => setOriginal(e.target.checked)} className="size-5" />
            Enviar como arquivo (qualidade original)
            <span className="text-xs text-texto-suave">{original ? '— sem reduzir' : '— a foto vai reduzida, mais leve'}</span>
          </label>
        )}
        <div className="flex items-end gap-1.5">
          <label htmlFor="chat-legenda" className="sr-only">
            Legenda
          </label>
          <textarea
            id="chat-legenda"
            ref={campo}
            rows={1}
            maxLength={2000}
            value={legenda}
            placeholder="Escreva uma legenda"
            onChange={(e) => setLegenda(e.target.value)}
            // SESSAO-67 (auditoria): no aparelho de toque o Enter quebra a linha
            enterKeyHint={toque ? 'enter' : 'send'}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !toque) {
                e.preventDefault()
                mandar()
              }
            }}
            className="min-h-toque-md min-w-0 flex-1 resize-none rounded-dm border border-borda-forte bg-superficie px-3 py-2.5 text-base text-texto placeholder:text-texto-suave"
          />
          <Botao
            type="button"
            onClick={mandar}
            disabled={!podeEnviar}
            carregando={conferindo}
            aria-label={
              conferindo
                ? 'Conferindo os arquivos…'
                : `Enviar ${arquivos.length} ${arquivos.length === 1 ? 'arquivo' : 'arquivos'}`
            }
            icone={<SendHorizontal />}
            className="h-toque-md w-toque-md shrink-0 px-0"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pr-2 pb-1" role="list" aria-label="Arquivos escolhidos">
          {arquivos.map((f, j) => {
            const p = previas.get(f)
            const m = mimeDoArquivo(f)
            return (
              <div key={`${f.name}-${f.size}-${j}`} role="listitem" className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setAtual(j)}
                  aria-label={`Ver ${f.name}`}
                  aria-current={j === i}
                  className={cn(
                    'flex size-14 items-center justify-center overflow-hidden rounded-dm border-2 bg-superficie-sutil',
                    j === i ? 'border-acao-ativa' : 'border-transparent',
                    problemas.has(f) && 'border-danificado-borda',
                  )}
                >
                  {p && m.startsWith('image/') ? (
                    <img src={p} alt="" className="size-full object-cover" />
                  ) : (
                    <IconeDoArquivo mime={m} nome={f.name} className="size-7 text-texto-suave" />
                  )}
                </button>
                {/* SESSAO-67 (auditoria): a área de toque tem 44 px; o círculo continua pequeno */}
                <button
                  type="button"
                  onClick={() => tirar(j)}
                  aria-label={`Tirar ${f.name}`}
                  className="absolute -top-4 -right-4 inline-flex size-11 items-center justify-center rounded-full"
                >
                  <span className="inline-flex size-6 items-center justify-center rounded-full border border-borda bg-superficie text-texto shadow">
                    <X aria-hidden className="size-3.5" />
                  </span>
                </button>
              </div>
            )
          })}
          {arquivos.length < MAX_ARQUIVOS && (
            <button
              type="button"
              onClick={aoAdicionar}
              aria-label="Adicionar mais arquivos"
              className="flex size-14 shrink-0 items-center justify-center rounded-dm border-2 border-dashed border-borda-forte text-texto-suave hover:bg-superficie-sutil"
            >
              <Plus aria-hidden className="size-6" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
