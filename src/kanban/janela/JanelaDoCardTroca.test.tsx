import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { JanelaDoCard as Dados } from './api'

/**
 * SESSAO-59b (resposta do dono, 02/12): "Trocar com outro pedido" é um botão
 * PRÓPRIO na janela do card, fora do Mover, em TODOS os setores — só no card
 * de pedido, para quem pode trocar (logística, PCP e admin). O Mover segue
 * igual (líder e admin), sem a troca dentro dele. Regra, não lista de setores.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/perfil/api', () => ({ urlDaFoto: () => null }))
vi.mock('@/chat/canais', () => ({ ouvirCanal: () => () => undefined }))

let papel = 'admin'
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({
    perfil: { id: 'u-1', nivel: papel === 'admin' ? 'super_admin' : 'gestor', permissoes: papel === 'lider' ? ['producao.card.mover_para_fila'] : [] },
    vinculos: [],
    carregando: false,
   
  }),
}))
let acesso = true
vi.mock('@/logistica/acesso', () => ({
  useAcesso: () => ({ tenhoAcesso: acesso, semAcesso: !acesso, setores: [] }),
}))

const SETORES = [
  { id: 2, nome: 'SECC', codigo: 'secc', papel_no_fluxo: 'producao', ordem: 20 },
  { id: 3, nome: 'CNC', codigo: 'cnc', papel_no_fluxo: 'producao', ordem: 30 },
  { id: 4, nome: 'FITAMENTO', codigo: 'fitamento', papel_no_fluxo: 'producao', ordem: 40 },
  { id: 5, nome: 'FURAÇÃO', codigo: 'furacao', papel_no_fluxo: 'producao', ordem: 50 },
  { id: 6, nome: 'MONTAGEM', codigo: 'montagem', papel_no_fluxo: 'producao', ordem: 60 },
  { id: 7, nome: 'LIMPEZA E EMBALAGEM', codigo: 'limpeza_embalagem', papel_no_fluxo: 'producao', ordem: 70 },
]
vi.mock('../api', async (original) => ({
  ...(await original<typeof import('../api')>()),
  buscarSetores: vi.fn(async () => SETORES),
}))
vi.mock('@/rotas/api', async (original) => ({
  ...(await original<typeof import('@/rotas/api')>()),
  listarMotivos: vi.fn(async () => []),
}))

let dados: Dados
vi.mock('./api', async (original) => {
  const real = await original<typeof import('./api')>()
  return { ...real, abrirJanela: vi.fn(async () => dados) }
})

const DESDE = new Date(2026, 11, 1, 9, 0).toISOString()

function janela(setor: (typeof SETORES)[number], extra: { tipo?: 'unidade' | 'avulso'; pedido?: boolean } = {}): Dados {
  const tipo = extra.tipo ?? 'unidade'
  const comPedido = extra.pedido ?? tipo === 'unidade'
  return {
    card: {
      id: 900,
      tipo,
      titulo: tipo === 'avulso' ? 'Lote 01 - Mini Marcenaria' : null,
      pedido_id: comPedido ? 77 : null,
      produto_tiny_id: 422,
      card_pai_id: comPedido ? 55 : null,
      item_seq: 1,
      item_codigo: '422',
      item_descricao: 'Armário Alto fechado 2 portas – Freijó',
      indice_unidade: 1,
      total_unidades: 1,
      setor_atual_id: setor.id,
      etapa_atual_id: 32,
      desde: DESDE,
      executor_atual_id: null,
      responsavel_id: null,
      delegado_em: null,
      qualidade_atual: null,
      concluido_em: null,
      pausado_em: null,
      liberado_completo_em: null,
      cancelada_em: null,
    },
    arquivado_em: null,
    criado_em: DESDE,
    setor: { id: setor.id, nome: setor.nome, codigo: setor.codigo, papel_no_fluxo: 'producao' },
    etapa: { id: 32, nome: 'A FAZER', eh_fila: true },
    execucao: null,
    auxilios: [],
    pessoas: {},
    pedido: comPedido
      ? { pedido_id: 77, numero: 14027, cliente_nome: 'Cliente Teste', situacao: 'Aprovado', data_prevista: '2026-12-05' }
      : null,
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
  } as unknown as Dados
}

async function abrir(modo: 'padrao' | 'tablet' = 'padrao') {
  const { JanelaDoCard } = await import('./JanelaDoCard')
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        <MemoryRouter>
          <JanelaDoCard cardId={900} modo={modo} aoFechar={() => undefined} />
        </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  await screen.findByText(/Armário Alto|Lote 01/, {}, { timeout: 3000 })
}

const botaoTroca = () => screen.queryByRole('button', { name: 'Trocar com outro pedido' })
const botaoMover = () => screen.queryByRole('button', { name: 'Mover' })

describe('a troca de peças na janela do card — botão próprio, em todos os setores (SESSAO-59b)', () => {
  beforeEach(() => {
    papel = 'admin'
    acesso = true
  })

  for (const setor of SETORES) {
    it(`admin, peça de pedido em ${setor.nome}: o botão próprio aparece ao lado do Mover`, async () => {
      dados = janela(setor)
      await abrir()
      expect(botaoTroca()).not.toBeNull()
      expect(botaoMover()).not.toBeNull()
    })
  }

  it('o Mover não tem mais a troca dentro dele (sem botão duplicado)', async () => {
    dados = janela(SETORES[3])
    await abrir()
    await userEvent.click(botaoMover()!)
    const mover = await screen.findByRole('dialog', { name: /Mover para a fila de um setor/ })
    expect(within(mover).getByText('PCP')).toBeInTheDocument()
    expect(within(mover).queryByText(/Trocar com peça de outro pedido/)).toBeNull()
  })

  it('o botão abre a janela da troca', async () => {
    dados = janela(SETORES[0])
    await abrir()
    await userEvent.click(botaoTroca()!)
    expect(await screen.findByRole('dialog', { name: 'Trocar com peça de outro pedido' })).toBeInTheDocument()
  })

  it('a logística (sem o Mover) segue com o botão próprio', async () => {
    papel = 'logistica'
    dados = janela(SETORES[1])
    await abrir()
    expect(botaoTroca()).not.toBeNull()
    expect(botaoMover()).toBeNull()
  })

  it('o líder sem acesso à troca: Mover sim, troca não', async () => {
    papel = 'lider'
    acesso = false
    dados = janela(SETORES[2])
    await abrir()
    expect(botaoMover()).not.toBeNull()
    expect(botaoTroca()).toBeNull()
  })

  it('quem não pode trocar não vê o botão em setor nenhum', async () => {
    papel = 'operador'
    acesso = false
    for (const setor of [SETORES[0], SETORES[4]]) {
      dados = janela(setor)
      await abrir()
      expect(botaoTroca()).toBeNull()
      cleanup()
    }
  })

  it('card avulso (lote de corte, sem pedido): o Mover segue, a troca não aparece', async () => {
    dados = janela(SETORES[0], { tipo: 'avulso' })
    await abrir()
    expect(botaoMover()).not.toBeNull()
    expect(botaoTroca()).toBeNull()
  })

  it('no tablet: nenhum botão de troca', async () => {
    dados = janela(SETORES[2])
    await abrir('tablet')
    expect(botaoTroca()).toBeNull()
  })
})
