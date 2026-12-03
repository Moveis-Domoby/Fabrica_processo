import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useEffect } from 'react'
import { ProvedorNotificacao } from './Notificacao'
import { useNotificacao } from './notificacao-contexto'

/**
 * SESSAO-71 (o dono, 03/12): os avisos somem em 5 s; pausam com o mouse em
 * cima ou o foco dentro e retomam de onde pararam; o X fecha na hora; o
 * leitor de tela continua ouvindo.
 */
function Disparar({ titulo }: { titulo: string }) {
  const notificar = useNotificacao()
  useEffect(() => {
    notificar({ titulo, tom: 'perfeito' })
  }, [notificar, titulo])
  return null
}

function montar(titulo = 'Você saiu do grupo') {
  render(
    <ProvedorNotificacao>
      <Disparar titulo={titulo} />
    </ProvedorNotificacao>,
  )
}
const passar = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const aviso = () => screen.queryByText('Você saiu do grupo', { selector: 'div' })

describe('Avisos de canto (SESSAO-71)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('some sozinho em 5 segundos', () => {
    montar()
    expect(aviso()).not.toBeNull()
    passar(4800)
    expect(aviso()).not.toBeNull()
    passar(600)
    expect(aviso()).toBeNull()
  })

  it('pausa enquanto o mouse está em cima e retoma de onde parou', () => {
    montar()
    passar(3000)
    const li = aviso()!.closest('li')!
    fireEvent.pointerEnter(li)
    passar(20000)
    expect(aviso()).not.toBeNull()
    fireEvent.pointerLeave(li)
    passar(1700)
    expect(aviso()).not.toBeNull() // faltavam ~2 s
    passar(600)
    expect(aviso()).toBeNull()
  })

  it('pausa com o foco dentro e retoma quando o foco sai', () => {
    montar()
    passar(1000)
    const fechar = screen.getByRole('button', { name: 'Fechar notificação' })
    fireEvent.focus(fechar)
    passar(30000)
    expect(aviso()).not.toBeNull()
    fireEvent.blur(fechar, { relatedTarget: document.body })
    passar(4300)
    expect(aviso()).toBeNull()
  })

  it('o X fecha na hora', () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar notificação' }))
    passar(250)
    expect(aviso()).toBeNull()
  })

  it('o leitor de tela continua ouvindo o aviso', () => {
    montar()
    passar(100) // a biblioteca escreve o anúncio no quadro seguinte
    // a região viva que o leitor de tela ouve leva o texto do aviso
    const vivas = [...document.querySelectorAll('[aria-live="assertive"], [aria-live="polite"]')]
    expect(vivas.some((r) => r.textContent?.includes('Você saiu do grupo'))).toBe(true)
  })
})
