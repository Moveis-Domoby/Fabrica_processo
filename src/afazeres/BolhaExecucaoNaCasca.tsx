import { Suspense } from 'react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useMeuTrabalhoAoVivo } from '@/lib/aoVivo'
import { useJaPrecisou } from '@/lib/pedacoDaCasca'
import { bolhaExecucao } from '@/componentes/pedacosDaCasca'
import { useMeuTrabalho } from './meuTrabalho'
import type { MeuTrabalho } from './meuTrabalho'
import { tarefaRodando } from './rodando'

const emExecucao = (trabalho: MeuTrabalho) =>
  trabalho.tarefas.filter(tarefaRodando).length + trabalho.execucoes.length

/**
 * SESSAO-90 · a casca sabe SE algo conta tempo pela MESMA leitura de sempre (o
 * trabalho da pessoa, ao vivo pelo canal dela — nenhum pedido a mais); a
 * bolinha, o painel dela e a janela da tarefa são pedaço próprio, que só vem
 * quando há o que mostrar (e o navegador já pediu quando ficou parado).
 */
export function BolhaExecucaoNaCasca() {
  const { perfil } = useSessao()
  useMeuTrabalhoAoVivo(perfil?.id)
  const { data: total = 0 } = useMeuTrabalho(emExecucao)
  const montar = useJaPrecisou(perfil !== null && total > 0)
  if (!montar) return null
  return (
    <Suspense fallback={null}>
      <bolhaExecucao.Componente />
    </Suspense>
  )
}
