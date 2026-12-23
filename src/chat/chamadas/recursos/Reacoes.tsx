import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { REACOES_RAPIDAS } from './protocolo'
import type { Reacao } from './useRecursos'

// o seletor completo é o MESMO das reações do chat (todos os emojis, busca em
// português), pela mesma porta do chat — só baixa no "+"
const PainelEmoji = lazy(() => import('../../componentes/ConteudoDoBalao').then((m) => m.carregarPainelEmoji()))

/**
 * SESSAO-72 — as reações que SOBEM por cima do vídeo (de quem foi, de leve) e
 * a barrinha para reagir: 👍 ❤️ 😂 😮 👏 🎉 + o seletor completo. O limite de
 * frequência mora no useRecursos (dos dois lados).
 */
export function ReacoesSubindo({ reacoes }: { reacoes: Reacao[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {reacoes.map((r) => (
        <span
          key={r.id}
          className="reacao-subindo absolute bottom-2 flex flex-col items-center"
          style={{ left: `${r.x * 100}%` }}
        >
          <span className="text-4xl leading-none drop-shadow">{r.emoji}</span>
          <span className="mt-0.5 max-w-28 truncate rounded-full bg-grafite-950/60 px-1.5 text-xs text-white/90">{r.nome}</span>
        </span>
      ))}
    </div>
  )
}

export function BarraReacoes({
  eu,
  aoReagir,
  aoFechar,
  aoAbrirTodos,
}: {
  eu: string
  aoReagir: (emoji: string) => boolean
  aoFechar: () => void
  /** O seletor completo abre por cima de tudo (a tela da chamada desce uma camada). */
  aoAbrirTodos: (aberto: boolean) => void
}) {
  const [todos, setTodos] = useState(false)
  const [devagar, setDevagar] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  // revisão r1: o cronômetro redesenha a chamada a cada segundo — o foco e os
  // ouvintes valem da abertura ao fechamento, não a cada desenho
  const fechar = useRef(aoFechar)
  useEffect(() => {
    fechar.current = aoFechar
  }, [aoFechar])
  useEffect(() => {
    caixa.current?.querySelector('button')?.focus()
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Element | null
      // o botão Reagir não é "fora": ele mesmo fecha (senão fechava ao apertar e reabria ao soltar)
      if (caixa.current?.contains(alvo) || alvo?.closest?.('[data-painel-emoji], [data-abre-reacoes]')) return
      fechar.current()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        fechar.current()
        document.querySelector<HTMLElement>('[data-abre-reacoes] button')?.focus()
      }
    }
    // o toque que abriu não fecha
    const r = setTimeout(() => document.addEventListener('pointerdown', fora), 0)
    document.addEventListener('keydown', tecla)
    return () => {
      clearTimeout(r)
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [])
  const reagir = (e: string) => {
    const foi = aoReagir(e)
    setDevagar(!foi)
  }
  return (
    <div
      ref={caixa}
      role="dialog"
      aria-label="Reagir"
      className="absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 rounded-dm-lg bg-grafite-900 p-1.5 text-white shadow-2xl"
    >
      <div className="flex items-center gap-0.5">
        {REACOES_RAPIDAS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => reagir(e)}
            aria-label={`Reagir com ${e}`}
            className="toque-seguro inline-flex size-11 items-center justify-center rounded-full text-2xl hover:bg-grafite-700 focus-visible:outline-2 focus-visible:outline-white"
          >
            {e}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setTodos(!todos)
            aoAbrirTodos(!todos)
          }}
          aria-expanded={todos}
          aria-label="Mais emojis"
          className={cn(
            'toque-seguro inline-flex size-11 items-center justify-center rounded-full hover:bg-grafite-700 focus-visible:outline-2 focus-visible:outline-white',
            todos && 'bg-grafite-700',
          )}
        >
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
      {devagar && <p role="status" className="px-2 pt-1 text-xs text-grafite-200">Devagar: espere um instante para reagir de novo.</p>}
      {todos && (
        <Suspense fallback={null}>
          <PainelEmoji
            eu={eu}
            modo="reacao"
            aoEscolherEmoji={(e) => {
              reagir(e)
              setTodos(false)
              aoAbrirTodos(false)
            }}
            aoFechar={() => {
              setTodos(false)
              aoAbrirTodos(false)
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
