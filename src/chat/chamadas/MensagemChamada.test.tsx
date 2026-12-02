import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MensagemChamada } from './MensagemChamada'
import { ContextoChamadas } from './contexto'
import type { EstadoChamadas } from './contexto'
import { ContextoConversaGrupo } from '../grupos/contextoConversa'
import type { ContextoDaConversa } from '../grupos/contextoConversa'
import { chaveConversas } from '../consultas'
import type { MensagemChat } from '../tipos'

/**
 * SESSAO-68 (o dono, 02/12): a chamada na linha do tempo segue o que o banco
 * disse da conversa (lido do cache da lista — zero leitura): "Ligar de volta"
 * só se eu posso ligar; "Entrar" some com as chamadas do grupo desligadas.
 */
const EU = 'eu-1'
const msg = (dados: Record<string, unknown>) =>
  ({ id: 1, conversa_id: 4, autor_id: 'ana', autor_nome: 'Ana', tipo: 'chamada', texto: '', dados, criada_em: '2026-12-01T10:00:00Z' }) as unknown as MensagemChat

function montar(m: MensagemChat, regras: { pode_ligar?: boolean; chamadas?: string }, tipo = 'canal') {
  const cliente = new QueryClient()
  cliente.setQueryData(chaveConversas(EU), {
    pages: [{ itens: [{ conversa_id: 4, tipo, ...regras }], proximo: null }],
    pageParams: [null],
  })
  const estado = { eu: EU, chamada: null, emEspera: null, ligar: vi.fn(), entrarPorId: vi.fn() } as unknown as EstadoChamadas
  const conversa = { eu: EU, conversaId: 4, tipo, titulo: 'Montagem', foto: null } as unknown as ContextoDaConversa
  render(
    <QueryClientProvider client={cliente}>
      <ContextoChamadas.Provider value={estado}>
        <ContextoConversaGrupo.Provider value={conversa}>
          <MensagemChamada mensagem={m} minha={false} souAdmin={false} />
        </ContextoConversaGrupo.Provider>
      </ContextoChamadas.Provider>
    </QueryClientProvider>,
  )
}

describe('a chamada na linha do tempo · as regras da conversa (SESSAO-68)', () => {
  const encerrada = msg({ chamada_id: 9, video: false, situacao: 'encerrada', duracao_s: 60 })
  const viva = msg({ chamada_id: 9, video: false, situacao: 'em_andamento' })

  it('posso ligar: "Ligar de volta"; não posso (só administradores): sem o botão', () => {
    montar(encerrada, { pode_ligar: true })
    expect(screen.getByRole('button', { name: 'Ligar de volta' })).toBeInTheDocument()
  })

  it('"só administradores" e eu não administro: sem "Ligar de volta", mas "Entrar" na viva', () => {
    montar(encerrada, { pode_ligar: false, chamadas: 'admins' })
    expect(screen.queryByRole('button', { name: 'Ligar de volta' })).toBeNull()
  })

  it('"só administradores": "Entrar" continua na chamada em andamento', () => {
    montar(viva, { pode_ligar: false, chamadas: 'admins' })
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('chamadas desligadas no grupo: nem "Entrar" nem "Ligar de volta" (só o texto)', () => {
    montar(viva, { pode_ligar: false, chamadas: 'desligadas' })
    expect(screen.queryByRole('button')).toBeNull()
  })
})
