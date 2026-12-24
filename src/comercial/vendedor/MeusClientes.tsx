import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { AlertTriangle, Copy, Search } from 'lucide-react'
import { BadgeEstado, Botao, Campo, Selecao, useNotificacao } from '@/componentes/ui'
import type { Estado } from '@/componentes/ui'
import { useAoVivo } from '@/lib/aoVivo'
import { cn } from '@/lib/cn'
import {
  abrirClientes,
  copiarTelefone,
  dataCheia,
  dataCurta,
  FILTROS,
  GRUPOS,
  haQuantosDias,
  lugar,
  numero,
  previstoCurto,
  reais,
  resumoDosItens,
  ROTULO_ESTADO_VIVO,
  telefoneDeGente,
  textoAtraso,
} from './api'
import type { EstadoPedidoVivo, FiltroClientes, LinhaAberto, LinhaCliente, RespostaClientes } from './api'
import { JanelaDoCliente } from './JanelaDoCliente'

const TOM: Record<EstadoPedidoVivo, Estado> = { no_pcp: 'neutro', em_producao: 'informativo', pronto: 'perfeito' }

export function SeloDoEstado({ estado }: { estado: EstadoPedidoVivo }) {
  return <BadgeEstado estado={TOM[estado]} rotulo={ROTULO_ESTADO_VIVO[estado]} tamanho="sm" />
}

/** A frase da situação: em destaque (cor + ícone), quando o banco marca — a frase sempre diz. */
export function NotaDaSituacao({ texto, destaque, className }: { texto: string | null; destaque?: boolean; className?: string }) {
  if (!texto) return null
  return (
    <span className={cn('inline-flex items-start gap-1 text-xs', destaque ? 'font-medium text-atencao-forte' : 'text-texto-suave', className)}>
      {destaque && <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />}
      {texto}
    </span>
  )
}

export function BotaoCopiar({ telefone, nome, comTexto = false }: { telefone: string; nome: string; comTexto?: boolean }) {
  const notificar = useNotificacao()
  if (!telefone) return <span className="text-xs text-texto-fraco">Sem telefone</span>
  return (
    <button
      type="button"
      className="toque-seguro inline-flex min-h-11 items-center gap-1.5 rounded-dm px-1 text-xs whitespace-nowrap lg:text-sm tabular-nums text-texto hover:bg-superficie-sutil focus-visible:outline-2"
      aria-label={`Copiar o telefone de ${nome}`}
      onClick={async (e) => {
        e.stopPropagation()
        const ok = await copiarTelefone(telefone)
        notificar(ok ? { titulo: 'Telefone copiado', tom: 'perfeito' } : { titulo: 'Não consegui copiar', descricao: 'Selecione o número e copie à mão.', tom: 'atencao' })
      }}
    >
      {telefoneDeGente(telefone)}
      {comTexto ? <span className="text-texto-suave">· Copiar</span> : <Copy className="size-4 text-texto-suave" aria-hidden />}
    </button>
  )
}

interface Props {
  vendedor: string | null
  aoMudarVendedor: (id: string | null) => void
}

/**
 * SESSAO-83 · Painel do vendedor › Meus clientes — "quando chega?" e "quem eu chamo
 * de volta?". Uma requisição por filtro (as contagens vêm junto); "Ver mais" busca
 * só a próxima página; a busca é no servidor (espera a pessoa parar de digitar).
 * Ao vivo: os pedidos em aberto releem quando o banco avisa que um card ou uma
 * rota mudou (o aviso não leva dado de cliente).
 */
export function MeusClientes({ vendedor, aoMudarVendedor }: Props) {
  const [filtro, setFiltro] = useState<FiltroClientes>('aberto')
  const [texto, setTexto] = useState('')
  const [busca, setBusca] = useState('')
  const [pessoa, setPessoa] = useState<{ id: string; vendedor: string | null } | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setBusca(texto.trim()), 400)
    return () => clearTimeout(t)
  }, [texto])

  const chave = ['vendedor', 'clientes', vendedor, filtro, busca] as const
  const q = useInfiniteQuery({
    queryKey: chave,
    queryFn: ({ pageParam }) => abrirClientes({ vendedor, filtro, busca, depois: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (ultima: RespostaClientes) => (ultima.tem_mais ? ultima.depois : null),
  })
  // os pedidos em aberto ao vivo (só com o filtro aberto na tela)
  useAoVivo(['painel', 'vagas'], [['vendedor', 'clientes', vendedor, 'aberto']], { ligado: filtro === 'aberto', esperaMs: 1500, espalharMs: 2000 })

  const primeira = q.data?.pages[0]
  const linhas = useMemo(() => q.data?.pages.flatMap((p) => p.linhas) ?? [], [q.data])
  const hoje = primeira?.hoje ?? new Date().toISOString().slice(0, 10)
  const vendedorEfetivo = primeira?.vendedor_id ?? vendedor

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {primeira?.ver_todos && (
          <div className="w-full sm:w-64">
            <Selecao
              rotulo="Ver como o vendedor"
              opcoes={primeira.vendedores.map((v) => ({ valor: v.id, rotulo: v.nome }))}
              valor={vendedorEfetivo ?? undefined}
              aoMudar={(v) => aoMudarVendedor(v)}
            />
          </div>
        )}
        <div className="w-full sm:flex-1">
          <Campo
            rotulo="Buscar cliente"
            type="search"
            placeholder="Nome, telefone, CPF ou nº do pedido"
            prefixo={<Search />}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
      </div>

      <div role="group" aria-label="Filtrar clientes" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible">
        {FILTROS.map((f) => {
          const ativo = f.filtro === filtro
          return (
            <button
              key={f.filtro}
              type="button"
              aria-pressed={ativo}
              onClick={() => setFiltro(f.filtro)}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-dm border px-3 text-sm whitespace-nowrap focus-visible:outline-2',
                ativo ? 'border-acao bg-acao/15 font-semibold text-texto' : 'border-borda-forte bg-superficie text-texto-suave hover:bg-superficie-sutil',
              )}
            >
              {f.nome}
              <strong className="tabular-nums text-texto">{primeira ? numero(primeira.contagens[f.filtro]) : '…'}</strong>
            </button>
          )
        })}
      </div>

      {q.isError && (
        <p role="alert" className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {(q.error as Error).message}
        </p>
      )}
      {primeira && !primeira.vendedor_ligado && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          {primeira.ver_todos
            ? 'Nenhum vendedor está ligado ao Tiny ainda. Ligue em Configurações › Equipe, no campo "Vendedor no Tiny".'
            : 'Sua conta ainda não está ligada ao seu cadastro de vendedor no Tiny. Peça ao administrador para ligar.'}
        </p>
      )}
      {q.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}

      {primeira?.vendedor_ligado && filtro === 'aberto' && (
        <PedidosEmAberto linhas={linhas as LinhaAberto[]} grupos={primeira.grupos} hoje={hoje} abrir={(id) => setPessoa({ id, vendedor: vendedorEfetivo })} />
      )}
      {primeira?.vendedor_ligado && filtro !== 'aberto' && (
        <ListaDeClientes
          linhas={linhas as LinhaCliente[]}
          filtro={filtro}
          total={busca ? null : primeira.contagens[filtro]}
          abrir={(id) => setPessoa({ id, vendedor: vendedorEfetivo })}
        />
      )}
      {primeira?.vendedor_ligado && !linhas.length && !q.isFetching && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          {busca ? 'Nenhum cliente com essa busca neste filtro.' : filtro === 'aberto' ? 'Nenhum pedido em aberto.' : 'Nenhum cliente neste filtro.'}
        </p>
      )}
      {q.hasNextPage && (
        <div>
          <Botao variante="secundaria" onClick={() => q.fetchNextPage()} carregando={q.isFetchingNextPage}>
            Ver mais
          </Botao>
        </div>
      )}

      {pessoa && <JanelaDoCliente pessoa={pessoa.id} vendedor={pessoa.vendedor} aoFechar={() => setPessoa(null)} />}
    </div>
  )
}

function PedidosEmAberto({ linhas, grupos, hoje, abrir }: {
  linhas: LinhaAberto[]
  grupos: RespostaClientes['grupos']
  hoje: string
  abrir: (pessoa: string) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      {GRUPOS.map((g) => {
        const doGrupo = linhas.filter((l) => l.grupo === g.grupo)
        if (!doGrupo.length) return null
        const atrasados = g.grupo === 1
        return (
          <section key={g.grupo} aria-labelledby={`grupo-${g.grupo}`} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h2 id={`grupo-${g.grupo}`} className={cn('text-base font-semibold', atrasados ? 'text-atencao-forte' : 'text-texto')}>
                {g.nome} · {grupos[String(g.grupo)] ?? doGrupo.length}
              </h2>
              {g.nota && <span className="text-xs text-texto-suave">{g.nota}</span>}
            </div>
            {/* computador e tablet: a tabela */}
            <div className="hidden overflow-hidden rounded-dm border border-borda bg-superficie md:block">
              <table className="w-full table-fixed text-sm">
                {/* as mesmas larguras em todos os grupos: as colunas se alinham de um grupo para o outro */}
                <colgroup>
                  <col className="w-[21%]" />
                  <col className="w-[19%]" />
                  <col className="w-[21%]" />
                  <col className="w-[27%]" />
                  <col className="w-[12%]" />
                </colgroup>
                <thead className="bg-superficie-sutil text-left text-xs text-texto-suave">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Cliente</th>
                    <th scope="col" className="px-3 py-2 font-medium">Telefone</th>
                    <th scope="col" className="px-3 py-2 font-medium">Pedido</th>
                    <th scope="col" className="px-3 py-2 font-medium">Situação agora</th>
                    <th scope="col" className="px-3 py-2 font-medium">Previsto</th>
                  </tr>
                </thead>
                <tbody>
                  {doGrupo.map((l) => {
                    const atraso = textoAtraso(l.prevista, hoje, l.grupo)
                    return (
                      <tr key={l.chave} className="border-t border-borda align-top">
                        <td className="px-3 py-2">
                          <button type="button" onClick={() => abrir(l.pessoa)} className="text-left focus-visible:outline-2">
                            <span className="font-medium text-texto underline-offset-2 hover:underline">{l.cliente}</span>
                            <span className="block text-xs text-texto-suave">{lugar(l.bairro, l.cidade, l.retirada)}</span>
                          </button>
                        </td>
                        <td className="px-1 py-1">
                          <BotaoCopiar telefone={l.telefone} nome={l.cliente} />
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          nº {l.numero} · {reais(l.valor)}
                          <span className="block text-xs text-texto-suave">{resumoDosItens(l.itens, l.item)}</span>
                        </td>
                        <td className="px-3 py-2">
                          {l.situacao && <SeloDoEstado estado={l.situacao.estado} />}
                          <NotaDaSituacao texto={l.situacao?.nota ?? null} destaque={l.situacao?.destaque} className="mt-1 flex" />
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {l.prevista ? dataCurta(l.prevista, hoje) : 'Sem data'}
                          {atraso && <span className={cn('block text-xs', atraso === 'hoje' ? 'text-texto-suave' : 'font-medium text-atencao-forte')}>{atraso}</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {/* celular: os cartões */}
            <ul className="flex flex-col gap-2 md:hidden">
              {doGrupo.map((l) => {
                const prev = previstoCurto(l.prevista, hoje, l.grupo)
                const emAtraso = /atraso/.test(prev)
                return (
                  <li key={l.chave}>
                    <button
                      type="button"
                      onClick={() => abrir(l.pessoa)}
                      className="flex w-full flex-col gap-1.5 rounded-dm border border-borda bg-superficie p-3 text-left focus-visible:outline-2"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <strong className="text-base text-texto">{l.cliente}</strong>
                        <span className="tabular-nums text-texto">{reais(l.valor)}</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        {l.situacao && <SeloDoEstado estado={l.situacao.estado} />}
                        <span className={cn('text-sm', emAtraso ? 'font-medium text-atencao-forte' : 'text-texto-suave')}>{prev}</span>
                      </span>
                      <NotaDaSituacao texto={l.situacao?.nota ?? null} destaque={l.situacao?.destaque} className="text-sm" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function ListaDeClientes({ linhas, filtro, total, abrir }: {
  linhas: LinhaCliente[]
  filtro: FiltroClientes
  total: number | null
  abrir: (pessoa: string) => void
}) {
  if (!linhas.length) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-texto-suave">
        {filtro === 'todos'
          ? 'Da compra mais recente para a mais antiga.'
          : 'Quem mais comprou aparece primeiro. Quem já voltou a comprar na loja, mesmo com outro vendedor, sai desta lista.'}
      </p>
      <div className="hidden overflow-hidden rounded-dm border border-borda bg-superficie md:block">
        <table className="w-full text-sm">
          <thead className="bg-superficie-sutil text-left text-xs text-texto-suave">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Cliente</th>
              <th scope="col" className="px-3 py-2 font-medium">Telefone</th>
              <th scope="col" className="px-3 py-2 font-medium">Última compra</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Pedidos</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Total comprado</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.chave} className="border-t border-borda align-top">
                <td className="px-3 py-2">
                  <button type="button" onClick={() => abrir(l.pessoa)} className="text-left focus-visible:outline-2">
                    <span className="font-medium text-texto underline-offset-2 hover:underline">{l.cliente}</span>
                    <span className="block text-xs text-texto-suave">{lugar(l.bairro, l.cidade)}</span>
                  </button>
                </td>
                <td className="px-1 py-1">
                  <BotaoCopiar telefone={l.telefone} nome={l.cliente} />
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {dataCheia(l.ultima)}
                  <span className="block text-xs text-texto-suave">{haQuantosDias(l.dias)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{l.pedidos}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{reais(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-2 md:hidden">
        {linhas.map((l) => (
          <li key={l.chave}>
            <button
              type="button"
              onClick={() => abrir(l.pessoa)}
              className="flex w-full flex-col gap-1 rounded-dm border border-borda bg-superficie p-3 text-left focus-visible:outline-2"
            >
              <span className="flex items-baseline justify-between gap-2">
                <strong className="text-base text-texto">{l.cliente}</strong>
                <span className="font-semibold tabular-nums text-texto">{reais(l.total)}</span>
              </span>
              <span className="text-sm text-texto-suave">{lugar(l.bairro, l.cidade)}</span>
              <span className="text-sm text-texto-suave">
                Última compra {dataCheia(l.ultima)} · {haQuantosDias(l.dias)} · {l.pedidos} {l.pedidos === 1 ? 'pedido' : 'pedidos'}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {total !== null && (
        <p className="text-xs text-texto-suave">
          Mostrando {numero(linhas.length)} de {numero(total)}.
        </p>
      )}
    </div>
  )
}
