import { useEffect, useState } from 'react'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { Check, CornerUpRight, Search } from 'lucide-react'
import { Abas, Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { encaminharMensagem, leitoresDaMensagem, novoIdDeEnvio, quemReagiu } from '../api'
import { useConversas } from '../consultas'
import { previaDadosDe, previaDoTipo } from '../mensagem/previa'
import type { MensagemChat } from '../tipos'
import { AvatarChat } from './AvatarChat'
import { quemOuviu } from '../midia/api'

const MAX_DESTINOS = 5

function previaDe(m: MensagemChat): string {
  return previaDoTipo({ tipo: m.tipo, texto: m.texto, previaDados: previaDadosDe(m), apagada: Boolean(m.apagada_em) })
}

/**
 * Encaminhar (SESSAO-60): escolher até 5 conversas (busca no servidor, 1
 * leitura por busca), e o servidor copia a mensagem com a marca
 * "Encaminhada" — o mesmo gesto repetido não duplica.
 */
export function ModalEncaminhar({
  eu,
  mensagem,
  aoFechar,
  aoEncaminhar,
}: {
  eu: string
  mensagem: MensagemChat | null
  aoFechar: () => void
  aoEncaminhar: (destinos: number[]) => void
}) {
  const notificar = useNotificacao()
  const [busca, setBusca] = useState('')
  const [buscaFeita, setBuscaFeita] = useState('')
  const [escolhidas, setEscolhidas] = useState<number[]>([])
  const [gesto] = useState(() => novoIdDeEnvio())
  useEffect(() => {
    const espera = setTimeout(() => setBuscaFeita(busca.trim()), 300)
    return () => clearTimeout(espera)
  }, [busca])
  const lista = useConversas(eu, mensagem !== null, 'todas', buscaFeita)
  const conversas = (lista.data?.pages.flatMap((p) => p.itens) ?? []).filter((c) => c.pode_escrever)

  const enviar = useMutation({
    mutationFn: () => encaminharMensagem(mensagem!.id, escolhidas, gesto),
    onSuccess: (r) => {
      notificar({
        titulo: r.length === 1 ? 'Mensagem encaminhada' : `Mensagem encaminhada para ${r.length} conversas`,
        tom: 'perfeito',
      })
      aoEncaminhar(escolhidas)
      aoFechar()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para encaminhar', descricao: e.message, tom: 'danificado' }),
  })

  function alternar(id: number) {
    setEscolhidas((atual) => {
      if (atual.includes(id)) return atual.filter((x) => x !== id)
      if (atual.length >= MAX_DESTINOS) {
        notificar({ titulo: 'No máximo 5 conversas de uma vez', descricao: 'Tire uma para escolher outra.', tom: 'atencao' })
        return atual
      }
      return [...atual, id]
    })
  }

  return (
    <Modal
      aberto={mensagem !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Encaminhar mensagem"
      descricao={mensagem ? `“${previaDe(mensagem).slice(0, 80)}” — escolha até 5 conversas.` : undefined}
      rodape={
        <Botao
          icone={<CornerUpRight />}
          disabled={escolhidas.length === 0}
          carregando={enviar.isPending}
          onClick={() => enviar.mutate()}
        >
          {escolhidas.length > 0 ? `Encaminhar (${escolhidas.length})` : 'Encaminhar'}
        </Botao>
      }
    >
      <div className="flex flex-col gap-2">
        <Campo
          rotulo="Buscar conversa"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Nome da conversa ou da pessoa"
          prefixo={<Search aria-hidden className="size-4" />}
        />
        <ul className="flex max-h-[50dvh] flex-col overflow-y-auto" aria-label="Conversas para encaminhar">
          {lista.isPending && <li className="py-4 text-center text-sm text-texto-suave">Carregando conversas…</li>}
          {lista.isError && <li className="py-4 text-center text-sm text-danificado-texto">{lista.error.message}</li>}
          {!lista.isPending && conversas.length === 0 && (
            <li className="py-4 text-center text-sm text-texto-suave">Nenhuma conversa encontrada.</li>
          )}
          {conversas.map((c) => {
            const marcada = escolhidas.includes(c.conversa_id)
            return (
              <li key={c.conversa_id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={marcada}
                  onClick={() => alternar(c.conversa_id)}
                  className="flex min-h-toque-lg w-full items-center gap-3 rounded-dm px-2 text-left hover:bg-superficie-sutil"
                >
                  <AvatarChat tipo={c.tipo} nome={c.titulo} foto={c.foto_caminho} />
                  <span className="min-w-0 flex-1 truncate text-sm text-texto">{c.titulo ?? 'Conta excluída'}</span>
                  <span
                    aria-hidden
                    className={cn(
                      'inline-flex size-6 shrink-0 items-center justify-center rounded border-2',
                      marcada ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-borda-forte',
                    )}
                  >
                    {marcada && <Check className="size-4" />}
                  </span>
                </button>
              </li>
            )
          })}
          {lista.hasNextPage && (
            <li className="p-1">
              <Botao variante="fantasma" larguraTotal carregando={lista.isFetchingNextPage} onClick={() => void lista.fetchNextPage()}>
                Ver mais conversas
              </Botao>
            </li>
          )}
        </ul>
      </div>
    </Modal>
  )
}

/**
 * "Dados da mensagem" (SESSAO-60, só nas minhas): quem já leu e quem ainda
 * não leu — pelo ponteiro de leitura de cada um (nenhuma linha por leitura).
 */
export function ModalDadosMensagem({ mensagem, aoFechar }: { mensagem: MensagemChat | null; aoFechar: () => void }) {
  // SESSAO-61: no áudio, + "Ouviram" (o microfone azul, pessoa por pessoa)
  const [aba, setAba] = useState<'leram' | 'faltam' | 'ouviram'>('leram')
  const lida = aba === 'leram'
  const pessoas = useInfiniteQuery({
    queryKey: ['chat-leitores', mensagem?.id, aba],
    queryFn: ({ pageParam }) =>
      aba === 'ouviram' ? quemOuviu(mensagem!.id, pageParam) : leitoresDaMensagem(mensagem!.id, lida, pageParam),
    initialPageParam: null as { nome: string; id: string } | null,
    getNextPageParam: (ultima) =>
      ultima.length === 20 ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id } : undefined,
    enabled: mensagem !== null,
    gcTime: 0,
    staleTime: 0,
  })
  const linhas = pessoas.data?.pages.flat() ?? []
  const total = linhas[0]?.total ?? 0
  return (
    <Modal
      aberto={mensagem !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Dados da mensagem"
      descricao={mensagem ? `“${previaDe(mensagem).slice(0, 80)}”` : undefined}
    >
      <div className="flex flex-col gap-3">
        <Abas
          rotulo="Leitura"
          idBase="chat-leitura"
          abas={[
            { valor: 'leram', rotulo: 'Leram' },
            { valor: 'faltam', rotulo: 'Ainda não leram' },
            ...(mensagem?.tipo === 'audio' ? [{ valor: 'ouviram' as const, rotulo: 'Ouviram' }] : []),
          ]}
          valor={aba}
          aoMudar={setAba}
        />
        {pessoas.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}
        {pessoas.isError && <p className="text-sm text-danificado-texto">{pessoas.error.message}</p>}
        {!pessoas.isPending && !pessoas.isError && (
          <p className="text-xs text-texto-suave">
            {total === 0
              ? aba === 'ouviram'
                ? 'Ninguém ouviu ainda.'
                : lida
                  ? 'Ninguém leu ainda.'
                  : 'Todo mundo já leu.'
              : `${total} ${total === 1 ? 'pessoa' : 'pessoas'}`}
          </p>
        )}
        <ul className="flex flex-col">
          {linhas.map((p) => (
            <li key={p.usuario_id} className="flex min-h-12 items-center gap-3 border-b border-borda last:border-b-0">
              <AvatarChat nome={p.nome} foto={p.foto_caminho} tamanho="sm" />
              <span className="min-w-0 flex-1 truncate text-sm text-texto">{p.nome}</span>
            </li>
          ))}
        </ul>
        {pessoas.hasNextPage && (
          <Botao variante="fantasma" carregando={pessoas.isFetchingNextPage} onClick={() => void pessoas.fetchNextPage()}>
            Ver mais
          </Botao>
        )}
      </div>
    </Modal>
  )
}

/** Quem reagiu (o toque no chip): a lista por nome, com o emoji de cada um. */
export function ModalQuemReagiu({ mensagem, aoFechar }: { mensagem: MensagemChat | null; aoFechar: () => void }) {
  const pessoas = useInfiniteQuery({
    queryKey: ['chat-reacoes', mensagem?.id, (mensagem?.reacoes ?? []).map((r) => `${r.emoji}${r.qtd}`).join()],
    queryFn: ({ pageParam }) => quemReagiu(mensagem!.id, pageParam),
    initialPageParam: null as { nome: string; id: string } | null,
    getNextPageParam: (ultima) =>
      ultima.length === 30 ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id } : undefined,
    enabled: mensagem !== null,
    gcTime: 0,
    staleTime: 0,
  })
  const linhas = pessoas.data?.pages.flat() ?? []
  return (
    <Modal aberto={mensagem !== null} aoFechar={(v) => !v && aoFechar()} titulo="Reações">
      <div className="flex flex-col gap-2">
        {pessoas.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}
        {pessoas.isError && <p className="text-sm text-danificado-texto">{pessoas.error.message}</p>}
        <ul className="flex flex-col">
          {linhas.map((p) => (
            <li key={p.usuario_id} className="flex min-h-12 items-center gap-3 border-b border-borda last:border-b-0">
              <AvatarChat nome={p.nome} foto={p.foto_caminho} tamanho="sm" />
              <span className="min-w-0 flex-1 truncate text-sm text-texto">{p.nome}</span>
              <span className="text-xl leading-none" aria-label={`reagiu com ${p.emoji}`}>
                {p.emoji}
              </span>
            </li>
          ))}
        </ul>
        {pessoas.hasNextPage && (
          <Botao variante="fantasma" carregando={pessoas.isFetchingNextPage} onClick={() => void pessoas.fetchNextPage()}>
            Ver mais
          </Botao>
        )}
      </div>
    </Modal>
  )
}

/** Confirmar o apagar (dois toques: o menu e aqui). */
export function ModalApagar({
  mensagem,
  carregando,
  aoConfirmar,
  aoFechar,
}: {
  mensagem: MensagemChat | null
  carregando: boolean
  aoConfirmar: () => void
  aoFechar: () => void
}) {
  return (
    <Modal
      aberto={mensagem !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Apagar a mensagem?"
      // SESSAO-68 (o dono, 02/12): apagar é apagar de verdade
      descricao="Ela some para todos, com o que tiver junto (foto, arquivo, áudio, reações), e não dá para recuperar. No lugar fica só “Mensagem apagada”."
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar}>
            Não apagar
          </Botao>
          <Botao variante="perigo" carregando={carregando} onClick={aoConfirmar}>
            Apagar para todos
          </Botao>
        </>
      }
    >
      <p className="line-clamp-3 text-sm text-texto-suave">{mensagem ? previaDe(mensagem) : ''}</p>
    </Modal>
  )
}
