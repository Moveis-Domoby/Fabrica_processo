import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Selecao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import {
  abrirResultados,
  diferenca,
  mesAbreviado,
  mesMinusculo,
  mil,
  nomeDoMes,
  partesDoMovel,
  reais,
  reaisInteiro,
  textoDoPeriodo,
} from './api'
import type { MesDoGrafico, RespostaResultados } from './api'

interface Props {
  vendedor: string | null
  aoMudarVendedor: (id: string | null) => void
}

const cartao = 'rounded-dm border border-borda bg-superficie p-3 sm:p-4'

/**
 * SESSAO-83 · Painel do vendedor › Meus resultados — "como estou no mês?". Uma
 * requisição por mês, tudo pronto do banco. O mês atual vai do dia 1 até ONTEM e
 * compara com os mesmos dias do mês anterior; mês fechado compara inteiro com
 * inteiro. Venda = sem cancelado nem devolvido (os dois aparecem à parte). Sem
 * comparação com outro vendedor, meta ou comissão.
 */
export function MeusResultados({ vendedor, aoMudarVendedor }: Props) {
  const [mes, setMes] = useState<string | null>(null)
  const q = useQuery({
    queryKey: ['vendedor', 'resultados', vendedor, mes],
    queryFn: () => abrirResultados(vendedor, mes),
    placeholderData: keepPreviousData,
  })
  const r = q.data
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        {r?.ver_todos && (
          <div className="w-full sm:w-64">
            <Selecao
              rotulo="Ver como o vendedor"
              opcoes={r.vendedores.map((v) => ({ valor: v.id, rotulo: v.nome }))}
              valor={r.vendedor_id ?? undefined}
              aoMudar={(v) => {
                setMes(null)
                aoMudarVendedor(v)
              }}
            />
          </div>
        )}
        {r?.vendedor_ligado && r.mes && (
          <div className="w-full sm:w-56">
            <Selecao rotulo="Mês" opcoes={r.meses.map((m) => ({ valor: m, rotulo: nomeDoMes(m) }))} valor={r.mes} aoMudar={(m) => setMes(m)} />
          </div>
        )}
        {r?.vendedor_ligado && <p className="text-sm text-texto-suave sm:pb-3">{textoDoPeriodo(r)}</p>}
      </div>

      {q.isError && (
        <p role="alert" className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {(q.error as Error).message}
        </p>
      )}
      {q.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}
      {r && !r.vendedor_ligado && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          {r.ver_todos
            ? 'Nenhum vendedor está ligado ao Tiny ainda. Ligue em Configurações › Equipe, no campo "Vendedor no Tiny".'
            : 'Sua conta ainda não está ligada ao seu cadastro de vendedor no Tiny. Peça ao administrador para ligar.'}
        </p>
      )}
      {r?.vendedor_ligado && r.numeros && <Painel r={r} />}
    </div>
  )
}

function Numero({ nome, valor, agora, antes, formato }: { nome: string; valor: string; agora: number; antes: number; formato: (n: number) => string }) {
  const d = diferenca(agora, antes)
  return (
    <div className={cn(cartao, 'flex flex-col gap-0.5')}>
      <span className="text-xs text-texto-suave">{nome}</span>
      <strong className="text-2xl font-semibold tabular-nums text-texto sm:text-3xl">{valor}</strong>
      {d && (
        <span className={cn('text-xs font-semibold tabular-nums', d.sobe === null ? 'text-texto-suave' : d.sobe ? 'text-perfeito-forte' : 'text-atencao-forte')}>
          {d.texto}
        </span>
      )}
      <span className="text-xs text-texto-suave tabular-nums">antes {formato(antes)}</span>
    </div>
  )
}

function Painel({ r }: { r: RespostaResultados }) {
  const n = r.numeros!
  const ticket = n.vendas ? n.faturamento / n.vendas : 0
  const ticketAntes = n.vendas_antes ? n.faturamento_antes / n.vendas_antes : 0
  const mesAntes = r.periodo ? mesMinusculo(r.periodo.de_antes) : ''
  const nomeMes = r.mes ? mesMinusculo(`${r.mes}-01`) : ''
  const fora = r.fora!
  const prazo = r.prazo!
  const quem = r.quem!
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero nome="Faturamento" valor={reaisInteiro(n.faturamento)} agora={n.faturamento} antes={n.faturamento_antes} formato={reaisInteiro} />
        <Numero nome="Vendas" valor={String(n.vendas)} agora={n.vendas} antes={n.vendas_antes} formato={String} />
        <Numero nome="Ticket médio" valor={reaisInteiro(ticket)} agora={ticket} antes={ticketAntes} formato={reaisInteiro} />
        <Numero nome="Clientes" valor={String(n.clientes)} agora={n.clientes} antes={n.clientes_antes} formato={String} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Grafico meses={r.grafico ?? []} corte={r.corte ?? null} mesEscolhido={r.mes ?? ''} />
        <div className="flex flex-col gap-3">
          <section className={cartao} aria-labelledby="quem-comprou">
            <h2 id="quem-comprou" className="text-sm font-semibold text-texto">Quem comprou</h2>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <strong className="block text-2xl tabular-nums">{quem.novos}</strong>
                <span className="text-sm">{quem.novos === 1 ? 'novo' : 'novos'}</span>
                <span className="block text-xs text-texto-suave">{quem.novos_antes} em {mesAntes}</span>
              </div>
              <div>
                <strong className="block text-2xl tabular-nums">{quem.voltaram}</strong>
                <span className="text-sm">voltaram a comprar</span>
                <span className="block text-xs text-texto-suave">{quem.voltaram_antes} em {mesAntes}</span>
              </div>
            </div>
          </section>
          <section className={cartao} aria-labelledby="no-prazo">
            <h2 id="no-prazo" className="text-sm font-semibold text-texto">Entregas no prazo</h2>
            {prazo.sem_registro ? (
              <p className="mt-2 text-sm text-texto-suave">Sem registro. O registro das entregas começa em 19/10/2026.</p>
            ) : prazo.entregues === 0 ? (
              <p className="mt-2 text-sm text-texto-suave">Nenhum pedido entregue no período.</p>
            ) : (
              <>
                <div className="mt-2">
                  <strong className="text-2xl tabular-nums">{pct(prazo.no_prazo, prazo.entregues)}%</strong>{' '}
                  <span className="text-sm text-texto-suave">
                    {prazo.no_prazo} de {prazo.entregues} {prazo.entregues === 1 ? 'pedido entregue' : 'pedidos entregues'}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${pct(prazo.no_prazo, prazo.entregues)}% no prazo`}
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-superficie-sutil"
                >
                  <div className="h-full rounded-full bg-acao" style={{ width: `${pct(prazo.no_prazo, prazo.entregues)}%` }} />
                </div>
              </>
            )}
            <span className="mt-2 block text-xs text-texto-suave">
              {prazo.sem_registro_antes
                ? `Em ${mesAntes}, sem registro`
                : prazo.entregues_antes
                  ? `Em ${mesAntes}, ${pct(prazo.no_prazo_antes, prazo.entregues_antes)}% (${prazo.no_prazo_antes} de ${prazo.entregues_antes})`
                  : `Em ${mesAntes}, nenhum pedido entregue`}
            </span>
          </section>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className={cartao} aria-labelledby="moveis">
          <h2 id="moveis" className="text-sm font-semibold text-texto">Móveis que mais vendeu</h2>
          {r.moveis?.length ? (
            <table className="mt-2 w-full text-sm">
              <thead className="text-left text-xs text-texto-suave">
                <tr>
                  <th scope="col" className="py-1.5 font-medium">Móvel</th>
                  <th scope="col" className="py-1.5 text-right font-medium">Unid.</th>
                  <th scope="col" className="py-1.5 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {r.moveis.map((m) => {
                  const p = partesDoMovel(m.descricao)
                  return (
                    <tr key={m.descricao} className="border-t border-borda align-top">
                      <td className="py-2 pr-2">
                        {p.nome}
                        {p.detalhe && <span className="block text-xs text-texto-suave">{p.detalhe}</span>}
                      </td>
                      <td className="py-2 text-right tabular-nums">{m.unidades}</td>
                      <td className="py-2 text-right tabular-nums">{reais(m.valor)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-sm text-texto-suave">Nenhum móvel vendido no período.</p>
          )}
        </section>
        <section className={cn(cartao, 'self-start')} aria-labelledby="fora">
          <h2 id="fora" className="text-sm font-semibold text-texto">Fora da conta</h2>
          <div className="mt-2 flex justify-between text-sm">
            <span>{fora.cancelados} {fora.cancelados === 1 ? 'cancelado' : 'cancelados'}</span>
            <strong className="tabular-nums">{reais(fora.valor_cancelados)}</strong>
          </div>
          <div className="mt-1 flex justify-between text-sm">
            <span>{fora.devolvidos} {fora.devolvidos === 1 ? 'devolvido' : 'devolvidos'}</span>
            <strong className="tabular-nums">{reais(fora.valor_devolvidos)}</strong>
          </div>
          <p className="mt-2 text-xs text-texto-suave">Pedidos feitos em {nomeMes}. Não entram em vendas nem em faturamento.</p>
        </section>
      </div>
    </div>
  )
}

function Grafico({ meses, corte, mesEscolhido }: { meses: MesDoGrafico[]; corte: number | null; mesEscolhido: string }) {
  const [tocado, setTocado] = useState<string | null>(null)
  const teto = Math.max(1, ...meses.map((m) => m.ate + m.resto))
  const dica = (m: MesDoGrafico) =>
    corte
      ? `${mesAbreviado(m.mes)}: até o dia ${corte}, ${reaisInteiro(m.ate)} · mês, ${reaisInteiro(m.ate + m.resto)}`
      : `${mesAbreviado(m.mes)}: ${m.ate + m.resto ? reaisInteiro(m.ate + m.resto) : 'sem vendas'}`
  const escolhido = meses.find((m) => m.mes === tocado)
  return (
    <section className={cartao} aria-labelledby="fat-mes">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="fat-mes" className="text-sm font-semibold text-texto">Faturamento por mês</h2>
        {corte && (
          <span className="flex gap-3 text-xs text-texto-suave">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-acao" aria-hidden />
              Até o dia {corte}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-acao/40" aria-hidden />
              Resto do mês
            </span>
          </span>
        )}
      </div>
      <p className="sr-only">{meses.map(dica).join('. ')}</p>
      <div className="mt-3 flex h-56 items-end gap-2 border-b border-borda sm:gap-4" aria-hidden={false}>
        {meses.map((m) => {
          const total = m.ate + m.resto
          const hAte = (m.ate / teto) * 100
          const hResto = (m.resto / teto) * 100
          return (
            <button
              key={m.mes}
              type="button"
              title={dica(m)}
              aria-label={dica(m)}
              aria-pressed={tocado === m.mes}
              onClick={() => setTocado((t) => (t === m.mes ? null : m.mes))}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end focus-visible:outline-2"
            >
              <span className="mb-1 text-[11px] whitespace-nowrap text-texto-suave tabular-nums sm:text-xs">
                <span className="sm:hidden">{mil(total, true)}</span>
                <span className="hidden sm:inline">{mil(total)}</span>
              </span>
              {total > 0 && (
                <span className="flex w-full max-w-12 flex-col" style={{ height: `${hAte + hResto}%` }}>
                  <span className="w-full rounded-t-sm bg-acao/40" style={{ height: `${hResto + hAte ? (hResto / (hResto + hAte)) * 100 : 0}%` }} />
                  <span className={cn('w-full bg-acao', !m.resto && 'rounded-t-sm')} style={{ height: `${hResto + hAte ? (hAte / (hResto + hAte)) * 100 : 0}%` }} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="mt-1 flex gap-2 text-xs text-texto-suave sm:gap-4">
        {meses.map((m) => (
          <span key={m.mes} className={cn('flex-1 text-center', m.mes === mesEscolhido && 'font-semibold text-texto')}>
            {mesAbreviado(m.mes)}
          </span>
        ))}
      </div>
      <p className="mt-2 min-h-5 text-xs text-texto-suave" aria-live="polite">
        {escolhido ? dica(escolhido) : ''}
      </p>
    </section>
  )
}
