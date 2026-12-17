import { useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Abas, Botao, Modal } from '@/componentes/ui'
import { AvatarChat } from '../componentes/AvatarChat'
import { POR_PAGINA_VOTOS, quemVotou } from '../grupos/api'
import { textoCarregando } from '../grupos/carregando'
import type { MensagemChat } from '../tipos'
import { RESPOSTAS } from './formato'

/**
 * Quem respondeu o quê no evento (SESSAO-70) — só no clique de "Quem vai",
 * por resposta, 30 por vez (cursor no banco; a porta é a dos votos da enquete).
 */
export default function ModalQuemVai({ mensagem, aoFechar }: { mensagem: MensagemChat; aoFechar: () => void }) {
  const [aba, setAba] = useState<'0' | '1' | '2'>('0')
  const opcao = Number(aba)
  const lista = useInfiniteQuery({
    queryKey: ['chat-quem-vai', mensagem.id, opcao],
    queryFn: ({ pageParam }) => quemVotou(mensagem.id, opcao, pageParam),
    initialPageParam: null as { nome: string; id: string } | null,
    getNextPageParam: (ultima) =>
      ultima.length >= POR_PAGINA_VOTOS ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id } : undefined,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const pessoas = lista.data?.pages.flat() ?? []
  const contagem = mensagem.enquete?.contagem ?? [0, 0, 0]
  return (
    <Modal aberto aoFechar={(v) => !v && aoFechar()} titulo="Quem vai" descricao={mensagem.texto ?? undefined}>
      <div className="flex flex-col gap-3">
        <Abas
          rotulo="Resposta"
          idBase="chat-quem-vai"
          valor={aba}
          aoMudar={setAba}
          abas={RESPOSTAS.map((r, i) => ({ valor: String(i) as '0' | '1' | '2', rotulo: `${r} (${contagem[i] ?? 0})` }))}
        />
        <ul
          id="chat-quem-vai-painel"
          role="tabpanel"
          aria-labelledby={`chat-quem-vai-aba-${aba}`}
          className="flex max-h-[min(22rem,50dvh)] flex-col overflow-y-auto rounded-dm border border-borda"
        >
          {lista.isPending && <li className="px-3 py-4 text-sm text-texto-suave">{textoCarregando(lista)}</li>}
          {lista.isError && <li className="px-3 py-4 text-sm text-danificado-texto">{lista.error.message}</li>}
          {!lista.isPending && !lista.isError && pessoas.length === 0 && (
            <li className="px-3 py-4 text-sm text-texto-suave">Ninguém respondeu “{RESPOSTAS[opcao]}” ainda.</li>
          )}
          {pessoas.map((p) => (
            <li key={p.usuario_id} className="flex min-h-toque-md items-center gap-3 border-b border-borda px-3 py-2 last:border-b-0">
              <AvatarChat nome={p.nome} foto={p.foto_caminho} tamanho="sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-texto">{p.nome}</span>
            </li>
          ))}
          {lista.hasNextPage && (
            <li className="p-2">
              <Botao variante="fantasma" larguraTotal carregando={lista.isFetchingNextPage} onClick={() => void lista.fetchNextPage()}>
                Ver mais
              </Botao>
            </li>
          )}
        </ul>
      </div>
    </Modal>
  )
}
