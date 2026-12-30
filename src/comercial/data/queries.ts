import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

// Helper to convert Date to ISO string or null
const toISO = (d: Date | null) => (d ? d.toISOString() : null);

export function useTopItemsOverallQuery(start: Date | null, end: Date | null) {
  const pStart = toISO(start);
  const pEnd = toISO(end);

  return useQuery({
    queryKey: ['topItemsOverall', pStart, pEnd],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_dashboard_top_items_overall', {
        p_start: pStart,
        p_end: pEnd
      });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        item_name: r.item_name,
        quantidade: Number(r.quantidade)
      }));
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });
}

export function useItemsDataQuery(start: Date | null, end: Date | null) {
  const pStart = toISO(start);
  const pEnd = toISO(end);

  return useQuery({
    queryKey: ['itemsData', pStart, pEnd],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_dashboard_items', {
        p_start: pStart,
        p_end: pEnd
      });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        month_str: r.month_str,
        item_name: r.item_name,
        quantidade: Number(r.quantidade)
      }));
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });
}

export function useTransitionsSummaryQuery(start: Date | null, end: Date | null) {
  const pStart = toISO(start);
  const pEnd = toISO(end);

  return useQuery({
    queryKey: ['transitionsSummary', pStart, pEnd],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_dashboard_transitions_summary', {
        p_start: pStart,
        p_end: pEnd
      });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        purchase_number: Number(r.purchase_number),
        avg_days: Number(r.avg_days),
        client_count: Number(r.client_count)
      }));
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });
}

export function useTransitionsClientsQuery(purchaseNumber: number, start: Date | null, end: Date | null, enabled: boolean, limit: number, offset: number) {
  const pStart = toISO(start);
  const pEnd = toISO(end);

  return useQuery({
    queryKey: ['transitionsClients', purchaseNumber, pStart, pEnd, limit, offset],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_dashboard_transition_clients', {
        p_purchase_number: purchaseNumber,
        p_start: pStart,
        p_end: pEnd,
        p_limit: limit,
        p_offset: offset
      });
      if (error) throw error;
      return data || [];
    },
    enabled,
    staleTime: 30_000,
    gcTime: 60_000,
  });
}

// SESSAO-99: o quadro "Menos comprados" só com o catálogo — a porta nova, 30 por
// vez. A primeira página pode vir maior (até 100): esconder um item pela lixeira
// pede de novo só a primeira página, do tamanho que já estava na tela (uma
// leitura por gesto, sem perder o "Mostrar mais").
export type GrupoMenosComprados = 'catalogo' | 'fora' | 'sem_venda';

export interface LinhaMenosComprados {
  chave: string;
  nome: string;
  vezes: number;
  ultima_venda: string | null;
}

export interface PaginaMenosComprados {
  grupo: GrupoMenosComprados;
  total: number;
  soma_vezes: number;
  sem_codigo: number;
  desloc: number;
  limite: number;
  linhas: LinhaMenosComprados[];
}

export function useMenosCompradosQuery(
  start: Date | null,
  end: Date | null,
  grupo: GrupoMenosComprados | null,
  ocultos: string[],
  primeiraPagina: number,
) {
  const pStart = toISO(start);
  const pEnd = toISO(end);
  return useInfiniteQuery({
    queryKey: ['menosComprados', pStart, pEnd, grupo, ocultos, primeiraPagina],
    enabled: grupo !== null,
    initialPageParam: { desloc: 0, limite: primeiraPagina },
    queryFn: async ({ pageParam }): Promise<PaginaMenosComprados> => {
      const { data, error } = await supabase.rpc('plt_fn_comercial_menos_comprados', {
        p_start: pStart,
        p_end: pEnd,
        p_grupo: grupo,
        p_ocultos: ocultos,
        p_desloc: pageParam.desloc,
        p_limite: pageParam.limite,
      });
      if (error) throw error;
      const r = data as PaginaMenosComprados;
      return {
        ...r,
        total: Number(r.total),
        soma_vezes: Number(r.soma_vezes),
        sem_codigo: Number(r.sem_codigo),
        linhas: (r.linhas ?? []).map((l) => ({ ...l, vezes: Number(l.vezes) })),
      };
    },
    getNextPageParam: (ultima, todas) => {
      const carregadas = todas.reduce((s, p) => s + p.linhas.length, 0);
      return carregadas < ultima.total ? { desloc: carregadas, limite: 30 } : undefined;
    },
    // a lista anterior fica na tela só enquanto a lixeira refaz a MESMA lista
    // (trocar o período ou a opção mostra o "carregando", nunca a lista de outra)
    placeholderData: (anterior, consultaAnterior) => {
      const k = consultaAnterior?.queryKey;
      return k && k[1] === pStart && k[2] === pEnd && k[3] === grupo ? keepPreviousData(anterior) : undefined;
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });
}
