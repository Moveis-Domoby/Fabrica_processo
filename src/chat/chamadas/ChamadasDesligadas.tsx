import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Phone, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'

const FRASE_CHAMADAS_DESLIGADAS = 'Chamadas desligadas. Um administrador liga em Configurações › Integrações.'

/**
 * SESSAO-69 (o dono: "cadê o botão de ligação?"). As chamadas continuam
 * escondidas de quem não é administrador enquanto a chave "Chamadas" de
 * Configurações › Integrações (era Configurações → Chat — SESSAO-87) estiver desligada (ninguém vê botão que não funciona).
 * Para o ADMINISTRADOR, o cabeçalho mostra o telefone APAGADO: o toque diz o
 * que falta e leva até a chave. Leve de propósito — nada do pedaço das
 * chamadas é baixado por causa dele.
 */
export function ChamadasDesligadasAdmin({ compacto = false }: { compacto?: boolean }) {
  const [aberto, setAberto] = useState(false)
  const idPainel = useId()
  const caixa = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  return (
    <span ref={caixa} className="relative inline-flex">
      <button
        ref={botao}
        type="button"
        aria-label={FRASE_CHAMADAS_DESLIGADAS}
        aria-expanded={aberto}
        aria-controls={aberto ? idPainel : undefined}
        title={FRASE_CHAMADAS_DESLIGADAS}
        onClick={() => setAberto((a) => !a)}
        className={cn(
          'toque-seguro inline-flex h-toque-md shrink-0 items-center justify-center rounded-dm text-texto-fraco opacity-60',
          'hover:bg-superficie-sutil hover:opacity-100',
          compacto ? 'w-10' : 'w-toque-md',
        )}
      >
        <Phone aria-hidden className="size-5" />
      </button>
      {aberto && (
        <span
          id={idPainel}
          role="dialog"
          aria-label="Chamadas desligadas"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setAberto(false)
              botao.current?.focus()
            }
          }}
          className="absolute top-full right-0 z-30 mt-1 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-dm-lg border border-borda bg-superficie p-3 text-left shadow-lg"
        >
          <span className="text-sm font-medium text-texto">Chamadas desligadas</span>
          <span className="text-sm text-texto-suave">
            Um administrador liga em Configurações › Integrações, depois que a conta do serviço de chamadas estiver pronta. Só os administradores
            veem este aviso.
          </span>
          <Link
            to="/configuracoes/integracoes?aba=chat"
            className="inline-flex min-h-toque-md items-center gap-1.5 self-start rounded-dm border border-borda-forte px-3 text-sm font-medium text-texto hover:bg-superficie-sutil"
          >
            <Settings aria-hidden className="size-4" />
            Abrir Configurações › Integrações
          </Link>
        </span>
      )}
    </span>
  )
}
