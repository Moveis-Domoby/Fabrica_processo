import { lazy, Suspense, useState } from 'react'
import { ChevronRight, Images } from 'lucide-react'

/**
 * "Mídia, links e documentos" no painel "Dados do grupo" (o lugar que a
 * SESSAO-65 deixou) — ligado na junção (SESSAO-66) com a tela da frente de
 * arquivos (SESSAO-61): as fotos/vídeos, os links e os documentos da
 * conversa, paginados. O pedaço da tela só baixa no clique.
 */
const ModalMidiaDaConversa = lazy(() => import('../midia/ModalMidiaDaConversa'))

export function EncaixeMidiaDaConversa({
  conversaId,
  titulo,
  aoIrPara,
}: {
  conversaId: number
  titulo: string
  aoIrPara: (mensagemId: number) => void
}) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        onPointerEnter={() => void import('../midia/ModalMidiaDaConversa')}
        className="flex min-h-toque-md w-full items-center gap-2 rounded-dm text-left text-sm font-medium text-texto hover:bg-superficie-sutil"
      >
        <Images aria-hidden className="size-4" />
        <span className="flex-1">Mídia, links e documentos</span>
        <ChevronRight aria-hidden className="size-4 text-texto-suave" />
      </button>
      {aberto && (
        <Suspense fallback={null}>
          <ModalMidiaDaConversa
            conversaId={conversaId}
            titulo={titulo}
            aoFechar={() => setAberto(false)}
            aoIrPara={(id) => {
              setAberto(false)
              aoIrPara(id)
            }}
          />
        </Suspense>
      )}
    </>
  )
}
