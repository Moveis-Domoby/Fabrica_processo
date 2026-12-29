import { useEffect, useMemo, useState } from 'react';

import { RotateCcw, Trash2, TrendingDown } from 'lucide-react';
import { Dica, Selecao } from '@/componentes/ui';
import { useMenosCompradosQuery, type GrupoMenosComprados } from '../../data/queries';

/**
 * SESSAO-99 (pedido do dono, 28/12): o quadro "Menos comprados" abre só com os
 * móveis do catálogo. "Mostrar" troca para os personalizados e avulsos (o que a
 * regra deixou de fora) ou para "Todos" — exatamente a lista de antes, com a
 * leitura de antes (o fundo da lista do quadro "Mais comprados"). Dentro de
 * "Só catálogo", "Não vendeu nada" lista os móveis ativos sem venda no período.
 * A regra do catálogo mora no banco; aqui só se escolhe e se mostra.
 */
type Mostrar = 'catalogo' | 'fora' | 'todos';
type Vendas = 'vendeu' | 'sem_venda';

interface Props {
  mounted: boolean;
  start: Date | null;
  end: Date | null;
  rotuloPeriodo: string;
  /** a lista do quadro "Mais comprados" (a leitura de sempre), do mais para o menos vendido */
  todosOsItens: [string, number][];
}

interface Linha {
  chave: string;
  nome: string;
  vezes: number;
  ultima: string | null | undefined; // undefined = a lista de antes (sem a data)
}

const POR_PAGINA = 30;

const OPCOES_MOSTRAR = [
  { valor: 'catalogo', rotulo: 'Só catálogo' },
  { valor: 'fora', rotulo: 'Personalizados e avulsos' },
  { valor: 'todos', rotulo: 'Todos' },
];
const OPCOES_VENDAS = [
  { valor: 'vendeu', rotulo: 'Vendeu no período' },
  { valor: 'sem_venda', rotulo: 'Não vendeu nada' },
];

const VAZIO: Record<string, string> = {
  catalogo: 'Nenhum móvel do catálogo vendido neste período.',
  fora: 'Nenhum personalizado ou avulso neste período.',
  sem_venda: 'Todos os móveis do catálogo venderam neste período.',
  todos: 'Sem itens registrados.',
};

function dataCurta(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function MenosCompradosQuadro({ mounted, start, end, rotuloPeriodo, todosOsItens }: Props) {
  const [mostrar, setMostrar] = useState<Mostrar>('catalogo');
  const [vendas, setVendas] = useState<Vendas>('vendeu');
  // o que a lixeira escondeu nesta visita, por lista (cada lista tem a própria chave)
  const [escondidos, setEscondidos] = useState<Record<string, string[]>>({});
  const [primeiraPagina, setPrimeiraPagina] = useState(POR_PAGINA);
  const [todosAte, setTodosAte] = useState(POR_PAGINA);

  const grupo: GrupoMenosComprados | null =
    mostrar === 'todos' ? null : mostrar === 'fora' ? 'fora' : vendas === 'sem_venda' ? 'sem_venda' : 'catalogo';
  const lista = grupo ?? 'todos';
  const ocultos = useMemo(() => escondidos[lista] ?? [], [escondidos, lista]);

  // trocar o período ou a lista volta para a primeira página
  const chavePeriodo = `${start?.getTime() ?? ''}-${end?.getTime() ?? ''}`;
  useEffect(() => {
    setPrimeiraPagina(POR_PAGINA);
    setTodosAte(POR_PAGINA);
  }, [chavePeriodo, lista]);

  const q = useMenosCompradosQuery(start, end, grupo, ocultos, primeiraPagina);
  const paginas = q.data?.pages;
  const primeira = paginas?.[0];

  const { linhas, total } = useMemo((): { linhas: Linha[]; total: number } => {
    if (grupo === null) {
      // "Todos": a lista de antes (o fundo da lista do "Mais comprados", invertido)
      const esc = new Set(ocultos);
      const todos = todosOsItens.filter(([nome]) => !esc.has(nome)).reverse();
      return {
        linhas: todos.slice(0, todosAte).map(([nome, vezes]) => ({ chave: nome, nome, vezes, ultima: undefined })),
        total: todos.length,
      };
    }
    return {
      linhas: (paginas ?? []).flatMap((p) => p.linhas).map((l) => ({ chave: l.chave, nome: l.nome, vezes: l.vezes, ultima: l.ultima_venda })),
      total: primeira?.total ?? 0,
    };
  }, [grupo, ocultos, todosOsItens, todosAte, paginas, primeira]);

  const maximo = Math.max(1, ...linhas.map((l) => l.vezes));
  const carregando = grupo !== null && q.isPending;
  const erro = grupo !== null && q.isError && !q.data;

  function esconder(chave: string) {
    // a primeira página volta do tamanho que já estava na tela (o próximo item sobe)
    setPrimeiraPagina(Math.min(100, Math.max(POR_PAGINA, linhas.length)));
    setEscondidos((e) => ({ ...e, [lista]: [...(e[lista] ?? []), chave] }));
  }
  function restaurar() {
    setPrimeiraPagina(Math.min(100, Math.max(POR_PAGINA, linhas.length)));
    setEscondidos((e) => ({ ...e, [lista]: [] }));
  }
  function mostrarMais() {
    if (grupo === null) setTodosAte((n) => n + POR_PAGINA);
    else void q.fetchNextPage();
  }
  const temMais = grupo === null ? linhas.length < total : q.hasNextPage;

  return (
    <div
      className="bg-card border border-border rounded-xl p-5"
      style={{
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(20px)',
        transition: 'opacity 0.6s ease 640ms, transform 0.6s ease 640ms',
      }}
    >
      <div className="relative flex items-start justify-between mb-3 flex-wrap gap-3">
        <div>
          <h2 className="font-bold text-base flex items-center gap-2">
            <TrendingDown size={18} className="text-orange-400" />
            Top 30 Menos Comprados
            <Dica rotulo="O que entra nesta lista" compacta>
              Catálogo é o móvel ativo no cadastro. Personalizado, sob medida, serviço e móvel fora de linha ficam em
              Personalizados e avulsos.
            </Dica>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{rotuloPeriodo}</p>
        </div>
        {ocultos.length > 0 && (
          <button
            type="button"
            onClick={restaurar}
            className="flex items-center gap-1.5 px-3 min-h-11 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-lg text-xs font-semibold transition-all"
            title="Restaurar todos os itens removidos"
          >
            <RotateCcw size={12} aria-hidden />
            Restaurar ({ocultos.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <Selecao rotulo="Mostrar" opcoes={OPCOES_MOSTRAR} valor={mostrar} aoMudar={(v) => setMostrar(v as Mostrar)} classeRotulo="text-xs" />
        {mostrar === 'catalogo' && (
          <Selecao rotulo="Vendas" opcoes={OPCOES_VENDAS} valor={vendas} aoMudar={(v) => setVendas(v as Vendas)} classeRotulo="text-xs" />
        )}
      </div>

      <div className="space-y-2 max-h-[clamp(18rem,42vh,32rem)] overflow-y-auto pr-1 scrollbar-thin" aria-busy={carregando || q.isFetching}>
        {carregando ? (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando a lista…</p>
        ) : erro ? (
          <div className="text-center py-8 space-y-2">
            <p className="text-sm text-muted-foreground">Não deu para carregar a lista. Confira a internet e tente de novo.</p>
            <button type="button" onClick={() => void q.refetch()} className="px-3 min-h-11 rounded-lg border border-border text-xs font-semibold hover:bg-muted">
              Tentar de novo
            </button>
          </div>
        ) : linhas.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">{VAZIO[lista]}</p>
        ) : (
          linhas.map((l, idx) => (
            <div key={l.chave} className="flex items-center gap-3 group">
              <span className="text-xs font-bold text-muted-foreground w-6 text-right shrink-0 tabular-nums">{idx + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium truncate" title={l.nome}>{l.nome}</span>
                    {l.ultima !== undefined && (
                      <span className="block text-[11px] text-muted-foreground">
                        {l.ultima ? `última venda em ${dataCurta(l.ultima)}` : 'nunca vendeu'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs text-muted-foreground tabular-nums">{l.vezes}×</span>
                    <button
                      type="button"
                      onClick={() => esconder(l.chave)}
                      className="toque-seguro p-1 rounded text-muted-foreground hover:bg-destructive/20 hover:text-destructive transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100"
                      title="Remover da lista"
                      aria-label={`Remover ${l.nome} da lista`}
                    >
                      <Trash2 size={12} aria-hidden />
                    </button>
                  </div>
                </div>
                {grupo !== 'sem_venda' && (
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-orange-400 rounded-full transition-all duration-700"
                      style={{ width: mounted ? `${Math.max(6, (l.vezes / maximo) * 100)}%` : '0%', transitionDelay: `${Math.min(idx, 30) * 20}ms` }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {!carregando && !erro && linhas.length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground tabular-nums">{linhas.length} de {total}</span>
          {temMais && (
            <button
              type="button"
              onClick={mostrarMais}
              disabled={q.isFetchingNextPage}
              className="px-3 min-h-11 rounded-lg border border-border text-xs font-semibold hover:bg-muted disabled:opacity-60"
            >
              {q.isFetchingNextPage ? 'Carregando…' : `Mostrar mais ${POR_PAGINA}`}
            </button>
          )}
        </div>
      )}
      {grupo === 'sem_venda' && !carregando && !erro && (primeira?.sem_codigo ?? 0) > 0 && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          {primeira?.sem_codigo === 1 ? '1 móvel sem código no Tiny não entra nesta lista.' : `${primeira?.sem_codigo} móveis sem código no Tiny não entram nesta lista.`}
        </p>
      )}
    </div>
  );
}
