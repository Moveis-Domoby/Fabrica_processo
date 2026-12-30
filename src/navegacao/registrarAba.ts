import { useEffect } from 'react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { registrarAtividade } from '@/logs/registro'

/**
 * SESSAO-98 (o dono, 28/12): as telas que viraram aba (Presença, Execuções, Meu
 * desempenho) continuam aparecendo na Auditoria — abrir a aba grava a navegação com
 * a aba no endereço (`/dashboards/tempos-de-producao?aba=presenca`), e a Auditoria
 * dá o nome dela. A casca grava só o caminho (sem a aba); por isso a aba grava aqui.
 * Fogo-e-esquece, como toda navegação (Lei: toda atividade gera registro).
 */
export function useRegistrarAba(rota: string, aba: string | null) {
  const { perfil } = useSessao()
  const perfilId = perfil?.id ?? null
  useEffect(() => {
    if (!perfilId || !aba) return
    registrarAtividade('navegacao', `${rota}?aba=${aba}`)
  }, [perfilId, rota, aba])
}
