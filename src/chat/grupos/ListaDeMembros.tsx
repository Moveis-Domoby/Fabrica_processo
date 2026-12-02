import { useEffect, useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { EllipsisVertical, MessageCircle, Search, ShieldCheck, ShieldOff, UserMinus, Megaphone, MegaphoneOff } from 'lucide-react'
import { Botao, Campo, useNotificacao } from '@/componentes/ui'
import { abrirParticular } from '../api'
import { AvatarChat } from '../componentes/AvatarChat'
import { MenuDeAcoes } from '../componentes/MenuDeAcoes'
import type { ItemMenu } from '../componentes/MenuDeAcoes'
import { definirPapel, membrosDaConversa, POR_PAGINA_MEMBROS, removerPessoa } from './api'
import type { CursorMembros } from './api'
import type { DadosConversa, MembroGrupo } from './tipos'
import { textoCarregando } from './carregando'

/**
 * Os membros do grupo/canal (SESSAO-65): busca no servidor (depois de uma
 * pausa), 20 por vez por cursor, quem administra primeiro. O menu de cada um:
 * mandar mensagem, tornar/deixar de ser administrador (grupo), liberar/tirar
 * a permissão de publicar (canal de avisos) e remover.
 */
export function ListaDeMembros({
  eu,
  dados,
  aoAbrirConversa,
}: {
  eu: string
  dados: DadosConversa
  aoAbrirConversa?: (conversaId: number) => void
  /** SESSAO-67 (auditoria): não é mais usado — papel e remoção mudam a lista no lugar. */
  aoMudar?: () => void
}) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [busca, setBusca] = useState('')
  const [buscaFeita, setBuscaFeita] = useState('')
  const [menu, setMenu] = useState<{ m: MembroGrupo; x: number; y: number } | null>(null)
  const chave = ['chat-membros', dados.conversa_id, buscaFeita]

  useEffect(() => {
    const espera = setTimeout(() => setBuscaFeita(busca.trim()), 300)
    return () => clearTimeout(espera)
  }, [busca])

  const primeiraPagina = buscaFeita === '' ? dados.membros_pagina : undefined
  const membros = useInfiniteQuery({
    queryKey: chave,
    queryFn: ({ pageParam }) => membrosDaConversa(dados.conversa_id, buscaFeita, pageParam),
    initialPageParam: null as CursorMembros | null,
    getNextPageParam: (ultima) =>
      ultima.length >= POR_PAGINA_MEMBROS
        ? { ordem: ultima[ultima.length - 1].ordem, nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id }
        : undefined,
    // a 1ª página já veio com os dados do grupo (abrir o painel = uma leitura)
    ...(primeiraPagina ? { initialData: { pages: [primeiraPagina], pageParams: [null] } } : {}),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const lista = membros.data?.pages.flat() ?? []
  const total = membros.data?.pages[0]?.[0]?.total ?? (buscaFeita ? lista.length : dados.membros)

  const ehAvisos = dados.tipo === 'avisos'
  const administra = dados.eu.administra
  // SESSAO-67 (auditoria): mudar papel e remover mexem na lista NO LUGAR (antes:
  // reler os membros + reler os dados do grupo = 2 leituras em cascata por toque)
  type PaginasMembros = { pages: MembroGrupo[][]; pageParams: unknown[] }
  const mexerNosMembros = (mudar: (m: MembroGrupo) => MembroGrupo | null, deltaTotal = 0) =>
    clienteQuery.setQueriesData<PaginasMembros>({ queryKey: ['chat-membros', dados.conversa_id] }, (c) => {
      if (!c) return c
      const pages = c.pages.map((pg) => pg.map(mudar).filter((m): m is MembroGrupo => m !== null))
      const primeiro = pages[0]?.[0]
      if (primeiro && primeiro.total !== null && deltaTotal) pages[0][0] = { ...primeiro, total: Math.max(0, primeiro.total + deltaTotal) }
      return { ...c, pages }
    })
  const papel = useMutation({
    mutationFn: ({ m, novo }: { m: MembroGrupo; novo: 'membro' | 'administrador' | 'escritor' }) =>
      definirPapel(dados.conversa_id, m.usuario_id, novo),
    onSuccess: (_v, { m, novo }) =>
      mexerNosMembros((x) =>
        x.usuario_id === m.usuario_id ? { ...x, papel: novo, ordem: novo === 'administrador' ? 0 : novo === 'escritor' ? 1 : 2 } : x,
      ),
    onError: (e: Error) => notificar({ titulo: 'Não deu para mudar', descricao: e.message, tom: 'atencao' }),
  })
  const remover = useMutation({
    mutationFn: (m: MembroGrupo) => removerPessoa(dados.conversa_id, m.usuario_id),
    onSuccess: (_v, m) => {
      notificar({ titulo: `${m.nome} saiu do ${ehAvisos ? 'canal' : 'grupo'}`, tom: 'perfeito' })
      mexerNosMembros((x) => (x.usuario_id === m.usuario_id ? null : x), -1)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para remover', descricao: e.message, tom: 'atencao' }),
  })
  const conversar = useMutation({
    mutationFn: (m: MembroGrupo) => abrirParticular(m.usuario_id),
    onSuccess: (id) => aoAbrirConversa?.(id),
    onError: (e: Error) => notificar({ titulo: 'Não deu para abrir a conversa', descricao: e.message, tom: 'danificado' }),
  })

  function itens(m: MembroGrupo): ItemMenu[] {
    const lista: ItemMenu[] = []
    if (aoAbrirConversa && m.ativo) {
      lista.push({ rotulo: 'Mandar mensagem', icone: <MessageCircle />, aoEscolher: () => conversar.mutate(m) })
    }
    // SESSAO-68 (o dono, 02/12): quem criou o grupo é administrador para sempre —
    // ninguém o rebaixa nem o tira (o banco também recusa)
    const criador = !ehAvisos && !!dados.criada_por && m.usuario_id === dados.criada_por
    if (administra && !criador) {
      if (!ehAvisos) {
        lista.push(
          m.papel === 'administrador'
            ? { rotulo: 'Deixar de ser administrador', icone: <ShieldOff />, aoEscolher: () => papel.mutate({ m, novo: 'membro' }) }
            : { rotulo: 'Tornar administrador', icone: <ShieldCheck />, aoEscolher: () => papel.mutate({ m, novo: 'administrador' }) },
        )
      } else if (m.papel !== 'administrador') {
        lista.push(
          m.papel === 'escritor'
            ? { rotulo: 'Tirar a permissão de publicar', icone: <MegaphoneOff />, aoEscolher: () => papel.mutate({ m, novo: 'membro' }) }
            : { rotulo: 'Liberar para publicar', icone: <Megaphone />, aoEscolher: () => papel.mutate({ m, novo: 'escritor' }) },
        )
      }
      if (!dados.obrigatorio) {
        lista.push({
          rotulo: ehAvisos ? 'Tirar do canal' : 'Remover do grupo',
          icone: <UserMinus />,
          perigo: true,
          aoEscolher: () => remover.mutate(m),
        })
      }
    }
    return lista
  }

  return (
    <section aria-label="Pessoas" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-texto">
        {total === 1 ? '1 pessoa' : `${total} pessoas`}
      </h3>
      <Campo
        rotulo="Buscar pessoa"
        rotuloOculto
        placeholder="Buscar pessoa"
        prefixo={<Search />}
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        autoComplete="off"
      />
      <ul className="flex flex-col rounded-dm border border-borda">
        {membros.isPending && <li className="px-3 py-4 text-sm text-texto-fraco">{textoCarregando(membros)}</li>}
        {membros.isError && <li className="px-3 py-4 text-sm text-danificado-texto">{membros.error.message}</li>}
        {!membros.isPending && !membros.isError && lista.length === 0 && (
          <li className="px-3 py-4 text-sm text-texto-fraco">Ninguém com esse nome aqui.</li>
        )}
        {lista.map((m) => {
          const acoes = m.usuario_id === eu ? [] : itens(m)
          return (
            <li key={m.usuario_id} className="flex min-h-toque-md items-center gap-3 border-b border-borda px-3 py-2 last:border-b-0">
              <AvatarChat nome={m.nome} foto={m.foto_caminho} tamanho="sm" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-texto">
                  {m.nome}
                  {m.usuario_id === eu && ' (você)'}
                </span>
                {(m.papel === 'administrador' || m.papel === 'escritor' || !m.ativo) && (
                  <span className="text-xs text-texto-suave">
                    {[
                      // SESSAO-68: o criador do grupo é marcado
                      !ehAvisos && dados.criada_por && m.usuario_id === dados.criada_por
                        ? 'Criador · Administrador'
                        : m.papel === 'administrador'
                          ? 'Administrador'
                          : m.papel === 'escritor'
                            ? 'Publica avisos'
                            : '',
                      m.ativo ? '' : 'não está mais ativo',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
              </span>
              {acoes.length > 0 && (
                <button
                  type="button"
                  aria-label={`Opções de ${m.nome}`}
                  aria-haspopup="menu"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect()
                    setMenu({ m, x: r.right - 240, y: r.bottom + 4 })
                  }}
                  className="toque-seguro inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
                >
                  <EllipsisVertical aria-hidden className="size-5" />
                </button>
              )}
            </li>
          )
        })}
        {membros.hasNextPage && (
          <li className="p-2">
            <Botao variante="fantasma" larguraTotal carregando={membros.isFetchingNextPage} onClick={() => void membros.fetchNextPage()}>
              Ver mais pessoas
            </Botao>
          </li>
        )}
      </ul>
      <MenuDeAcoes
        aberto={menu !== null}
        ancora={menu}
        rotulo={menu ? `Opções de ${menu.m.nome}` : 'Opções'}
        itens={menu ? itens(menu.m) : []}
        aoFechar={() => setMenu(null)}
      />
    </section>
  )
}
