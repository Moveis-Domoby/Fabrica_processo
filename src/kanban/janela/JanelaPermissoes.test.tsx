import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { JanelaDoCard as Dados } from './api'

/**
 * SESSAO-76c: a janela do card pergunta a permissão de cada gesto novo —
 * Arquivar (A-022), Trazer de volta (A-023) e a caixa de comentar (A-027:
 * quem não pode continua LENDO a conversa).
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/perfil/api', () => ({ urlDaFoto: () => null }))
vi.mock('@/chat/canais', () => ({ ouvirCanal: () => () => undefined }))

let permissoes: string[] = []
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u-1', nivel: 'administrativo', permissoes }, vinculos: [] }),
}))

const arquivar = vi.fn(async () => 1)
vi.mock('@/logistica/api', async (original) => ({
  ...(await original<typeof import('@/logistica/api')>()),
  arquivarCard: (...a: unknown[]) => arquivar(...(a as [])),
}))
const desarquivar = vi.fn(async () => undefined)
vi.mock('@/utilitarios/api', async (original) => ({
  ...(await original<typeof import('@/utilitarios/api')>()),
  desarquivarCard: (...a: unknown[]) => desarquivar(...(a as [])),
}))

let dados: Dados
vi.mock('./api', async (original) => {
  const real = await original<typeof import('./api')>()
  return { ...real, abrirJanela: vi.fn(async () => dados) }
})
vi.mock('./conversa', async (original) => ({
  ...(await original<typeof import('./conversa')>()),
  listarConversa: vi.fn(async () => []),
}))

const DESDE = new Date(2026, 11, 1, 9, 0).toISOString()

function janela(arquivada: boolean): Dados {
  return {
    card: {
      id: 700,
      tipo: 'avulso',
      titulo: 'Trocar a lâmina da serra',
      pedido_id: null,
      setor_atual_id: 7,
      etapa_atual_id: 32,
      desde: DESDE,
      executor_atual_id: null,
      responsavel_id: null,
      delegado_em: null,
      qualidade_atual: null,
      concluido_em: null,
      pausado_em: null,
      liberado_completo_em: null,
    } as never,
    arquivado_em: arquivada ? DESDE : null,
    criado_em: DESDE,
    setor: { id: 7, nome: 'MONTAGEM', codigo: 'montagem', papel_no_fluxo: 'producao' },
    etapa: { id: 32, nome: 'FILA', eh_fila: true },
    execucao: null,
    auxilios: [],
    pessoas: {},
    pedido: null,
    campos: [],
    etiquetas: [],
    permissoes: {
      editar: false,
      editar_nome: false,
      concluir: false,
      anexar: false,
      ver_removidos: false,
      pausar: false,
      retomar: false,
      auxiliar: false,
      sair_auxilio: false,
    },
  }
}

async function abrir() {
  const { JanelaDoCardNaUrl } = await import('./JanelaDoCardNaUrl')
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        <MemoryRouter initialEntries={['/?card=700']}>
          <JanelaDoCardNaUrl />
        </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  await screen.findByText('Trocar a lâmina da serra', { selector: 'h2' })
}

describe('a janela do card pergunta a permissão (SESSAO-76c)', () => {
  beforeEach(() => {
    arquivar.mockClear()
    desarquivar.mockClear()
    permissoes = []
  })

  it('Arquivar: só para quem pode, e com confirmação antes de gravar', async () => {
    dados = janela(false)
    permissoes = ['producao.card.arquivar']
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Arquivar' }))
    expect(arquivar).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sim, arquivar' }))
    await waitFor(() => expect(arquivar).toHaveBeenCalledWith(700, 'Arquivado pela janela do card.'))
  })

  it('sem a permissão, o Arquivar não aparece', async () => {
    dados = janela(false)
    await abrir()
    expect(screen.queryByRole('button', { name: 'Arquivar' })).toBeNull()
  })

  it('o card arquivado volta pela janela para quem pode desarquivar', async () => {
    dados = janela(true)
    permissoes = ['producao.card.desarquivar']
    await abrir()
    expect(screen.queryByRole('button', { name: 'Arquivar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Trazer de volta' }))
    await waitFor(() => expect(desarquivar).toHaveBeenCalledWith(700, 'Trazido de volta pela janela do card.'))
  })

  it('sem desarquivar, o card arquivado não tem o Trazer de volta', async () => {
    dados = janela(true)
    await abrir()
    expect(screen.queryByRole('button', { name: 'Trazer de volta' })).toBeNull()
  })

  it('sem comentar, a caixa de escrever some e a conversa continua para ler', async () => {
    dados = janela(false)
    await abrir()
    expect(await screen.findByText('Você pode ler a conversa, mas não escrever nela.')).toBeTruthy()
    expect(screen.queryByLabelText('Mensagem no card')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mandar a mensagem' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Atividade' })).toBeTruthy()
  })

  it('com comentar, a caixa de escrever aparece', async () => {
    dados = janela(false)
    permissoes = ['producao.card.comentar']
    await abrir()
    expect(await screen.findByLabelText('Mensagem no card')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mandar a mensagem' })).toBeTruthy()
  })
})
