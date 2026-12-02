import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ArrowRight, Star, StarOff } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { buscarFavoritas, favoritar, POR_PAGINA_FAVORITAS } from '@/chat/api'
import { AvatarChat } from '@/chat/componentes/AvatarChat'
import { chaveFavoritas, SEM_RELEITURA } from '@/chat/consultas'
import { horaDaMensagem, rotuloDoDia } from '@/chat/formato'
import { previaDoTipo } from '@/chat/mensagem/previa'
import type { MensagemFavorita } from '@/chat/tipos'

/**
 * Início → Chat → Mensagens favoritas (SESSAO-60): as estrelas da pessoa em
 * todas as conversas de que ela participa, a mais nova primeiro, 30 por vez
 * (o resto no "Ver mais"). "Ir para a mensagem" abre a conversa já rolando
 * até ela. Pessoal: ninguém mais vê.
 */
export function ChatFavoritas() {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const favoritas = useInfiniteQuery({
    queryKey: chaveFavoritas(eu),
    queryFn: ({ pageParam }) => buscarFavoritas(pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (ultima) =>
      ultima.length === POR_PAGINA_FAVORITAS ? ultima[ultima.length - 1].mensagem_id : undefined,
    enabled: eu !== '',
    gcTime: 60_000,
    ...SEM_RELEITURA,
    refetchOnMount: true,
  })
  const lista = favoritas.data?.pages.flat() ?? []

  function tirar(f: MensagemFavorita) {
    favoritar(f.mensagem_id, false)
      .then(() => {
        clienteQuery.setQueryData<typeof favoritas.data>(chaveFavoritas(eu), (c) =>
          c ? { ...c, pages: c.pages.map((p) => p.filter((x) => x.mensagem_id !== f.mensagem_id)) } : c,
        )
        notificar({ titulo: 'Tirada das favoritas', tom: 'perfeito' })
      })
      .catch((e: Error) => notificar({ titulo: 'Não deu para tirar das favoritas', descricao: e.message, tom: 'danificado' }))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <CabecalhoDaTela
        titulo="Mensagens favoritas"
        icone={<Star />}
        ajuda="As mensagens em que você tocou na estrela, de todas as conversas. Só você vê."
      />
      <div className="rounded-dm-lg border border-borda bg-superficie">
        {favoritas.isPending && <p className="p-6 text-center text-sm text-texto-suave">Carregando…</p>}
        {favoritas.isError && (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <p className="text-sm text-danificado-texto">{favoritas.error.message}</p>
            <Botao variante="secundaria" onClick={() => void favoritas.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {!favoritas.isPending && !favoritas.isError && lista.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-8 text-center">
            <Star aria-hidden className="size-8 text-texto-suave" />
            <p className="text-sm text-texto-suave">Nenhuma mensagem favorita ainda.</p>
            <p className="text-xs text-texto-suave">Numa conversa, abra o menu da mensagem e toque em “Favoritar”.</p>
          </div>
        )}
        <ul className="flex flex-col">
          {lista.map((f) => (
            <li key={f.mensagem_id} className="flex flex-col gap-2 border-b border-borda p-3 last:border-b-0 sm:flex-row sm:items-start">
              <div className="flex min-w-0 flex-1 gap-3">
                <AvatarChat nome={f.autor_nome} foto={f.autor_foto} tamanho="sm" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-texto-suave">
                    <span className="font-semibold text-texto">{f.autor_id === eu ? 'Você' : f.autor_nome}</span>
                    <span>em {f.conversa_titulo ?? 'Conta excluída'}</span>
                    <span className="tabular-nums first-letter:uppercase">
                      {rotuloDoDia(f.criada_em)} · {horaDaMensagem(f.criada_em)}
                    </span>
                  </p>
                  <p className="mt-0.5 line-clamp-3 text-sm break-words whitespace-pre-wrap text-texto">
                    {previaDoTipo({ tipo: f.tipo, texto: f.texto, previaDados: f.previa_dados, apagada: f.apagada })}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 pl-11 sm:pl-0">
                <Link
                  to={`/inicio/chat?c=${f.conversa_id}&m=${f.mensagem_id}`}
                  className="inline-flex min-h-toque-md items-center gap-1.5 rounded-dm border border-borda-forte px-3 text-sm font-medium text-texto hover:bg-superficie-sutil"
                >
                  Ir para a mensagem <ArrowRight aria-hidden className="size-4" />
                </Link>
                <Botao variante="fantasma" icone={<StarOff />} onClick={() => tirar(f)} aria-label="Tirar das favoritas" />
              </div>
            </li>
          ))}
        </ul>
        {favoritas.hasNextPage && (
          <div className="p-2">
            <Botao variante="fantasma" larguraTotal carregando={favoritas.isFetchingNextPage} onClick={() => void favoritas.fetchNextPage()}>
              Ver mais
            </Botao>
          </div>
        )}
      </div>
    </div>
  )
}
