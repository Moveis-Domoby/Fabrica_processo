import type { Pessoa } from '../tipos'

/**
 * SESSAO-70: a pessoa que EU acabei de escolher para mandar como contato fica
 * guardada aqui (só na memória da aba) para a bolha que ainda está saindo
 * mostrar o nome e a foto antes de o servidor devolver o cartão — nenhuma
 * ida ao servidor a mais. Some ao recarregar a página.
 */
const escolhidas = new Map<string, Pessoa>()

export function lembrarPessoa(p: Pessoa): void {
  escolhidas.set(p.id, p)
  if (escolhidas.size > 50) escolhidas.delete(escolhidas.keys().next().value as string)
}

export function pessoaEscolhida(id: string): Pessoa | undefined {
  return escolhidas.get(id)
}
