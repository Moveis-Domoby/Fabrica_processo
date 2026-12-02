import { useMemo, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { thumbHashToDataURL } from 'thumbhash'
import { Download, ExternalLink, LocateFixed, Play } from 'lucide-react'
import { Abas, Botao, Modal, useNotificacao } from '@/componentes/ui'
import { buscarMidia, proximoCursor } from './api'
import type { AbaMidia, ItemMidia } from './api'
import { linkDeBaixar } from './armario'
import { IconeDoArquivo } from './CorpoAnexo'
import { extensaoDe, tamanhoLegivel } from './limites'
import { useLink } from './links'
import { duracaoCurta } from '../mensagem/previa'
import { enderecoSeguro } from '../mensagem/formatacaoRegras'
import { horaDaMensagem, rotuloDoDia } from '../formato'

const formatarDataHora = (iso: string) => `${rotuloDoDia(iso)} ${horaDaMensagem(iso)}`

/**
 * SESSAO-67 (auditoria): o link da aba "Links" sem a pontuação grudada no fim
 * ("…site.com.br)." → "…site.com.br") e só http(s) — o resto fica como texto.
 */
function linkDaLista(bruto: string): { texto: string; href: string | null } {
  let texto = bruto.trim()
  for (;;) {
    const ultimo = texto.at(-1)
    if (!ultimo || !'.,;:!?)'.includes(ultimo)) break
    // o ")" fica quando fecha um "(" do próprio endereço
    if (ultimo === ')' && (texto.match(/\(/g)?.length ?? 0) >= (texto.match(/\)/g)?.length ?? 0)) break
    texto = texto.slice(0, -1)
  }
  return { texto, href: enderecoSeguro(texto) }
}

/**
 * "Mídia, links e documentos" da conversa (SESSAO-61 — pedaço próprio, só no
 * clique): uma aba por vez, 30 por página, "Ver mais" busca a próxima pelo
 * cursor. As miniaturas da página saem numa ida só ao armário.
 */
const ABAS: { valor: AbaMidia; rotulo: string }[] = [
  { valor: 'midia', rotulo: 'Mídia' },
  { valor: 'documento', rotulo: 'Documentos' },
  { valor: 'link', rotulo: 'Links' },
]

function Miniatura({ item, aoIr }: { item: ItemMidia; aoIr: () => void }) {
  const a = item.arquivo!
  const borrada = useMemo(() => {
    if (!a.thumbhash) return undefined
    try {
      const bin = atob(a.thumbhash)
      return thumbHashToDataURL(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    } catch {
      return undefined
    }
  }, [a.thumbhash])
  const { url } = useLink(a.miniatura ?? (a.mime.startsWith('image/') ? a.caminho : undefined))
  return (
    <button
      type="button"
      onClick={aoIr}
      aria-label={`${a.mime.startsWith('video/') ? 'Vídeo' : 'Foto'} de ${item.autor_nome} — ir para a mensagem`}
      className="relative aspect-square overflow-hidden rounded bg-superficie-sutil"
      style={{ backgroundImage: borrada ? `url(${borrada})` : undefined, backgroundSize: 'cover' }}
    >
      {url && <img src={url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      {a.mime.startsWith('video/') && (
        <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/60 px-1 text-xs text-white">
          <Play aria-hidden className="size-3 fill-current" />
          {typeof a.duracao_s === 'number' ? duracaoCurta(a.duracao_s) : ''}
        </span>
      )}
    </button>
  )
}

export default function ModalMidiaDaConversa({
  conversaId,
  titulo,
  aoFechar,
  aoIrPara,
}: {
  conversaId: number
  titulo: string
  aoFechar: () => void
  aoIrPara: (mensagemId: number) => void
}) {
  const notificar = useNotificacao()
  const [aba, setAba] = useState<AbaMidia>('midia')
  const consulta = useInfiniteQuery({
    queryKey: ['chat-midia', conversaId, aba],
    queryFn: ({ pageParam }) => buscarMidia(conversaId, aba, pageParam),
    initialPageParam: null as ReturnType<typeof proximoCursor>,
    getNextPageParam: (ultima) => proximoCursor(ultima),
    staleTime: 60_000,
  })
  const itens = consulta.data?.pages.flat() ?? []

  async function baixar(item: ItemMidia) {
    const a = item.arquivo
    if (!a) return
    try {
      const url = await linkDeBaixar(a.caminho, a.nome)
      const link = document.createElement('a')
      link.href = url
      link.download = a.nome
      link.rel = 'noopener'
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (e) {
      notificar({ titulo: 'Não deu para baixar', descricao: e instanceof Error ? e.message : undefined, tom: 'atencao' })
    }
  }

  const ir = (id: number) => {
    aoFechar()
    aoIrPara(id)
  }

  return (
    <Modal aberto aoFechar={(v) => !v && aoFechar()} titulo="Mídia, links e documentos" descricao={titulo} tamanho="galpao">
      <div className="flex min-h-[50dvh] flex-col gap-3">
        <Abas
          abas={ABAS.map((a) => ({ valor: a.valor, rotulo: a.rotulo }))}
          valor={aba}
          aoMudar={(v) => setAba(v as AbaMidia)}
          rotulo="Tipo"
          idBase="chat-midia"
        />
        <div role="tabpanel" id="chat-midia-painel" aria-labelledby={`chat-midia-aba-${aba}`} className="flex flex-col gap-3">
        {consulta.isPending && <p className="py-8 text-center text-sm text-texto-suave">Carregando…</p>}
        {consulta.isError && (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <p className="text-sm text-danificado-texto">{consulta.error.message}</p>
            <Botao variante="secundaria" onClick={() => void consulta.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {!consulta.isPending && !consulta.isError && itens.length === 0 && (
          <p className="py-8 text-center text-sm text-texto-suave">
            {aba === 'midia' ? 'Nenhuma foto ou vídeo nesta conversa.' : aba === 'documento' ? 'Nenhum documento nesta conversa.' : 'Nenhum link nesta conversa.'}
          </p>
        )}
        {aba === 'midia' && itens.length > 0 && (
          <div className="grid grid-cols-3 gap-1 sm:grid-cols-5">
            {itens.map((it) => (
              <Miniatura key={`${it.mensagem_id}-${it.ordem}`} item={it} aoIr={() => ir(it.mensagem_id)} />
            ))}
          </div>
        )}
        {aba === 'documento' && itens.length > 0 && (
          <ul className="flex flex-col divide-y divide-borda">
            {itens.map((it) => (
              <li key={`${it.mensagem_id}-${it.ordem}`} className="flex items-center gap-2 py-2">
                <IconeDoArquivo mime={it.arquivo!.mime} nome={it.arquivo!.nome} className="size-8 shrink-0 text-texto-suave" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-texto" title={it.arquivo!.nome}>
                    {it.arquivo!.nome}
                  </p>
                  <p className="truncate text-xs text-texto-suave tabular-nums">
                    {tamanhoLegivel(it.arquivo!.tamanho)} · {(extensaoDe(it.arquivo!.nome) || 'arquivo').toUpperCase()} · {it.autor_nome} · {formatarDataHora(it.criada_em)}
                  </p>
                </div>
                <button type="button" onClick={() => void baixar(it)} aria-label={`Baixar ${it.arquivo!.nome}`} className="toque-seguro inline-flex size-11 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-sutil">
                  <Download aria-hidden className="size-5" />
                </button>
                <button type="button" onClick={() => ir(it.mensagem_id)} aria-label="Ir para a mensagem" className="toque-seguro inline-flex size-11 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-sutil">
                  <LocateFixed aria-hidden className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {aba === 'link' && itens.length > 0 && (
          <ul className="flex flex-col divide-y divide-borda">
            {itens.map((it) => (
              <li key={it.mensagem_id} className="flex items-start gap-2 py-2">
                <div className="min-w-0 flex-1">
                  {(it.links ?? []).map((l) => {
                    const { texto, href } = linkDaLista(l)
                    return href ? (
                      <a key={l} href={href} target="_blank" rel="noopener noreferrer nofollow" className="flex min-h-toque-md items-center gap-1 truncate text-sm font-medium text-info-texto underline-offset-2 hover:underline">
                        <ExternalLink aria-hidden className="size-4 shrink-0" />
                        <span className="truncate">{texto}</span>
                      </a>
                    ) : (
                      <p key={l} className="flex min-h-toque-md items-center truncate text-sm text-texto-suave">
                        {texto}
                      </p>
                    )
                  })}
                  <p className="truncate text-xs text-texto-suave">
                    {it.autor_nome} · {formatarDataHora(it.criada_em)}
                  </p>
                </div>
                <button type="button" onClick={() => ir(it.mensagem_id)} aria-label="Ir para a mensagem" className="toque-seguro inline-flex size-11 shrink-0 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-sutil">
                  <LocateFixed aria-hidden className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {consulta.hasNextPage && (
          <div className="flex justify-center">
            <Botao variante="secundaria" carregando={consulta.isFetchingNextPage} onClick={() => void consulta.fetchNextPage()}>
              Ver mais
            </Botao>
          </div>
        )}
        </div>
      </div>
    </Modal>
  )
}
