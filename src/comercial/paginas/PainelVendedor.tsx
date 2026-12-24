import { lazy, Suspense, useState } from 'react'
import { useSearchParams } from 'react-router'
import { BarChart3, Truck, Users } from 'lucide-react'
import { Abas } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ProgramacaoDaRota } from '../vagas/ProgramacaoDaRota'

// SESSAO-83: cada aba nova no seu pedaço do site (só baixa quem abre)
const MeusClientes = lazy(() => import('../vendedor/MeusClientes').then((m) => ({ default: m.MeusClientes })))
const MeusResultados = lazy(() => import('../vendedor/MeusResultados').then((m) => ({ default: m.MeusResultados })))

type AbaPainel = 'programacao' | 'clientes' | 'resultados'
const ABAS: AbaPainel[] = ['programacao', 'clientes', 'resultados']

const AJUDA: Record<AbaPainel, string> = {
  programacao:
    'As datas com vaga nos caminhões e a simulação de um pedido na rota já montada. Dos outros vendedores, você vê só o bairro, a cidade e os volumes.',
  clientes: 'Os pedidos em aberto dos seus clientes e quem está sem comprar. Você vê só os pedidos feitos com você.',
  resultados: 'Como está o seu mês: do dia 1 até ontem, comparado com os mesmos dias do mês anterior. Cancelados e devolvidos ficam fora da conta.',
}

/**
 * SESSAO-82 · Comercial › Painel do vendedor — a tela dos vendedores, com abas
 * internas (a aba vai no endereço, ?aba=, para dar ligação direta). Abre na
 * Programação da rota. SESSAO-83: Meus clientes e Meus resultados; o "Ver como o
 * vendedor" (só para quem vê qualquer vendedor) vale para as três abas.
 */
export function PainelVendedor() {
  const [busca, setBusca] = useSearchParams()
  const pedida = busca.get('aba') as AbaPainel | null
  const aba: AbaPainel = pedida && ABAS.includes(pedida) ? pedida : 'programacao'
  const [vendedor, setVendedor] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela titulo="Painel do vendedor" icone={<Truck />} ajuda={AJUDA[aba]} />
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
        <Suspense fallback={<p className="text-sm text-texto-suave">Carregando…</p>}>
          {aba === 'programacao' && <ProgramacaoDaRota vendedor={vendedor} aoMudarVendedor={setVendedor} />}
          {aba === 'clientes' && <MeusClientes vendedor={vendedor} aoMudarVendedor={setVendedor} />}
          {aba === 'resultados' && <MeusResultados vendedor={vendedor} aoMudarVendedor={setVendedor} />}
        </Suspense>
      </div>
    </div>
  )
}
