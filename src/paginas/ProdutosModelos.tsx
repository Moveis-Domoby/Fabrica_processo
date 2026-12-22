import { useSearchParams } from 'react-router'
import { Boxes, Shapes } from 'lucide-react'
import { Abas } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { AbaModelos } from '@/produtos/componentes/AbaModelos'
import { AbaProdutosTiny } from '@/produtos/componentes/AbaProdutosTiny'

type AbaProdutos = 'modelos' | 'tiny'

/**
 * Fábrica › Produtos › Modelos (SESSAO-88 — etapa 0 de 6): os modelos que o
 * FACTORY manda (o pacote do móvel), a aprovação de cada versão e a ligação com
 * os produtos do Tiny da fábrica. Uma leitura na abertura e uma por aba ou
 * clique (Lei §2–§3). O 3D vem na etapa seguinte.
 */
export function ProdutosModelos() {
  const [parametros, setParametros] = useSearchParams()
  const aba: AbaProdutos = parametros.get('aba') === 'tiny' ? 'tiny' : 'modelos'
  const trocar = (nova: AbaProdutos) => setParametros(nova === 'modelos' ? {} : { aba: nova }, { replace: true })

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Modelos"
        icone={<Shapes />}
        rotuloAjuda="Como funcionam os modelos"
        ajuda={
          <>
            O <strong>FACTORY</strong> desenha o móvel e manda o modelo para cá. Cada envio é uma versão, que fica{' '}
            <strong>esperando aprovação</strong>: só depois de aprovada ela vale para corte, custo e carga — a aprovada
            antes continua valendo até lá. Recuse com o motivo e o FACTORY corrige. Ligue cada modelo aos produtos do
            Tiny que ele representa (um modelo serve para todas as cores). Os rascunhos vieram da carga inicial, sem as
            peças: podem ser ligados, mas não aprovados.
          </>
        }
      />
      <Abas
        rotulo="Modelos e produtos do Tiny"
        idBase="produtos-modelos"
        valor={aba}
        aoMudar={trocar}
        abas={[
          { valor: 'modelos', rotulo: 'Modelos', icone: <Shapes aria-hidden /> },
          { valor: 'tiny', rotulo: 'Produtos do Tiny', icone: <Boxes aria-hidden /> },
        ]}
      />
      <div role="tabpanel" id="produtos-modelos-painel" aria-labelledby={`produtos-modelos-aba-${aba}`}>
        {aba === 'modelos' ? <AbaModelos /> : <AbaProdutosTiny />}
      </div>
    </div>
  )
}
