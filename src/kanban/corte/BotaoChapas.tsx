import { Suspense, lazy, useState } from 'react'
import { Layers } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { maquinaDoSetor } from './corte'

// SESSAO-96 (Lei §9): a tela "Chapas" (e o desenho) é um pedaço próprio, baixado só no clique.
const PainelChapas = lazy(() => import('./PainelChapas').then((m) => ({ default: m.PainelChapas })))

/**
 * O botão "Chapas" do quadro e do tablet — só na SECC e na CNC (as máquinas do
 * corte do FACTORY). Nos outros setores não aparece.
 */
export function BotaoChapas({
  setor,
  modoTablet = false,
  className,
}: {
  setor: { id: number; codigo: string }
  modoTablet?: boolean
  className?: string
}) {
  const [aberto, setAberto] = useState(false)
  const maquina = maquinaDoSetor(setor.codigo)
  if (!maquina) return null
  return (
    <>
      <Botao
        variante={modoTablet ? 'fantasma' : 'secundaria'}
        icone={<Layers />}
        className={cn(className)}
        onClick={() => setAberto(true)}
      >
        Chapas
      </Botao>
      {aberto && (
        <Suspense fallback={null}>
          <PainelChapas maquina={maquina} setorId={setor.id} modoTablet={modoTablet} aberto={aberto} aoFechar={() => setAberto(false)} />
        </Suspense>
      )}
    </>
  )
}
