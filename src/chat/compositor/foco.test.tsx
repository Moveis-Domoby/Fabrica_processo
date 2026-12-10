import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Compositor } from './Compositor'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { ProvedorNotificacao } from '@/componentes/ui'

/**
 * SESSAO-68 (portão de qualidade, teclado de ponta a ponta): no computador, abrir
 * a conversa já põe o cursor no campo; no aparelho de toque, não (o teclado do
 * celular cobriria a conversa).
 */
function montar() {
  const cliente = new QueryClient()
  const Envolve = ({ children }: { children: ReactNode }) => (
    <ContextoSessao.Provider value={{ perfil: { id: 'u68', nome: 'Eu', nivel: 'operador', permissoes: [] } } as unknown as EstadoSessao}>
      <QueryClientProvider client={cliente}>
        <ProvedorNotificacao>{children}</ProvedorNotificacao>
      </QueryClientProvider>
    </ContextoSessao.Provider>
  )
  return render(
    <Compositor
      conversaId={68}
      eu="u68"
      resposta={null}
      aoCancelarResposta={() => undefined}
      editando={null}
      aoEditar={async () => undefined}
      aoCancelarEdicao={() => undefined}
      aoPedirEdicaoDaUltima={() => false}
      enviarTexto={() => undefined}
      enviarDoEncaixe={async () => undefined}
      avisar={() => undefined}
      focoPedido={0}
    />,
    { wrapper: Envolve },
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('o foco ao abrir a conversa (SESSAO-68)', () => {
  it('no computador, o cursor já está no campo da mensagem', () => {
    montar()
    expect(document.activeElement?.tagName).toBe('TEXTAREA')
  })

  it('no aparelho de toque, o campo não pega o foco sozinho', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }))
    montar()
    expect(document.activeElement?.tagName).not.toBe('TEXTAREA')
  })
})
