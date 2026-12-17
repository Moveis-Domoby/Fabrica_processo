// SESSAO-78: o último pedido de cada membro da lista (a prévia e o aviso) e a
// correção do nome do membro. A regra da busca mora no banco
// (`plt_fn_disparo_pedidos`): o envio do servidor lê pela mesma porta. O formato
// e as faltas moram em `interleads-puro.ts`, que o servidor também usa.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';
import {
  faltasDoPedido,
  faltasParaEnviar,
  lerModelo,
  motivoDoNome,
  usaPedido,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import type { ModeloDaLista, PedidoDoMembro } from '../../../../supabase/functions/_shared/interleads-puro.ts';

/** membro → o último pedido (null = nenhum pedido para o telefone). */
export type PedidosDaLista = Record<string, PedidoDoMembro | null>;

export async function buscarPedidosDaLista(listaId: string): Promise<PedidosDaLista> {
  const { data, error } = await supabase.rpc('plt_fn_disparo_pedidos', { p_lista_id: listaId });
  if (error) throw new Error('Não deu para ler os pedidos dos clientes desta lista. Tente de novo.');
  const mapa: PedidosDaLista = {};
  for (const l of (data ?? []) as (PedidoDoMembro & { membro_id: string })[]) {
    mapa[l.membro_id] = l.numero === null || l.numero === undefined ? null : l;
  }
  return mapa;
}

/**
 * Uma requisição, só quando a tela precisa (o modelo usa o pedido). A janela e o
 * cartão dividem a mesma leitura; ela só se repete se a lista ganhar ou perder
 * membros (nada de relógio).
 */
export function usePedidosDaLista(listaId: string, ativo: boolean, totalMembros: number) {
  return useQuery({
    queryKey: ['disparo-pedidos', listaId, totalMembros],
    queryFn: () => buscarPedidosDaLista(listaId),
    enabled: ativo,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Grava o nome no MEMBRO da lista (o cadastro do cliente não muda) + o histórico. */
export async function corrigirNomeDoMembro(membroId: string, nome: string): Promise<string> {
  const { data, error } = await supabase.rpc('plt_fn_disparo_corrigir_nome', { p_membro_id: membroId, p_nome: nome });
  if (error) throw new Error(error.message || 'Não deu para corrigir o nome. Tente de novo.');
  return data as string;
}

// ----------------------------------------------------------------------------
// O aviso do topo da lista (puro: roda sobre os membros já carregados)
// ----------------------------------------------------------------------------
export interface MembroDoAviso {
  id: string;
  nome_cliente: string | null;
  status: string;
  /** SESSAO-80: a prévia lê o nome na Interleads pelo telefone. */
  telefone?: string | null;
}

export interface ProblemasDaLista {
  /** Sem nome ou com nome que não parece de pessoa. */
  semNome: string[];
  /** Sem os dados do pedido que o modelo usa (só com os pedidos já lidos). */
  semDados: string[];
  /** Os que a mensagem NÃO alcança com o modelo de hoje (a conta do envio). */
  naoRecebem: string[];
  /** membro → o que há de errado, em língua de gente. */
  motivos: Record<string, string[]>;
}

/**
 * Só quem ainda vai receber (aguardando envio) entra na conta: quem já recebeu
 * não muda mais. `pedidos` undefined = ainda não lidos (a linha do pedido não conta).
 */
export function problemasDaLista(
  membros: MembroDoAviso[],
  modeloBruto: unknown,
  pedidos: PedidosDaLista | undefined,
): ProblemasDaLista {
  const modelo: ModeloDaLista | null = lerModelo(modeloBruto);
  const r: ProblemasDaLista = { semNome: [], semDados: [], naoRecebem: [], motivos: {} };
  for (const m of membros) {
    if (m.status !== 'aguardando_envio') continue;
    const motivos: string[] = [];
    const nome = motivoDoNome(m.nome_cliente);
    if (nome) {
      r.semNome.push(m.id);
      motivos.push(nome);
    }
    if (modelo && pedidos) {
      const doPedido = faltasDoPedido(modelo, pedidos[m.id] ?? null);
      if (doPedido.length) {
        r.semDados.push(m.id);
        motivos.push(...doPedido);
      }
    }
    // sem os pedidos lidos, a conta de quem não recebe espera (não chuta)
    if (modelo && (pedidos || !usaPedido(modelo))) {
      if (faltasParaEnviar(modelo, m.nome_cliente, pedidos?.[m.id] ?? null).length) r.naoRecebem.push(m.id);
    }
    if (motivos.length) r.motivos[m.id] = motivos;
  }
  return r;
}

/** O membro da prévia: o primeiro que tem todos os dados (senão, o primeiro). */
export function membroDaPrevia<T extends MembroDoAviso>(
  membros: T[],
  modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'> | null,
  pedidos: PedidosDaLista | undefined,
): T | null {
  if (!modelo) return membros[0] ?? null;
  const completo = membros.find((m) => !faltasParaEnviar(modelo, m.nome_cliente, pedidos?.[m.id] ?? null).length);
  return completo ?? membros[0] ?? null;
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios.replace('#', String(n)));

/** As duas linhas do aviso ([] = sem aviso). */
export function linhasDoAviso(p: Pick<ProblemasDaLista, 'semNome' | 'semDados'>): string[] {
  const linhas: string[] = [];
  if (p.semNome.length) {
    linhas.push(
      plural(
        p.semNome.length,
        '1 cliente desta lista está sem nome ou com um nome que não parece de pessoa',
        '# clientes desta lista estão sem nome ou com um nome que não parece de pessoa',
      ),
    );
  }
  if (p.semDados.length) {
    linhas.push(
      plural(p.semDados.length, '1 cliente sem os dados do pedido que o modelo usa', '# clientes sem os dados do pedido que o modelo usa'),
    );
  }
  return linhas;
}

/** A linha do "Iniciar disparo" (null = todos recebem). */
export function linhaNaoRecebem(n: number): string | null {
  if (!n) return null;
  return plural(
    n,
    '1 cliente não vai receber: está sem nome ou sem os dados do pedido',
    '# clientes não vão receber: estão sem nome ou sem os dados do pedido',
  );
}
