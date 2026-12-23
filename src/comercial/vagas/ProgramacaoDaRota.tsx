import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Ban, CalendarDays, CheckCircle2, Info, ListChecks, Truck, XCircle } from 'lucide-react'
import { Botao, Selecao } from '@/componentes/ui'
import { ouvirCanal } from '@/chat/canais'
import { cn } from '@/lib/cn'
import { usePermissao } from '@/permissoes/usePermissao'
import { abrirPainel, comUnidade, diaCurto, ehEcoDoMeuGesto, partesDaBarra, ROTULO_DIA, temVagas, textoDoDiaMedia } from './api'
import type { DiaDeVagas, RotuloDia } from './api'
import { JanelaDoDia } from './JanelaDoDia'
import { ModalSimular } from './ModalSimular'
import type { SimulacaoInicial } from './ModalSimular'
import { MeusPedidosDeVaga } from './MeusPedidosDeVaga'

const ICONE: Record<RotuloDia, typeof CheckCircle2> = {
  folgado: CheckCircle2,
  apertado: AlertTriangle,
  lotado: XCircle,
  sem_saida: Ban,
}
const COR: Record<RotuloDia, string> = {
  folgado: 'text-perfeito-texto',
  apertado: 'text-atencao-texto',
  lotado: 'text-danificado-texto',
  sem_saida: 'text-texto-suave',
}

/** A barra do dia em quatro partes: na rota, reservado, previsto e livre. */
export function BarraDoDia({ dia }: { dia: DiaDeVagas }) {
  const p = partesDaBarra(dia)
  if (dia.fechado) return <div className="h-3 w-full rounded-full bg-superficie-sutil" aria-hidden />
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-superficie-sutil" aria-hidden>
      <span className="h-full bg-info-forte" style={{ width: `${p.naRota}%` }} />
      <span className="h-full bg-etiqueta-rosa-borda" style={{ width: `${p.reservado}%` }} />
      <span className="h-full bg-etiqueta-cinza-borda" style={{ width: `${p.previsto}%` }} />
      <span className="h-full bg-perfeito-fundo" style={{ width: `${p.livre}%` }} />
    </div>
  )
}

export function RotuloDoDia({ rotulo }: { rotulo: RotuloDia }) {
  const Icone = ICONE[rotulo]
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm font-semibold', COR[rotulo])}>
      <Icone className="size-4" aria-hidden />
      {ROTULO_DIA[rotulo]}
    </span>
  )
}

function Legenda() {
  const item = (cor: string, texto: string) => (
    <span className="inline-flex items-center gap-1">
      <span className={cn('inline-block size-3 rounded-sm', cor)} aria-hidden />
      {texto}
    </span>
  )
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-texto-suave">
      {item('bg-info-forte', 'Na rota')}
      {item('bg-etiqueta-rosa-borda', 'Reservado')}
      {item('bg-etiqueta-cinza-borda', 'Previsto (ainda sem caminhão)')}
      {item('bg-perfeito-fundo', 'Livre')}
    </p>
  )
}

/**
 * SESSAO-82 · A aba principal do Painel do vendedor: as datas com vaga nos
 * caminhões (as próximas 3 semanas, só os dias com saída), uma requisição na
 * abertura; o dia num toque (uma requisição); a simulação. O vendedor não altera
 * nada de nenhum caminhão. Ao vivo: o banco avisa "o dia X mudou" (sem dado) e a
 * tela busca de novo o calendário e só aquele dia.
 */
export function ProgramacaoDaRota({ vendedor, aoMudarVendedor }: { vendedor: string | null; aoMudarVendedor: (id: string | null) => void }) {
  const clienteQuery = useQueryClient()
  const { pode } = usePermissao()
  // SESSAO-83: o "Ver como o vendedor" é comum às três abas (mora no Painel); aqui existe o "Todos"
  const setVendedor = aoMudarVendedor
  const [diaAberto, setDiaAberto] = useState<string | null>(null)
  const [simulando, setSimulando] = useState<{ inicial?: SimulacaoInicial } | null>(null)
  // SESSAO-82b: "Meus pedidos de vaga" abre no toque (o aviso do sino abre direto: ?vagas=1)
  const [busca, setBusca] = useSearchParams()
  const [vendoMeus, setVendoMeus] = useState(busca.get('vagas') === '1')
  // R2: o aviso do sino pede "Meus pedidos de vaga" (?vagas=1) também com o painel já aberto
  const pedeMeus = busca.get('vagas') === '1'
  useEffect(() => {
    if (pedeMeus) setVendoMeus(true)
  }, [pedeMeus])
  const fecharMeus = () => {
    setVendoMeus(false)
    if (busca.get('vagas')) {
      const novos = new URLSearchParams(busca)
      novos.delete('vagas')
      setBusca(novos, { replace: true })
    }
  }

  const painel = useQuery({
    queryKey: ['vagas', 'painel', vendedor],
    queryFn: () => abrirPainel(vendedor),
  })

  // o sinal ao vivo: "o dia X mudou" (sem dado) — relê o calendário e, se aberto, aquele dia
  useEffect(
    () =>
      ouvirCanal('plt-aviso:vagas', (evento, dados) => {
        if (evento !== 'mudou') return
        // R2: o eco do próprio gesto não relê (o gesto já releu o que estava na tela)
        if (ehEcoDoMeuGesto()) return
        void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'painel'] })
        const dia = typeof dados.dia === 'string' ? dados.dia : null
        void clienteQuery.invalidateQueries({ queryKey: dia ? ['vagas', 'dia', dia] : ['vagas', 'dia'] })
      }),
    [clienteQuery],
  )

  const p = painel.data
  const podeEscolher = pode('comercial.painel_vendedor.ver_todos') && (p?.ver_todos ?? false)
  // SESSAO-82d: no modo média sempre há dias (o limite é a média de móveis); no configurado, só com caminhão liberado
  const comVagas = p ? temVagas(p) : false
  const modoMedia = p?.modo === 'media'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        {podeEscolher && (
          <div className="w-full sm:w-72">
            <Selecao
              rotulo="Ver como o vendedor"
              placeholder="Todos (tudo aberto)"
              opcoes={[{ valor: 'todos', rotulo: 'Todos (tudo aberto)' }, ...(p?.vendedores ?? []).map((v) => ({ valor: v.id, rotulo: v.nome }))]}
              valor={vendedor ?? 'todos'}
              aoMudar={(v) => setVendedor(v === 'todos' ? null : v)}
            />
          </div>
        )}
        <Botao className="min-h-11" icone={<Truck />} onClick={() => setSimulando({})} disabled={!comVagas}>
          Simular um pedido
        </Botao>
        <Botao variante="secundaria" className="min-h-11" icone={<ListChecks />} onClick={() => setVendoMeus(true)}>
          Meus pedidos de vaga
        </Botao>
      </div>

      {p && !p.vendedor_ligado && !p.aberto && (
        <p className="flex items-start gap-2 rounded-dm border border-atencao-forte bg-atencao-fundo p-3 text-sm text-atencao-texto" role="status">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Peça ao administrador para ligar sua conta ao seu cadastro de vendedor no Tiny. Até lá, todos os pedidos
          aparecem sem os dados do cliente.
        </p>
      )}

      {painel.isPending && <p className="text-sm text-texto-suave">Carregando as vagas…</p>}
      {painel.isError && (
        <p className="text-sm text-danificado-texto" role="alert">
          {painel.error instanceof Error ? painel.error.message : 'Não deu para abrir as vagas.'}
        </p>
      )}

      {p && !comVagas && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          A logística ainda não abriu vagas para os vendedores.
        </p>
      )}

      {p && comVagas && (
        <>
          <Legenda />
          {modoMedia && (
            <p className="text-xs text-texto-suave">Limite pela média de móveis que saíram por dia nos últimos 60 dias.</p>
          )}
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {p.dias.map((d) => (
              <li key={d.dia}>
                <button
                  type="button"
                  onClick={() => setDiaAberto(d.dia)}
                  className="flex min-h-11 w-full flex-col gap-2 rounded-dm border border-borda bg-superficie p-3 text-left hover:border-borda-forte focus-visible:outline focus-visible:outline-2"
                  aria-label={`${diaCurto(d.dia)}: ${ROTULO_DIA[d.rotulo]}${d.fechado ? '' : modoMedia ? `, ${Number(d.ocupado ?? 0)} de ${comUnidade(d.capacidade, p.unidade)}` : `, ${comUnidade(d.livre, p.unidade)} livres de ${comUnidade(d.capacidade, p.unidade)}`}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold capitalize text-texto">
                      <CalendarDays className="size-4 text-texto-suave" aria-hidden />
                      {diaCurto(d.dia)}
                    </span>
                    <RotuloDoDia rotulo={d.rotulo} />
                  </span>
                  <BarraDoDia dia={d} />
                  <span className="text-xs text-texto-suave tabular-nums">
                    {d.fechado
                      ? d.motivo ?? 'Sem saída neste dia'
                      : modoMedia
                        ? textoDoDiaMedia(d, p.unidade)
                        : `${comUnidade(d.livre, p.unidade)} livres de ${comUnidade(d.capacidade, p.unidade)} · ${comUnidade(d.na_rota, p.unidade)} na rota${Number(d.reservado) > 0 ? ` · ${comUnidade(d.reservado, p.unidade)} reservados` : ''}${Number(d.previsto) > 0 ? ` · ${comUnidade(d.previsto, p.unidade)} previstos` : ''}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {p.dias.length === 0 && <p className="text-sm text-texto-suave">Nenhum dia com saída nas próximas 3 semanas.</p>}
        </>
      )}

      {diaAberto && <JanelaDoDia dia={diaAberto} vendedor={vendedor} aoFechar={() => setDiaAberto(null)} />}
      {simulando && <ModalSimular inicial={simulando.inicial} modoMedia={modoMedia} aoFechar={() => setSimulando(null)} />}
      {vendoMeus && (
        <MeusPedidosDeVaga
          vendedor={vendedor}
          aoFechar={fecharMeus}
          aoPedirOutra={(inicial) => {
            fecharMeus()
            setSimulando({ inicial })
          }}
        />
      )}
    </div>
  )
}
