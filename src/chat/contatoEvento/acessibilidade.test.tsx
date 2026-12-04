import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import axe from 'axe-core'
import type { ReactNode } from 'react'
import { EncaixeAnexo } from '../compositor/EncaixeAnexo'
import { ContextoConversaGrupo } from '../grupos/contextoConversa'
import type { ContextoDaConversa } from '../grupos/contextoConversa'
import type { MensagemChat } from '../tipos'
import MensagemContato from './MensagemContato'
import MensagemEvento from './MensagemEvento'
import ModalContato from './ModalContato'
import ModalEvento from './ModalEvento'

/**
 * SESSAO-70 (portão, acessibilidade): a checagem automática (axe-core, só de
 * desenvolvimento) no menu do clipe, nos dois formulários e nos dois cartões —
 * nenhuma falha grave ou crítica. O contraste das cores é medido no navegador
 * (o jsdom não calcula cor).
 */
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu' } }) }))
vi.mock('@/componentes/ui', async (orig) => ({ ...(await orig<typeof import('@/componentes/ui')>()), useNotificacao: () => vi.fn() }))
vi.mock('../api', async (orig) => ({
  ...(await orig<typeof import('../api')>()),
  buscarPessoas: vi.fn(async () => ({ pessoas: [{ id: 'u1', nome: 'Bia Souza', foto_caminho: null }], total: 1 })),
}))

async function semFalhaGrave(alvo: Element = document.body) {
  const r = await axe.run(alvo, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
  const graves = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([])
}
function montar(no: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const ctx = {
    eu: 'eu', conversaId: 9, tipo: 'canal', podePublicar: false, votar: vi.fn(), encerrarEnquete: vi.fn(), verVotos: vi.fn(),
    confirmarCiencia: vi.fn(), verCiencias: vi.fn(), trocarEnquete: vi.fn(), trocarMensagem: vi.fn(), abrirConversa: vi.fn(), administra: true,
  } as ContextoDaConversa
  return render(
    <QueryClientProvider client={qc}>
      <ContextoConversaGrupo.Provider value={ctx}>{no}</ContextoConversaGrupo.Provider>
    </QueryClientProvider>,
  )
}
const base = { conversa_id: 9, autor_id: 'eu', autor_nome: 'Eu', autor_foto: null, criada_em: '2026-12-01T10:00:00Z' }
const daqui = (dias: number) => new Date(Date.now() + dias * 864e5).toISOString()

describe('acessibilidade (axe-core) — sem falha grave', () => {
  it('o menu do clipe', async () => {
    montar(
      <section>
        <EncaixeAnexo
          conversaId={9} desabilitado={false} textoVazio inserirTexto={vi.fn()} campo={{ current: null }} texto="" trocarTexto={vi.fn()}
          enviar={vi.fn(async () => undefined)} avisar={vi.fn()} comEnquete eu="eu"
        />
      </section>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    await semFalhaGrave()
  })
  it('enviar contato (as duas abas)', async () => {
    montar(<ModalContato eu="eu" aberto aoFechar={vi.fn()} enviar={vi.fn()} />)
    await screen.findByRole('button', { name: /Bia Souza/ })
    await semFalhaGrave()
    fireEvent.click(screen.getByRole('tab', { name: 'Contato de fora' }))
    await semFalhaGrave()
  })
  it('novo evento, com o calendário aberto', async () => {
    montar(<ModalEvento aberto aoFechar={vi.fn()} enviar={vi.fn()} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Termina' }))
    fireEvent.click(screen.getByRole('button', { name: /^Começa/ }))
    await screen.findByRole('grid')
    await semFalhaGrave()
  })
  it('os cartões do evento e do contato', async () => {
    const evento = { ...base, id: 1, tipo: 'evento', texto: 'Treino', dados: { inicio: daqui(2), dia_inteiro: false, local: 'Refeitório', descricao: 'x' }, enquete: { contagem: [1, 0, 0], votantes: 1, minhas: [0] } } as MensagemChat
    const contato = { ...base, id: 2, tipo: 'contato', texto: 'Fornecedor', dados: { telefone: '5584999998888', email: 'a@b.com' } } as MensagemChat
    const pessoa = { ...base, id: 3, tipo: 'contato', texto: '', dados: { usuario_id: 'u1' }, contato: { usuario_id: 'u1', nome: 'Bia', foto_caminho: null, ativo: true, funcao: 'SECC' } } as MensagemChat
    montar(
      <main>
        <MensagemEvento mensagem={evento} minha souAdmin={false} />
        <MensagemContato mensagem={contato} minha={false} souAdmin={false} />
        <MensagemContato mensagem={pessoa} minha={false} souAdmin={false} />
      </main>,
    )
    await screen.findByText('Treino')
    await semFalhaGrave()
  })
})
