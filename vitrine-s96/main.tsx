/**
 * A VITRINE da SESSAO-96: os cards da CNC e da SECC com a linha das chapas, a tela
 * "Chapas" e o bloco "Corte" da janela do card, com o banco local já semeado
 * (vitrine-s96/bancoLocal.mjs).
 *   ?eu=opc  operador da CNC (no computador)     ?eu=tab  o tablet da CNC (marca pelo PIN 11)
 *   ?eu=ops  operador da SECC                     ?eu=pcp  quem libera no PCP (liga projeto e pedido)
 *   ?setor=cnc | secc                             ?modo=tablet (a tela do galpão, letra grande)
 * A casca (menu, sino) e o quadro inteiro são os do site; aqui só os cards do setor.
 */
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { CartaoUnidade } from '@/kanban/componentes/CartaoUnidade'
import { BotaoChapas } from '@/kanban/corte/BotaoChapas'
import { BlocoCorteDoCard } from '@/kanban/corte/BlocoCorteDoCard'
import { maquinaDoSetor } from '@/kanban/corte/corte'
import { ouvirCanal } from '@/chat/canais'
import type { Card } from '@/kanban/tipos'
import { pedirLocal } from './supabaseLocal'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = { ...quem.data, ativo: true, foto_caminho: null, areas: [], cargo: null, modo: null } as unknown as Perfil
const busca = new URLSearchParams(location.search)
const codigoDoSetor = busca.get('setor') ?? 'cnc'
const modoTablet = busca.get('modo') === 'tablet'
const AGORA = Date.now()

// eslint-disable-next-line react-refresh/only-export-components -- a vitrine não precisa de recarga rápida
function Vitrine() {
  const [setorId, setSetorId] = useState<number | null>(null)
  useEffect(() => {
    void (async () => {
      const r = await pedirLocal('/rpc/plt_fn_chapas_lista', JSON.stringify({ p_maquina: maquinaDoSetor(codigoDoSetor) }))
      setSetorId(r.data?.setor_id ?? null)
    })()
  }, [])
  const quadro = useQuery({
    queryKey: ['vitrine-quadro', setorId],
    queryFn: async () => (await pedirLocal('/rpc/plt_fn_quadro_setor', JSON.stringify({ p_setor_id: setorId, p_por_coluna: 10 }))).data,
    enabled: setorId !== null,
  })
  // ao vivo: o mesmo canal do quadro (o do setor)
  useEffect(() => {
    if (setorId === null) return
    return ouvirCanal(`plt-aviso:setor_${setorId}`, (e) => {
      if (e === 'mudou') void cliente.invalidateQueries({ queryKey: ['vitrine-quadro', setorId] })
    })
  }, [setorId])
  const cards: Card[] = (quadro.data?.colunas ?? []).flatMap((c: { cards: Card[] }) => c.cards)
  const [aberto, setAberto] = useState<number | null>(null)
  const nome = codigoDoSetor === 'cnc' ? 'CNC' : 'SECC'
  return (
    <div className={modoTablet ? 'min-h-dvh bg-fundo' : 'min-h-dvh bg-fundo p-2 sm:p-4'}>
      {modoTablet ? (
        <header className="flex flex-wrap items-center gap-3 bg-grafite-700 px-4 py-3">
          <h1 className="font-marca text-2xl font-semibold text-white sm:text-3xl">{nome}</h1>
          <span className="rounded-full bg-grafite-600 px-3 py-1 text-sm font-medium text-grafite-100 tabular-nums">{cards.length} no setor</span>
          <span className="ml-auto flex flex-wrap items-center justify-end gap-1">
            {setorId !== null && <BotaoChapas setor={{ id: setorId, codigo: codigoDoSetor }} modoTablet={perfil.conta_tablet === true} className="text-grafite-100 hover:bg-grafite-600" />}
          </span>
        </header>
      ) : (
        <nav className="mb-3 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
          <b>Vitrine (banco local) · {perfil.nome} · quadro da {nome}</b>
          {setorId !== null && <BotaoChapas setor={{ id: setorId, codigo: codigoDoSetor }} />}
        </nav>
      )}
      <main className={modoTablet ? 'p-4' : ''}>
        {quadro.isLoading && <p>Abrindo o quadro…</p>}
        {quadro.error && <p>{(quadro.error as Error).message}</p>}
        <div className={modoTablet ? 'grid max-w-3xl gap-3 sm:grid-cols-2' : 'grid max-w-4xl gap-3 sm:grid-cols-3'}>
          {cards.map((card) => (
            <div key={card.id} className="flex flex-col gap-2">
              <CartaoUnidade
                card={card}
                agora={AGORA}
                tamanho={modoTablet ? 'galpao' : 'padrao'}
                semCapa
                maquinaDoCorte={maquinaDoSetor(codigoDoSetor)}
                aoAbrir={() => setAberto(aberto === card.id ? null : card.id)}
              />
              {aberto === card.id && (
                <div className="rounded-dm border border-borda bg-superficie p-3">
                  <p className="mb-2 text-xs text-texto-suave">Janela do card (só o bloco novo)</p>
                  <BlocoCorteDoCard cardId={card.id} />
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos: [], ehLider: false, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <Vitrine />
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
