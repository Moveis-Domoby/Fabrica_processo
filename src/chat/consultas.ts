import { useEffect, useState } from 'react'
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InfiniteData } from '@tanstack/react-query'
import { buscarConversa, buscarConversas, buscarMensagens, POR_PAGINA_MENSAGENS } from './api'
import { acharConversa, atualizarConversa } from './cache'
import type { CacheConversas } from './cache'
import {
  aplicarFixada,
  aplicarMinLida,
  aplicarReacao,
  juntarMensagem,
  trocarMensagem,
} from './cacheMensagens'
import type { CacheMensagens } from './cacheMensagens'
import { ouvirCanal, topicoDaConversa } from './canais'
import { aplicarCiencia, aplicarVoto, resumoComDadosNovos } from './grupos/cacheGrupos'
import type {
  ConversaResumo,
  CursorConversas,
  FiltroConversas,
  MensagemChat,
  MensagemFixada,
  PaginaConversas,
  PaginaMensagens,
} from './tipos'

/**
 * As consultas do chat — um dado, um fetcher (E-22): cada chave tem UMA
 * função de busca, e o balão e a tela cheia consomem as mesmas.
 * Nada de refetch por foco, por intervalo ou por reconexão do navegador: quem
 * mantém tudo em dia é o websocket; reler é só a próxima página (lei do dono).
 */
// A chave leva a pessoa: outra conta na mesma aba nunca lê o cache da anterior.
export const chaveConversas = (eu: string) => ['chat', eu, 'conversas'] as const
/** A lista com filtro ou busca (as pílulas): chave própria, debaixo da principal. */
export const chaveConversasFiltradas = (eu: string, filtro: FiltroConversas, busca: string) =>
  ['chat', eu, 'conversas', filtro, busca] as const
export const chaveConversa = (eu: string, id: number) => ['chat', eu, 'conversa', id] as const
export const chaveMensagens = (eu: string, id: number) => ['chat', eu, 'mensagens', id] as const
export const chaveFavoritas = (eu: string) => ['chat', eu, 'favoritas'] as const

export const SEM_RELEITURA = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchOnMount: false,
} as const

/** A lista principal é "Todas" sem busca — é ela que o websocket e o badge mantêm. */
export function ehListaPrincipal(filtro: FiltroConversas, busca: string): boolean {
  return filtro === 'todas' && busca.trim() === ''
}

/**
 * A lista: as fixadas + 7 por página (↩️ o dono, 02/12). A 1ª página da principal é a única
 * leitura do chat na abertura do app (ela já vem na abertura). Com filtro ou
 * busca, uma leitura por troca (1 por clique) — e o mesmo cache por cima.
 */
export function useConversas(
  eu: string,
  habilitado: boolean,
  filtro: FiltroConversas = 'todas',
  busca = '',
) {
  const principal = ehListaPrincipal(filtro, busca)
  return useInfiniteQuery<
    PaginaConversas,
    Error,
    InfiniteData<PaginaConversas, CursorConversas | null>,
    readonly unknown[],
    CursorConversas | null
  >({
    queryKey: principal ? chaveConversas(eu) : chaveConversasFiltradas(eu, filtro, busca.trim()),
    queryFn: ({ pageParam }) => buscarConversas(pageParam, filtro, busca),
    initialPageParam: null,
    getNextPageParam: (ultima) => ultima.proximo,
    enabled: habilitado,
    gcTime: principal ? Infinity : 60_000,
    ...SEM_RELEITURA,
  })
}

/**
 * O resumo de uma conversa: sai da lista quando ela já está carregada (zero
 * leitura); senão, uma leitura de uma linha só (abrir por link).
 */
export function useResumoConversa(eu: string, conversaId: number | null, prontoParaLer: boolean) {
  const { data: lista } = useConversas(eu, prontoParaLer)
  const daLista = conversaId === null ? undefined : acharConversa(lista, conversaId)
  const avulsa = useQuery<ConversaResumo | null>({
    queryKey: chaveConversa(eu, conversaId ?? 0),
    queryFn: () => buscarConversa(conversaId!),
    enabled: prontoParaLer && conversaId !== null && daLista === undefined,
    gcTime: 60_000,
    ...SEM_RELEITURA,
  })
  return {
    resumo: daLista ?? avulsa.data ?? null,
    carregando: daLista === undefined && avulsa.isPending && avulsa.fetchStatus !== 'idle',
    erro: daLista === undefined ? avulsa.error : null,
    /** SESSAO-71 (revisão r1): o banco respondeu que esta conversa não é (mais) minha. */
    ausente: daLista === undefined && avulsa.isSuccess && avulsa.data === null,
  }
}

/** Mexe na lista principal E nas filtradas (o mesmo dado em várias telas). */
export function mexerNasListas(
  clienteQuery: ReturnType<typeof useQueryClient>,
  eu: string,
  mudar: (cache: CacheConversas) => CacheConversas,
) {
  clienteQuery.setQueriesData<CacheConversas>({ queryKey: chaveConversas(eu) }, (atual) =>
    atual ? mudar(atual) : atual,
  )
}

/**
 * As mensagens de UMA conversa aberta: 10 por página (↩️ o dono, 02/12 — o
 * teto é do banco), a mais nova primeiro; a próxima só ao rolar até o topo.
 * O canal da conversa é assinado ANTES da 1ª leitura — assim nada escapa
 * entre ler e começar a ouvir — e sai quando a conversa fecha; o cache morre
 * junto (reabrir = 1 página). Os eventos do websocket mudam o cache NO LUGAR:
 * mensagem, mensagem_mudou, reacao, fixada, lida. Quem usa monta com
 * `key={conversaId}`.
 */
export function useMensagens(eu: string, conversaId: number, aoVivo = true) {
  const clienteQuery = useQueryClient()
  const [ouvindo, setOuvindo] = useState(false)

  useEffect(() => {
    // SESSAO-71: o grupo vazio do super admin é só leitura e parado — sem tópico
    // ao vivo (ele nem pode ouvir), a 1ª página vem na hora
    if (!aoVivo) return
    let caiu = false
    const chave = chaveMensagens(eu, conversaId)
    const mexer = (mudar: (c: CacheMensagens | undefined) => CacheMensagens | undefined) =>
      clienteQuery.setQueryData<CacheMensagens>(chave, mudar)
    // Se o websocket não responder, a conversa abre mesmo assim (sem ao vivo).
    const desistir = setTimeout(() => setOuvindo(true), 4000)
    const parar = ouvirCanal(
      topicoDaConversa(conversaId),
      (evento, dados) => {
        switch (evento) {
          case 'mensagem':
            mexer((c) => juntarMensagem(c, dados as unknown as MensagemChat))
            return
          case 'mensagem_mudou': {
            // SESSAO-31 (D-131): editada/apagada — troca no cache, sem reler.
            const mudanca = dados as unknown as Pick<MensagemChat, 'id'> & Partial<MensagemChat>
            mexer((c) => trocarMensagem(c, mudanca))
            return
          }
          case 'reacao': {
            const usuario = String(dados.usuario_id ?? '')
            mexer((c) =>
              aplicarReacao(c, {
                mensagem_id: Number(dados.mensagem_id),
                emoji: (dados.emoji as string | null) ?? null,
                anterior: (dados.anterior as string | null) ?? null,
                minha: usuario === eu,
              }),
            )
            return
          }
          case 'fixada':
            mexer((c) =>
              aplicarFixada(c, {
                ...(dados as unknown as Partial<MensagemFixada>),
                fixada: dados.fixada === true,
                mensagem_id: Number(dados.mensagem_id),
              }),
            )
            return
          case 'lida':
            mexer((c) => aplicarMinLida(c, Number(dados.min_lida ?? 0)))
            return
          // SESSAO-65 (grupos): o resultado da enquete, a ciência do aviso, os
          // dados do grupo e a contagem de pessoas — tudo no lugar, sem reler
          case 'voto':
            mexer((c) =>
              aplicarVoto(
                c,
                {
                  mensagem_id: Number(dados.mensagem_id),
                  contagem: (dados.contagem as number[]) ?? [],
                  votantes: Number(dados.votantes ?? 0),
                  usuario_id: String(dados.usuario_id ?? ''),
                  opcoes: (dados.opcoes as number[]) ?? [],
                },
                eu,
              ),
            )
            return
          case 'ciencia':
            mexer((c) =>
              aplicarCiencia(
                c,
                { mensagem_id: Number(dados.mensagem_id), qtd: Number(dados.qtd ?? 0), usuario_id: String(dados.usuario_id ?? '') },
                eu,
              ),
            )
            return
          case 'conversa_alterada':
          case 'membros': {
            const mudar = (r: ConversaResumo): ConversaResumo =>
              evento === 'membros'
                ? typeof dados.membros === 'number'
                  ? { ...r, membros: dados.membros }
                  : r
                : resumoComDadosNovos(r, dados)
            mexerNasListas(clienteQuery, eu, (cache) => {
              const atual = acharConversa(cache, conversaId)
              return atual ? atualizarConversa(cache, conversaId, mudar(atual)) : cache
            })
            clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) => (r ? mudar(r) : r))
            if (evento === 'conversa_alterada') void clienteQuery.invalidateQueries({ queryKey: ['chat-dados-conversa', conversaId], refetchType: 'none' })
            return
          }
        }
      },
      (status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(desistir)
          setOuvindo(true)
          if (caiu) {
            // voltou depois de cair (pode ter perdido evento): só a 1ª página
            caiu = false
            void clienteQuery.resetQueries({ queryKey: chave })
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
  }, [eu, conversaId, clienteQuery, aoVivo])

  return useInfiniteQuery<
    PaginaMensagens,
    Error,
    CacheMensagens,
    ReturnType<typeof chaveMensagens>,
    number | null
  >({
    queryKey: chaveMensagens(eu, conversaId),
    queryFn: ({ pageParam }) => buscarMensagens(conversaId, pageParam),
    initialPageParam: null,
    getNextPageParam: (ultima) => {
      const reais = ultima.mensagens.filter((m) => !m.local)
      if (ultima.continua && reais.length > 0) return reais[reais.length - 1].id
      return reais.length >= POR_PAGINA_MENSAGENS ? reais[reais.length - 1].id : undefined
    },
    enabled: ouvindo || !aoVivo,
    gcTime: 0,
    ...SEM_RELEITURA,
  })
}

export type { CacheConversas, CacheMensagens }
