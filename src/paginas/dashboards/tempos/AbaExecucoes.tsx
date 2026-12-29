import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Botao, Tabela } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { buscarSetores } from '@/kanban/api'
import { abrirPessoas, dashExecucoes } from '@/dashboards/api'
import type { ExecucaoDetalhada } from '@/dashboards/api'
import { duracaoLegivel } from '@/dashboards/intervalo'
import { usePainelDash } from '@/dashboards/painel'
import { Visualizacoes } from '@/dashboards/componentes/Visualizacoes'
import { FiltroPill, FiltroSetor } from '@/dashboards/componentes/Filtros'
import { OPCOES_PERIODO } from '@/dashboards/opcoes'
import { pode } from '@/permissoes/motor'

const NENHUMA_EXECUCAO: ExecucaoDetalhada[] = []
const POR_PAGINA = 20

function quando(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'
}

/**
 * ↪️ SESSAO-98 (o dono, 28/12): a lista "Execuções detalhadas" da antiga tela
 * Pessoas virou a aba EXECUÇÕES de Tempos de produção — com os filtros (período,
 * setor e as visualizações salvas) e a paginação de antes. O quadro "Peças
 * atendidas por pessoa" saiu; as metas já estão no Meu painel. A aba só aparece
 * para quem tem a permissão do painel de pessoas (TemposProducao pergunta).
 *
 * A aba abre com UMA leitura — a mesma porta de abertura da tela Pessoas (o banco
 * resolve o período com a precedência de sempre: endereço > visualização salva >
 * padrão), agora sem pedir as metas. As páginas seguintes, no clique, com o MESMO
 * período (D-32: o pedido nº 1 do dono, a lista de quem fez o quê e por quanto tempo).
 */
export function AbaExecucoes() {
  const { perfil } = useSessao()
  const clienteQuery = useQueryClient()
  const { config, pedido, visualizacoes, selecionada, mudar, aplicarVisualizacao } =
    usePainelDash('pessoas', { comPorta: true })
  const todosOsSetores = pode(perfil, 'producao.setor.qualquer')

  const { data: setores = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  const abertura = useQuery({
    queryKey: ['dash', 'pessoas', perfil?.id, pedido],
    queryFn: () => abrirPessoas(clienteQuery, perfil!.id, pedido),
    enabled: perfil !== null,
  })
  const periodo = abertura.data?.periodo

  const [pagina, setPagina] = useState(0)
  // a 1ª página veio na abertura; as seguintes, no clique, com o MESMO período
  const { data: outraPagina } = useQuery({
    queryKey: ['dash', 'execucoes', periodo, abertura.data?.setorId, pagina],
    queryFn: () =>
      dashExecucoes({
        periodo: periodo!,
        setorId: abertura.data?.setorId ?? null,
        limite: POR_PAGINA,
        deslocamento: pagina * POR_PAGINA,
      }),
    enabled: perfil !== null && periodo !== undefined && pagina > 0,
  })
  const execucoes = (pagina === 0 ? abertura.data?.execucoes : outraPagina) ?? NENHUMA_EXECUCAO

  if (!perfil) return null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-3 sm:p-4">
        <Visualizacoes
          usuarioId={perfil.id}
          config={config}
          visualizacoes={visualizacoes}
          selecionadaId={selecionada ? String(selecionada.id) : ''}
          aoAplicar={aplicarVisualizacao}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <FiltroPill
            rotulo="Período"
            opcoes={OPCOES_PERIODO}
            valor={String(config.periodoDias) as (typeof OPCOES_PERIODO)[number]['valor']}
            aoMudar={(v) => {
              mudar({ periodoDias: Number(v) })
              setPagina(0)
            }}
          />
          <FiltroSetor
            opcoes={setores.map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
            valor={config.setorId === null ? 'todos' : String(config.setorId)}
            aoMudar={(v) => {
              mudar({ setorId: v === 'todos' ? null : Number(v) })
              setPagina(0)
            }}
          />
        </div>
        <p className="text-sm text-texto-suave">
          Cada execução do período: a peça, o setor, quem fez e o tempo útil (com as pausas
          descontadas).{!todosOsSetores && ' Você vê os setores em que é gestor.'}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base">Execuções detalhadas</h2>
        <Tabela
          legenda="Cada execução do período, com quem, onde e por quanto tempo"
          porPagina={POR_PAGINA}
          colunas={[
            {
              chave: 'peca',
              cabecalho: 'Peça',
              celula: (e) => (
                <span className="flex flex-col">
                  <span className="line-clamp-1">{e.item_descricao ?? '—'}</span>
                  <span className="text-xs text-texto-fraco tabular-nums">
                    Pedido {e.pedido_numero ?? '—'}
                    {e.indice_unidade !== null && ` · ${e.indice_unidade}/${e.total_unidades}`}
                  </span>
                </span>
              ),
            },
            { chave: 'setor', cabecalho: 'Setor', celula: (e) => e.setor_nome ?? '—' },
            { chave: 'quem', cabecalho: 'Quem', celula: (e) => e.executor_nome ?? '—' },
            {
              chave: 'inicio',
              cabecalho: 'Início',
              celula: (e) => <span className="tabular-nums">{quando(e.iniciou_em)}</span>,
              ocultarNoCelular: true,
            },
            {
              chave: 'fim',
              cabecalho: 'Fim',
              celula: (e) =>
                e.em_andamento ? (
                  <span className="font-medium text-perfeito-texto">em andamento</span>
                ) : (
                  <span className="tabular-nums">{quando(e.finalizou_em)}</span>
                ),
              ocultarNoCelular: true,
            },
            {
              chave: 'util',
              cabecalho: 'Tempo útil',
              alinhamento: 'direita',
              celula: (e) => (
                <span
                  className="font-semibold tabular-nums"
                  title={`bruto: ${duracaoLegivel(e.duracao_bruta)}`}
                >
                  {duracaoLegivel(e.duracao_util)}
                </span>
              ),
            },
          ]}
          dados={execucoes}
          chaveDe={(e) => e.evento_inicio_id}
          tituloCelular={(e) => `${e.item_descricao ?? 'Peça'} · ${e.executor_nome ?? ''}`}
          vazio={abertura.isPending ? 'Carregando…' : 'Nenhuma execução neste período.'}
        />
        {/* Paginação do SERVIDOR (a função pagina em 20). */}
        <div className="flex items-center justify-end gap-2">
          <Botao
            variante="secundaria"
            tamanho="sm"
            disabled={pagina === 0}
            onClick={() => setPagina((p) => Math.max(0, p - 1))}
          >
            Mais recentes
          </Botao>
          <span className="text-sm text-texto-suave tabular-nums">
            {pagina * POR_PAGINA + 1}–{pagina * POR_PAGINA + execucoes.length}
            {execucoes[0] ? ` de ${execucoes[0].contagem_total}` : ''}
          </span>
          <Botao
            variante="secundaria"
            tamanho="sm"
            disabled={
              execucoes.length < POR_PAGINA ||
              (execucoes[0] !== undefined &&
                (pagina + 1) * POR_PAGINA >= Number(execucoes[0].contagem_total))
            }
            onClick={() => setPagina((p) => p + 1)}
          >
            Mais antigas
          </Botao>
        </div>
      </section>
    </div>
  )
}
