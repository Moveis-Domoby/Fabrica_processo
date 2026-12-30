import { useQuery } from '@tanstack/react-query'
import { buscarSetores } from '@/kanban/setores'
import { nomeDoLugar } from '@/logistica/lugar'
import { BolinhaDoSetor } from './BolinhaDoSetor'

/**
 * SESSAO-100: a legenda das bolinhas no "?" de Programação e de Entregas — os
 * setores com a cor de cada um. Sem requisição nova na abertura: usa os setores
 * que o menu já trouxe (a mesma chave); só busca se o "?" abrir sem eles.
 */
export function LegendaDosSetores() {
  const { data: setores = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  if (setores.length === 0) return null
  return (
    <span className="mt-2 block">
      <span className="block font-medium text-texto">As bolinhas do pedido</span>
      <span className="block text-texto-suave">
        Uma bolinha para cada setor em que o pedido ainda tem peça a entregar. Passe o mouse ou
        toque nela para ver o setor e a etapa.
      </span>
      <span className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
        {setores.map((s) => (
          <span key={s.id} className="inline-flex items-start gap-1.5">
            <BolinhaDoSetor cor={s.cor} className="mt-0.5" />
            <span className="min-w-0 break-words">{nomeDoLugar(s.nome)}</span>
          </span>
        ))}
      </span>
      <span className="mt-1 block text-texto-suave">
        O quadradinho colorido é o caminhão; a bolinha é o setor.
      </span>
    </span>
  )
}
