import { useSearchParams } from 'react-router'
import { BarChart3, Truck, Users } from 'lucide-react'
import { Abas } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ProgramacaoDaRota } from '../vagas/ProgramacaoDaRota'

type AbaPainel = 'programacao' | 'clientes' | 'resultados'
const ABAS: AbaPainel[] = ['programacao', 'clientes', 'resultados']

/**
 * SESSAO-82 · Comercial › Painel do vendedor — a tela dos vendedores, com abas
 * internas (a aba vai no endereço, ?aba=, para dar ligação direta). Abre na
 * Programação da rota; Meus clientes e Meus resultados chegam na sessão seguinte.
 */
export function PainelVendedor() {
  const [busca, setBusca] = useSearchParams()
  const pedida = busca.get('aba') as AbaPainel | null
  const aba: AbaPainel = pedida && ABAS.includes(pedida) ? pedida : 'programacao'
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Painel do vendedor"
        icone={<Truck />}
        ajuda="As datas com vaga nos caminhões e a simulação de um pedido na rota já montada. Dos outros vendedores, você vê só o bairro, a cidade e os volumes."
      />
      <Abas
        idBase="painel-vendedor"
        rotulo="O que ver no painel"
        valor={aba}
        aoMudar={(v) => setBusca(v === 'programacao' ? {} : { aba: v }, { replace: true })}
        abas={[
          { valor: 'programacao', rotulo: 'Programação da rota', icone: <Truck aria-hidden /> },
          { valor: 'clientes', rotulo: 'Meus clientes', icone: <Users aria-hidden /> },
          { valor: 'resultados', rotulo: 'Meus resultados', icone: <BarChart3 aria-hidden /> },
        ]}
      />
      <div role="tabpanel" id="painel-vendedor-painel">
        {aba === 'programacao' ? (
          <ProgramacaoDaRota />
        ) : (
          <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">Em breve.</p>
        )}
      </div>
    </div>
  )
}
