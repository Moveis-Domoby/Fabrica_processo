import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router'
import { ChamadasDesligadasAdmin } from './ChamadasDesligadas'

/**
 * SESSAO-69 (o dono: "cadê o botão de ligação?"): com a chave Chamadas
 * desligada, o ADMINISTRADOR vê o telefone apagado que explica e leva até a
 * chave; os outros não veem nada; e isso não puxa o pedaço das chamadas.
 */
describe('o telefone apagado do administrador (SESSAO-69)', () => {
  it('o rótulo diz o que falta; o toque explica e leva a Configurações › Integrações (bloco do chat); Esc fecha', () => {
    render(
      <MemoryRouter>
        <ChamadasDesligadasAdmin />
      </MemoryRouter>,
    )
    const botao = screen.getByRole('button', { name: 'Chamadas desligadas. Um administrador liga em Configurações › Integrações.' })
    fireEvent.click(botao)
    const painel = screen.getByRole('dialog', { name: 'Chamadas desligadas' })
    expect(screen.getByRole('link', { name: /Abrir Configurações › Integrações/ })).toHaveAttribute('href', '/configuracoes/integracoes?aba=chat')
    fireEvent.keyDown(painel, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(botao).toHaveFocus()
  })

  it('a conversa só o mostra ao administrador, com a chave desligada, e o arquivo não importa nada pesado das chamadas', () => {
    const painel = readFileSync('src/chat/componentes/PainelConversa.tsx', 'utf8')
    expect(painel).toMatch(/podeConfigurarChat && !chamadasLigadas && podeLigarNaConversa\(resumo\?\.tipo\) && !perfil\?\.conta_tablet/)
    const proprio = readFileSync('src/chat/chamadas/ChamadasDesligadas.tsx', 'utf8')
    expect(proprio).not.toMatch(/livekit|ProvedorLigado|TelaChamada|sala/)
  })
})
