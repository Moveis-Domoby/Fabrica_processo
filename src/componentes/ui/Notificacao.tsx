import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as Toast from '@radix-ui/react-toast'
import { AlertTriangle, CircleCheck, Info, X, XOctagon } from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  ContextoNotificacao,
  type EntradaNotificacao,
  type Notificacao,
} from './notificacao-contexto'

const ICONES = {
  perfeito: CircleCheck,
  atencao: AlertTriangle,
  danificado: XOctagon,
  informativo: Info,
} as const

const CORES = {
  perfeito: 'border-perfeito-borda bg-perfeito-fundo text-perfeito-texto',
  atencao: 'border-atencao-borda bg-atencao-fundo text-atencao-texto',
  danificado: 'border-danificado-borda bg-danificado-fundo text-danificado-texto',
  informativo: 'border-borda bg-superficie text-texto',
} as const

let proximoId = 0

/**
 * SESSAO-71 (o dono, 03/12: "esses avisos devem sumir rápido, em 5 segundos"):
 * todo aviso some em 5 s. O relógio é NOSSO, por aviso: pausa enquanto o
 * mouse está em cima DELE ou o foco está dentro dele e retoma de onde parou;
 * o X fecha na hora. Antes o tempo era o da biblioteca, que pausava o
 * conjunto inteiro (mouse parado no canto, janela sem foco) e às vezes nunca
 * retomava — o "Você saiu do grupo" ficava preso na tela. O anúncio para o
 * leitor de tela continua (é o da biblioteca, na abertura).
 */
export const DURACAO_AVISO_MS = 5000
/** O tempo da animação de saída antes de tirar o aviso da lista. */
const SAIDA_MS = 200

/**
 * Provedor de notificações. Fica uma vez, na raiz do app.
 * No celular as notificações aparecem no TOPO (o rodapé é a zona do polegar
 * e some atrás do teclado); no tablet/desktop, no canto inferior direito.
 */
export function ProvedorNotificacao({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Notificacao[]>([])

  const notificar = useCallback((entrada: EntradaNotificacao) => {
    proximoId += 1
    setLista((atual) => [...atual, { id: proximoId, ...entrada }])
  }, [])

  const remover = useCallback((id: number) => {
    setLista((atual) => atual.filter((n) => n.id !== id))
  }, [])

  const valor = useMemo(() => notificar, [notificar])

  return (
    <ContextoNotificacao.Provider value={valor}>
      {/* SESSAO-67 (auditoria): o leitor de tela ouve "Aviso"/"Avisos (F8)", não o inglês */}
      <Toast.Provider swipeDirection="right" duration={DURACAO_AVISO_MS} label="Aviso">
        {children}

        {lista.map((n) => (
          <Aviso key={n.id} aviso={n} aoSumir={remover} />
        ))}

        <Toast.Viewport
          label="Avisos ({hotkey})"
          className={cn(
            'fixed z-[60] flex max-h-screen w-full flex-col gap-2 p-4 outline-none',
            'top-0 sm:top-auto sm:right-0 sm:bottom-0 sm:max-w-sm',
          )}
        />
      </Toast.Provider>
    </ContextoNotificacao.Provider>
  )
}

/** Um aviso, com o relógio próprio (pausa com o mouse em cima ou o foco dentro). */
function Aviso({ aviso: n, aoSumir }: { aviso: Notificacao; aoSumir: (id: number) => void }) {
  const [aberto, setAberto] = useState(true)
  const restante = useRef(DURACAO_AVISO_MS)
  const comecou = useRef(0)
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pausas = useRef({ mouse: false, foco: false })

  const contar = useCallback(() => {
    clearTimeout(relogio.current)
    if (pausas.current.mouse || pausas.current.foco) return
    comecou.current = Date.now()
    relogio.current = setTimeout(() => setAberto(false), Math.max(0, restante.current))
  }, [])
  const pausar = useCallback((motivo: 'mouse' | 'foco') => {
    const jaParado = pausas.current.mouse || pausas.current.foco
    pausas.current[motivo] = true
    if (jaParado) return
    clearTimeout(relogio.current)
    restante.current -= Date.now() - comecou.current
  }, [])
  const retomar = useCallback(
    (motivo: 'mouse' | 'foco') => {
      if (!pausas.current[motivo]) return
      pausas.current[motivo] = false
      contar()
    },
    [contar],
  )

  useEffect(() => {
    contar()
    return () => clearTimeout(relogio.current)
  }, [contar])
  // fechado (tempo, X ou arrastar): sai da lista depois da animação
  useEffect(() => {
    if (aberto) return
    clearTimeout(relogio.current)
    const t = setTimeout(() => aoSumir(n.id), SAIDA_MS)
    return () => clearTimeout(t)
  }, [aberto, aoSumir, n.id])

  const tom = n.tom ?? 'informativo'
  const Icone = ICONES[tom]
  return (
    <Toast.Root
      open={aberto}
      onOpenChange={setAberto}
      // o tempo é o nosso (acima): a biblioteca não conta nada
      duration={Infinity}
      onPointerEnter={() => pausar('mouse')}
      onPointerLeave={() => retomar('mouse')}
      onFocus={() => pausar('foco')}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) retomar('foco')
      }}
      className={cn(
        'flex items-start gap-3 rounded-dm border p-4 shadow-lg',
        'data-[state=closed]:animate-out data-[state=closed]:fade-out',
        CORES[tom],
      )}
    >
      <Icone aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <Toast.Title className="font-medium">{n.titulo}</Toast.Title>
        {n.descricao && <Toast.Description className="text-sm opacity-90">{n.descricao}</Toast.Description>}
      </div>
      <Toast.Close
        aria-label="Fechar notificação"
        className="ml-auto inline-flex size-11 shrink-0 sm:size-8 items-center justify-center rounded opacity-70 hover:opacity-100"
      >
        <X aria-hidden className="size-4" />
      </Toast.Close>
    </Toast.Root>
  )
}
