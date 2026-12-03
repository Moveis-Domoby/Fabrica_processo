import type { QueryClient } from '@tanstack/react-query'
import { atualizarConversa, removerConversa } from '../cache'
import { chaveConversa, chaveMensagens, mexerNasListas } from '../consultas'
import type { ConversaResumo } from '../tipos'

/**
 * SESSAO-71 (o dono, 03/12): o grupo EXCLUÍDO por quem criou. Na lista de
 * quem estava, ele fica apagado — sem mensagem, sem contagem, sem foto, sem
 * escrever — com "Grupo excluído" na prévia, até a pessoa apagar. O cache é
 * trocado NO LUGAR (o sinal ao vivo leva só conversa, quando e quem).
 */
export function mudancaDeExcluida(excluidaEm: string, porNome: string | null): Partial<ConversaResumo> {
  return {
    excluida_em: excluidaEm,
    excluida_por_nome: porNome,
    pode_escrever: false,
    administra: false,
    pode_ligar: false,
    membros: 0,
    foto_caminho: null,
    nao_lidas: 0,
    mencoes_nao_lidas: 0,
    marcada_nao_lida: false,
    fixada_em: null,
    ultima_id: null,
    ultima_previa: null,
    ultima_tipo: null,
    ultima_previa_dados: null,
    ultima_apagada: false,
    ultima_autor_id: null,
    ultima_autor_nome: null,
  }
}

/** O grupo foi excluído (aqui ou ao vivo): a linha e o resumo trocam; as mensagens saem do cache. */
export function aplicarExclusao(
  clienteQuery: QueryClient,
  eu: string,
  conversaId: number,
  excluidaEm: string,
  porNome: string | null,
) {
  const mudanca = mudancaDeExcluida(excluidaEm, porNome)
  mexerNasListas(clienteQuery, eu, (c) => atualizarConversa(c, conversaId, mudanca))
  clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) => (r ? { ...r, ...mudanca } : r))
  clienteQuery.removeQueries({ queryKey: chaveMensagens(eu, conversaId) })
  clienteQuery.removeQueries({ queryKey: ['chat-dados-conversa', conversaId] })
}

/** Apagou da lista: some de todas as listas desta pessoa. */
export function tirarDaLista(clienteQuery: QueryClient, eu: string, conversaId: number) {
  mexerNasListas(clienteQuery, eu, (c) => removerConversa(c, conversaId))
  clienteQuery.removeQueries({ queryKey: chaveConversa(eu, conversaId) })
  clienteQuery.removeQueries({ queryKey: chaveMensagens(eu, conversaId) })
}

/** "Excluído por Ana em 3 de dezembro" (a data em Brasília). */
export function quandoExcluiu(excluidaEm: string): string {
  return new Date(excluidaEm).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  })
}
