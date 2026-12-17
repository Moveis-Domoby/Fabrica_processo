import { useQuery } from '@tanstack/react-query'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { buscarSetores } from '@/kanban/api'
import { podeAlguma } from '@/permissoes/motor'

/**
 * A pessoa tem a permissão desta tela? (SESSAO-74 — antes, "quem é a logística"
 * saía dos setores dela.) O guarda de rota já barra o endereço; aqui a tela decide
 * quando pedir os dados e se mostra os gestos. Basta uma das permissões.
 */
export function useAcesso(...permissoes: string[]) {
  const { perfil, carregando } = useSessao()
  const { data: setores = [] } = useQuery({
    queryKey: ['setores'],
    queryFn: () => buscarSetores(),
    enabled: perfil !== null,
  })
  const tenhoAcesso = podeAlguma(perfil, permissoes)
  return { perfil, tenhoAcesso, semAcesso: !carregando && !tenhoAcesso, setores }
}
