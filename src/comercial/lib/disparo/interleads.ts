import { useQuery } from '@tanstack/react-query';
// SESSAO-77: a Interleads vista da tela. O navegador nunca fala com ela direto
// (a chave mora no servidor): tudo passa pela função `interleads`.
import { supabase } from '../supabase';
import {
  lerAtendimento,
  nomeLegivel,
  resolverNomeInterleads,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import type {
  AtendimentoDaLista,
  ModeloDaLista,
  ModeloDoCatalogo,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';

export interface CatalogoInterleads {
  modelos: ModeloDoCatalogo[];
  atendentes: { id: number; nome: string }[];
  times: { id: number; nome: string }[];
  etiquetas: { titulo: string; cor: string }[];
  vendedores: { valor: string; atendente_id?: number }[];
}

export interface EstadoInterleads {
  chave: boolean;
  chave_ok: boolean;
  chave_problema: string | null;
  respostas_ligadas: boolean;
  ligado_em: string | null;
}

/** O erro de uma função do servidor traz a explicação no corpo da resposta. */
export async function mensagemDaFuncao(erro: unknown): Promise<string> {
  const resposta = (erro as { context?: unknown } | null)?.context;
  if (resposta instanceof Response) {
    try {
      const corpo = await resposta.clone().json();
      if (typeof corpo?.mensagem === 'string') return corpo.mensagem;
    } catch {
      // corpo que não é nosso: cai na mensagem geral
    }
  }
  return 'Não deu certo agora. Confira a internet e tente de novo.';
}

async function chamar<T>(acao: string, extra: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke('interleads', { body: { acao, ...extra } });
  if (error) throw new Error(await mensagemDaFuncao(error));
  return data as T;
}

export const buscarCatalogo = () => chamar<CatalogoInterleads>('catalogo');
export const buscarEstado = () => chamar<EstadoInterleads>('estado');
export const ligarRespostas = () => chamar<EstadoInterleads>('ligar_respostas');
export const desligarRespostas = () => chamar<EstadoInterleads>('desligar_respostas');

/** SESSAO-80: o nome do contato na Interleads (só para a prévia: o envio lê de novo na hora). */
export const buscarNomeNaInterleads = (telefone: string) =>
  chamar<{ existe: boolean; nome: string | null }>('nome_contato', { telefone });

/**
 * SESSAO-80: o nome na Interleads do cliente da prévia — UMA chamada, só quando
 * o modelo usa esse nome; sem contato ou com nome estranho lá, vale o do sistema
 * (a mesma regra do envio). Enquanto não chega, a prévia mostra o do sistema.
 */
export function useNomeNaInterleads(telefone: string | null | undefined, nomeSistema: string | null, ligado: boolean) {
  const q = useQuery({
    queryKey: ['interleads-nome', telefone ?? ''],
    queryFn: () => buscarNomeNaInterleads(telefone!),
    enabled: ligado && !!telefone,
    staleTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  if (!ligado || !q.data) return { nome: null as string | null, buscando: ligado && !!telefone && q.isFetching };
  return { nome: resolverNomeInterleads(q.data.existe ? (q.data.nome ?? '') : null, nomeSistema).nome, buscando: false };
}

export const linkDaConversa = (id: number) => `https://appchat01.interleads.chat/app/accounts/48/conversations/${id}`;

export const rotuloCategoria = (categoria: string) =>
  ({ MARKETING: 'Marketing', UTILITY: 'Utilidade', AUTHENTICATION: 'Autenticação' })[categoria.toUpperCase()] ?? categoria;

/** A categoria da Meta → a da nossa tarifa (só há tarifa de marketing e utilidade). */
export const categoriaDaTarifa = (categoria: string): 'marketing' | 'utilidade' | null =>
  ({ MARKETING: 'marketing', UTILITY: 'utilidade' } as const)[categoria.toUpperCase() as 'MARKETING' | 'UTILITY'] ?? null;

/** Quem atende, em uma linha ("vendedor do cliente (reserva: time vendas)"). */
export function resumoDeQuemAtende(atendimento: unknown): string {
  const r = lerAtendimento(atendimento).resposta;
  if (r.quem === 'pessoa') return r.pessoa_nome ?? 'uma pessoa';
  if (r.quem === 'time') return `time ${r.time_nome ?? 'escolhido'}`;
  if (r.quem === 'vendedor') {
    return `vendedor do cliente (sem vendedor: ${r.reserva_time_id ? `time ${r.reserva_time_nome ?? 'de reserva'}` : 'ninguém'})`;
  }
  return 'ninguém, fica na caixa da Interleads';
}

/** Grava a escolha. Só fora do disparo: a fila lê o modelo a cada envio. */
export async function salvarModeloEAtendimento(
  listaId: string,
  modelo: ModeloDaLista,
  atendimento: AtendimentoDaLista,
): Promise<void> {
  const { data, error } = await supabase
    .from('listas_disparo')
    .update({ modelo, atendimento, categoria_mensagem: categoriaDaTarifa(modelo.categoria) })
    .eq('id', listaId)
    .not('status', 'in', '(disparando,encerrada)')
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('A lista está disparando ou já foi encerrada. Pare o disparo antes de mudar a mensagem.');

  const etiquetas = (nome: string, lista: string[]) => (lista.length ? `; ${nome}: ${lista.join(', ')}` : '');
  const { error: eventoError } = await supabase.from('listas_disparo_eventos').insert({
    lista_id: listaId,
    tipo_evento: 'mensagem_definida',
    descricao:
      `Modelo '${nomeLegivel(modelo.nome)}' escolhido; quem atende: ${resumoDeQuemAtende(atendimento)}` +
      etiquetas('etiquetas', atendimento.etiquetas_envio) +
      etiquetas('etiquetas na resposta', atendimento.resposta.etiquetas),
  });
  if (eventoError) throw eventoError;
}

/** A tarifa que vale hoje para a categoria (a linha mais recente); null = sem tarifa. */
export async function buscarTarifaVigente(categoria: 'marketing' | 'utilidade'): Promise<number | null> {
  const { data, error } = await supabase
    .from('tarifas_mensagem_whatsapp')
    .select('valor_unitario')
    .eq('categoria', categoria)
    .order('vigente_desde', { ascending: false })
    .limit(1);
  if (error) throw error;
  return data?.[0] ? Number(data[0].valor_unitario) : null;
}
