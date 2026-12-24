import type { Tarefa } from './api'

/** O timer da tarefa está contando agora? */
export function tarefaRodando(t: Pick<Tarefa, 'iniciada_em' | 'situacao'>): boolean {
  return t.iniciada_em !== null && t.situacao !== 'concluida'
}
