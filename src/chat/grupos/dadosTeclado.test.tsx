import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

/**
 * SESSAO-68 (portão de qualidade, teclado de ponta a ponta): abrir os dados do
 * grupo leva o foco para o painel (o "Fechar"), e o Esc fecha só o painel — o
 * evento não sobe (a conversa e o balão continuam abertos).
 */
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu' } }) }))
vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  dadosDaConversa: () => new Promise(() => undefined), // fica carregando: o teste é do painel
}))

import { DadosDaConversa } from './DadosDaConversa'

describe('os dados do grupo pelo teclado (SESSAO-68)', () => {
  it('o foco vai para o "Fechar" e o Esc fecha só o painel', () => {
    const fechar = vi.fn()
    const deFora = vi.fn()
    render(
      <div onKeyDown={deFora}>
        <QueryClientProvider client={new QueryClient()}>
          <DadosDaConversa conversaId={9} eu="eu" aoFechar={fechar} aoIrPara={() => undefined} aoSilenciar={() => undefined} aoSair={() => undefined} />
        </QueryClientProvider>
      </div>,
    )
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fechar os dados' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(fechar).toHaveBeenCalledTimes(1)
    expect(deFora).not.toHaveBeenCalled()
  })
})
