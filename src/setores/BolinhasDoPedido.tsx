import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { BolinhaDoSetor } from './BolinhaDoSetor'
import { textoDaBolinha } from './bolinhas'
import type { BolinhaDoPedido } from './bolinhas'

/**
 * SESSAO-100 (frente 2 — pedido do dono, 23/12): nos cards das telas de
 * entrega, uma bolinha para cada setor em que o pedido ainda tem peça a
 * entregar, na cor de referência do setor. O balão com o setor e a etapa abre
 * NA HORA ao passar o mouse, com o toque e com o teclado (o `title` do
 * navegador demora e não existe no toque); fecha no ESC e ao tocar fora. Mora
 * no corpo da página (não é cortado pelo card, pela lista que rola nem pela
 * borda da tela). Tocar na bolinha não marca o pedido nem começa o arrasto.
 */
export function BolinhasDoPedido({ setores }: { setores?: BolinhaDoPedido[] | null }) {
  if (!setores || setores.length === 0) return null
  // gap-3: os centros a 32 px — a área de toque de 44 px de uma não cobre o centro da vizinha
  return (
    <span className="inline-flex items-center gap-3" role="list" aria-label="Onde estão as peças">
      {setores.map((b) => (
        <Bolinha key={b.setor_id} bolinha={b} todas={setores} />
      ))}
    </span>
  )
}

function Bolinha({ bolinha, todas }: { bolinha: BolinhaDoPedido; todas: BolinhaDoPedido[] }) {
  const texto = textoDaBolinha(bolinha, todas)
  const id = useId()
  const botao = useRef<HTMLButtonElement>(null)
  const balao = useRef<HTMLSpanElement>(null)
  // 'mouse' = aberto por passar o mouse (fecha ao sair); 'fixo' = por toque/clique/teclado
  const [aberto, setAberto] = useState<null | 'mouse' | 'fixo'>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  const posicionar = useCallback(() => {
    const b = botao.current?.getBoundingClientRect()
    const el = balao.current
    if (!b || !el) return
    const margem = 8
    const largura = el.offsetWidth
    const altura = el.offsetHeight
    let left = b.left + b.width / 2 - largura / 2
    left = Math.max(margem, Math.min(left, window.innerWidth - largura - margem))
    let top = b.top - altura - 6
    if (top < margem) top = b.bottom + 6
    setPos({ left, top })
  }, [])

  useLayoutEffect(() => {
    if (aberto) posicionar()
  }, [aberto, posicionar])

  useEffect(() => {
    if (!aberto) return
    const fora = (e: Event) => {
      const alvo = e.target as Node
      if (botao.current?.contains(alvo) || balao.current?.contains(alvo)) return
      setAberto(null)
    }
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(null)
    }
    const mexeu = () => setAberto(null)
    document.addEventListener('pointerdown', fora, true)
    document.addEventListener('keydown', tecla)
    window.addEventListener('scroll', mexeu, true)
    window.addEventListener('resize', mexeu)
    return () => {
      document.removeEventListener('pointerdown', fora, true)
      document.removeEventListener('keydown', tecla)
      window.removeEventListener('scroll', mexeu, true)
      window.removeEventListener('resize', mexeu)
    }
  }, [aberto])

  // o card mora dentro do rótulo da seleção (Programar) e do arrasto: o toque fica aqui
  const parar = (e: MouseEvent | PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }
  const aoTeclar = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      e.stopPropagation()
      setAberto((a) => (a === 'fixo' ? null : 'fixo'))
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      setAberto(null)
    }
  }

  return (
    <span role="listitem" className="inline-flex">
      <button
        ref={botao}
        type="button"
        aria-label={texto}
        aria-describedby={aberto ? id : undefined}
        aria-expanded={aberto !== null}
        className="toque-seguro inline-flex size-5 cursor-help items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--dm-foco,currentColor)]"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          parar(e)
          setAberto((a) => (a === 'fixo' ? null : 'fixo'))
        }}
        onKeyDown={aoTeclar}
        onMouseEnter={() => setAberto((a) => a ?? 'mouse')}
        onMouseLeave={() => setAberto((a) => (a === 'mouse' ? null : a))}
        onFocus={(e) => {
          // pelo teclado (Tab) abre junto; o toque e o clique abrem no clique
          let peloTeclado: boolean
          try {
            peloTeclado = e.currentTarget.matches(':focus-visible')
          } catch {
            peloTeclado = false
          }
          if (peloTeclado) setAberto((a) => a ?? 'fixo')
        }}
        onBlur={() => setAberto(null)}
      >
        <BolinhaDoSetor cor={bolinha.cor} />
      </button>
      {aberto &&
        createPortal(
          <span
            ref={balao}
            id={id}
            role="tooltip"
            className="pointer-events-auto fixed z-[1000] max-w-[min(20rem,calc(100vw-1rem))] rounded-dm border border-borda bg-superficie px-2.5 py-1.5 text-xs font-medium text-texto shadow-lg"
            style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}
          >
            {texto}
          </span>,
          document.body,
        )}
    </span>
  )
}
