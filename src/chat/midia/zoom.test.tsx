import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useZoom } from './zoom'

/** SESSAO-73 (revisão r1): o zoom do visualizador do chat e do dos anexos dos cards. */
function Palco({ aoPassar }: { aoPassar: (passo: -1 | 1) => void }) {
  const { zoom, aumentar, diminuir, propsDoPalco, estiloDaImagem } = useZoom(true, aoPassar)
  return (
    <>
      <div data-testid="palco" {...propsDoPalco}>
        <i data-testid="imagem" style={estiloDaImagem} />
      </div>
      <button onClick={aumentar}>mais</button>
      <button onClick={diminuir}>menos</button>
      <output>{Math.round(zoom * 100)}</output>
    </>
  )
}
const NO_LUGAR = 'translate(0px, 0px) scale(1)'
function montar() {
  const aoPassar = vi.fn()
  render(<Palco aoPassar={aoPassar} />)
  const palco = screen.getByTestId('palco')
  const dedo = (tipo: 'pointerDown' | 'pointerMove' | 'pointerUp', pointerId: number, clientX: number, clientY = 100) =>
    fireEvent[tipo](palco, { pointerId, clientX, clientY })
  return {
    aoPassar,
    palco,
    dedo,
    clicar: (nome: string, vezes: number) => {
      for (let i = 0; i < vezes; i += 1) fireEvent.click(screen.getByText(nome))
    },
    lugar: () => screen.getByTestId('imagem').style.transform,
    tamanho: () => Number(screen.getByRole('status').textContent),
  }
}

describe('voltar a 100% põe a imagem no lugar', () => {
  it('pelo botão (e pela tecla −, que chama o mesmo)', () => {
    const p = montar()
    p.clicar('mais', 8)
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerMove', 1, 900, 400)
    p.dedo('pointerUp', 1, 900, 400)
    expect(p.lugar()).toBe('translate(800px, 300px) scale(5)')
    p.clicar('menos', 10)
    expect(p.lugar()).toBe(NO_LUGAR)
  })
  it('pela pinça', () => {
    const p = montar()
    p.clicar('mais', 4)
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerMove', 1, 300)
    p.dedo('pointerUp', 1, 300)
    expect(p.lugar()).toContain('translate(200px, 0px)')
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerDown', 2, 500)
    p.dedo('pointerMove', 2, 150)
    expect(p.lugar()).toBe(NO_LUGAR)
  })
  it.each([2, 4, 6, 10, 11])('pela roda do mouse: %i passos para ampliar e os mesmos de volta', (passos) => {
    const p = montar()
    for (let i = 0; i < passos; i += 1) fireEvent.wheel(p.palco, { deltaY: -100 })
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerMove', 1, 400, 200)
    p.dedo('pointerUp', 1, 400, 200)
    expect(p.lugar()).toContain('translate(300px, 100px)')
    for (let i = 0; i < passos; i += 1) fireEvent.wheel(p.palco, { deltaY: 100 })
    expect(p.lugar()).toBe(NO_LUGAR)
    // e em 100% deslizar volta a passar de arquivo
    p.dedo('pointerDown', 2, 300)
    p.dedo('pointerUp', 2, 100)
    expect(p.aoPassar).toHaveBeenCalledExactlyOnceWith(1)
  })
  it('pela pinça que para em 100,3% (a tela mostra 100%)', () => {
    const p = montar()
    p.clicar('mais', 4)
    p.dedo('pointerDown', 1, 0)
    p.dedo('pointerMove', 1, 200)
    p.dedo('pointerUp', 1, 200)
    p.dedo('pointerDown', 1, 0)
    p.dedo('pointerDown', 2, 1000)
    p.dedo('pointerMove', 2, 1003 / 1.25 ** 4)
    expect(p.tamanho()).toBe(100)
    expect(p.lugar()).toBe(NO_LUGAR)
  })
  it('pela roda do mouse, passando de 100% com folga', () => {
    const p = montar()
    p.clicar('mais', 1)
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerMove', 1, 300)
    p.dedo('pointerUp', 1, 300)
    for (let i = 0; i < 3; i += 1) fireEvent.wheel(p.palco, { deltaY: 100 })
    expect(p.lugar()).toBe(NO_LUGAR)
  })
})

describe('passar de arquivo é gesto de UM dedo', () => {
  it.each([
    // quem sai primeiro, quem fica, quanto o dedo que fica ainda escorrega
    [1, 2, 0],
    [2, 1, 0],
    [1, 2, 200],
    [2, 1, 200],
  ])('fechar a pinça e soltar o dedo %i antes do %i (que escorrega %i px) não passa', (primeiro, ultimo, escorrega) => {
    const p = montar()
    const x: Record<number, number> = { 1: 290, 2: 310 }
    p.dedo('pointerDown', 1, 100)
    p.dedo('pointerDown', 2, 500)
    p.dedo('pointerMove', 1, x[1])
    p.dedo('pointerMove', 2, x[2])
    expect(p.tamanho()).toBe(100)
    p.dedo('pointerUp', primeiro, x[primeiro])
    p.dedo('pointerMove', ultimo, x[ultimo] + escorrega)
    p.dedo('pointerUp', ultimo, x[ultimo] + escorrega)
    expect(p.aoPassar).not.toHaveBeenCalled()
    // todos saíram: o próximo deslizar, com um dedo só, passa
    p.dedo('pointerDown', 3, 300)
    p.dedo('pointerUp', 3, 100)
    expect(p.aoPassar).toHaveBeenCalledExactlyOnceWith(1)
  })
  it('saiu um dedo com a imagem ampliada: ela não pula, e o que ficou arrasta', () => {
    const p = montar()
    p.dedo('pointerDown', 1, 200)
    p.dedo('pointerDown', 2, 300)
    p.dedo('pointerMove', 2, 400)
    expect(p.tamanho()).toBe(200)
    p.dedo('pointerUp', 2, 400)
    p.dedo('pointerMove', 1, 210)
    expect(p.lugar()).toBe('translate(10px, 0px) scale(2)')
  })
})
