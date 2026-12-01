import { useEffect, useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Hash, LogIn, Megaphone, Search } from 'lucide-react'
import { Abas, Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { chaveConversas } from '../consultas'
import { entrarNaConversa, explorar, POR_PAGINA_EXPLORAR } from './api'
import { useFotoDoGrupo } from './fotoGrupo'
import type { ConversaExplorada } from './tipos'
import { textoCarregando } from './carregando'

function Rosto({ c }: { c: ConversaExplorada }) {
  const foto = useFotoDoGrupo(c.foto_caminho)
  if (foto) return <img src={foto} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-full border border-borda object-cover" />
  return (
    <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-borda bg-superficie-sutil text-texto-suave">
      {c.tipo === 'avisos' ? <Megaphone className="size-5" /> : <Hash className="size-5" />}
    </span>
  )
}

/**
 * "Explorar grupos / canais" (SESSAO-65 · P10/P11): os grupos ABERTOS de que
 * a pessoa não participa e os canais de avisos OPCIONAIS do público dela de
 * que saiu — por nome, 20 por vez, busca no servidor. "Entrar" põe a pessoa
 * na hora (aberto = entra direto) e abre a conversa.
 */
export function ModalExplorar({
  aberto,
  eu,
  aoFechar,
  aoAbrir,
}: {
  aberto: boolean
  eu: string
  aoFechar: () => void
  aoAbrir: (conversaId: number) => void
}) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [aba, setAba] = useState<'grupos' | 'canais'>('grupos')
  const [busca, setBusca] = useState('')
  const [buscaFeita, setBuscaFeita] = useState('')

  useEffect(() => {
    const espera = setTimeout(() => setBuscaFeita(busca.trim()), 300)
    return () => clearTimeout(espera)
  }, [busca])

  const lista = useInfiniteQuery({
    queryKey: ['chat-explorar', aba, buscaFeita],
    queryFn: ({ pageParam }) => explorar(aba, buscaFeita, pageParam),
    initialPageParam: null as { nome: string; id: number } | null,
    getNextPageParam: (ultima) =>
      ultima.length >= POR_PAGINA_EXPLORAR ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].conversa_id } : undefined,
    enabled: aberto,
    gcTime: 0,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })
  const itens = lista.data?.pages.flat() ?? []

  const entrar = useMutation({
    mutationFn: (c: ConversaExplorada) => entrarNaConversa(c.conversa_id).then(() => c),
    onSuccess: (c) => {
      // a lista principal recebe o sinal "entrou"; aqui só abre
      void clienteQuery.invalidateQueries({ queryKey: chaveConversas(eu), refetchType: 'none' })
      aoFechar()
      aoAbrir(c.conversa_id)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para entrar', descricao: e.message, tom: 'atencao' }),
  })

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Explorar"
      descricao="Grupos abertos e canais opcionais em que você pode entrar."
    >
      <div className="flex flex-col gap-3">
        <Abas
          rotulo="O que explorar"
          idBase="chat-explorar"
          valor={aba}
          aoMudar={setAba}
          abas={[
            { valor: 'grupos', rotulo: 'Grupos', icone: <Hash /> },
            { valor: 'canais', rotulo: 'Canais de avisos', icone: <Megaphone /> },
          ]}
        />
        <Campo
          rotulo={aba === 'grupos' ? 'Buscar grupo' : 'Buscar canal'}
          rotuloOculto
          placeholder={aba === 'grupos' ? 'Buscar grupo pelo nome' : 'Buscar canal pelo nome'}
          prefixo={<Search />}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          autoComplete="off"
        />
        <ul id="chat-explorar-painel" className="flex max-h-[min(24rem,55dvh)] flex-col overflow-y-auto rounded-dm border border-borda">
          {lista.isPending && <li className="px-3 py-4 text-sm text-texto-fraco">{textoCarregando(lista)}</li>}
          {lista.isError && <li className="px-3 py-4 text-sm text-danificado-texto">{lista.error.message}</li>}
          {!lista.isPending && !lista.isError && itens.length === 0 && (
            <li className="px-3 py-4 text-sm text-texto-fraco">
              {buscaFeita
                ? 'Nada com esse nome.'
                : aba === 'grupos'
                  ? 'Nenhum grupo aberto para entrar agora.'
                  : 'Nenhum canal opcional para você agora.'}
            </li>
          )}
          {itens.map((c) => (
            <li key={c.conversa_id} className="flex items-center gap-3 border-b border-borda px-3 py-2 last:border-b-0">
              <Rosto c={c} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold text-texto">{c.nome}</span>
                {c.descricao && <span className="line-clamp-2 text-xs break-words text-texto-suave">{c.descricao}</span>}
                <span className="text-xs text-texto-fraco">{c.membros === 1 ? '1 pessoa' : `${c.membros} pessoas`}</span>
              </span>
              <Botao
                variante="secundaria"
                tamanho="md"
                icone={<LogIn />}
                carregando={entrar.isPending && entrar.variables?.conversa_id === c.conversa_id}
                onClick={() => entrar.mutate(c)}
              >
                Entrar
              </Botao>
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
