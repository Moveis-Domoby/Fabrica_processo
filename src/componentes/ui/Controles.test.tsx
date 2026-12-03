import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CaixaDeMarcar, EscolhaUnica, Interruptor } from '@/componentes/ui'

/**
 * SESSAO-69 (o dono: "remova esse markdown de navegador, vamos utilizar um
 * próprio"): os três controles da casa — papel certo para o leitor de tela,
 * teclado (setas no grupo, espaço marca) e nenhum controle nativo.
 */
function Grupo() {
  const [v, setV] = useState<'privado' | 'aberto'>('privado')
  return (
    <EscolhaUnica
      rotulo="Quem vê o grupo"
      valor={v}
      aoMudar={setV}
      opcoes={[
        { valor: 'privado', titulo: 'Privado', ajuda: 'Só quem administra adiciona pessoas.' },
        { valor: 'aberto', titulo: 'Aberto', ajuda: 'Qualquer pessoa entra.' },
      ]}
    />
  )
}

describe('controles próprios da plataforma (SESSAO-69)', () => {
  it('o interruptor é um "switch": clique e espaço trocam, o nome e a ajuda são lidos', async () => {
    function T() {
      const [l, setL] = useState(false)
      return <Interruptor rotulo="Só administradores enviam mensagens" ajuda="Os outros leem e reagem." ligado={l} aoMudar={setL} />
    }
    const { container } = render(<T />)
    const chave = screen.getByRole('switch', { name: /Só administradores enviam mensagens/ })
    expect(chave).toHaveAttribute('aria-checked', 'false')
    expect(chave).toHaveAccessibleDescription('Os outros leem e reagem.')
    await userEvent.click(chave)
    expect(chave).toHaveAttribute('aria-checked', 'true')
    chave.focus()
    await userEvent.keyboard(' ')
    expect(chave).toHaveAttribute('aria-checked', 'false')
    expect(container.querySelector('input')).toBeNull()
  })

  it('ocupado não troca e não perde o foco', async () => {
    let mudou = 0
    render(<Interruptor rotulo="Grupo aberto" ligado={false} ocupado aoMudar={() => (mudou += 1)} />)
    const chave = screen.getByRole('switch', { name: 'Grupo aberto' })
    expect(chave).not.toBeDisabled()
    await userEvent.click(chave)
    expect(mudou).toBe(0)
    expect(chave).toHaveAttribute('aria-busy', 'true')
  })

  it('a caixa de marcar é "checkbox": espaço marca, Enter não', async () => {
    function T() {
      const [m, setM] = useState(false)
      return <CaixaDeMarcar rotulo="Aceitar mais de uma resposta" marcada={m} aoMudar={setM} />
    }
    const { container } = render(<T />)
    const caixa = screen.getByRole('checkbox', { name: 'Aceitar mais de uma resposta' })
    caixa.focus()
    await userEvent.keyboard('{Enter}')
    expect(caixa).toHaveAttribute('aria-checked', 'false')
    await userEvent.keyboard(' ')
    expect(caixa).toHaveAttribute('aria-checked', 'true')
    expect(container.querySelector('input')).toBeNull()
  })

  it('a escolha única é um grupo de opções: Tab entra na marcada, as setas andam e marcam', async () => {
    const { container } = render(<Grupo />)
    const grupo = screen.getByRole('radiogroup', { name: 'Quem vê o grupo' })
    expect(grupo).toBeInTheDocument()
    const privado = screen.getByRole('radio', { name: /Privado/ })
    const aberto = screen.getByRole('radio', { name: /Aberto/ })
    expect(privado).toHaveAttribute('aria-checked', 'true')
    expect(privado).toHaveAttribute('tabindex', '0')
    expect(aberto).toHaveAttribute('tabindex', '-1')
    await userEvent.tab()
    expect(privado).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(aberto).toHaveFocus()
    expect(aberto).toHaveAttribute('aria-checked', 'true')
    expect(privado).toHaveAttribute('aria-checked', 'false')
    await userEvent.keyboard('{ArrowDown}')
    expect(privado).toHaveFocus()
    expect(privado).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(aberto)
    expect(aberto).toHaveAttribute('aria-checked', 'true')
    expect(container.querySelector('input')).toBeNull()
  })
})
