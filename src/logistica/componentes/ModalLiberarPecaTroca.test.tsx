import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ModalLiberarPeca } from './ModalLiberarPeca'
import type { PedidoExpedicao } from '@/logistica/api'
import type { PecaDaTroca } from '@/kanban/troca'

/**
 * SESSAO-59: na janela "Liberar peça", quando o pedido de destino já tem esse
 * móvel em produção (sem a vaga no PCP), a janela oferece a TROCA no lugar do
 * erro vermelho; com mais de uma, a menos adiantada vem marcada; escolhendo
 * trocar, some a pergunta do PCP e o botão vira "Trocar". Com a vaga no PCP,
 * a janela segue exatamente como antes.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
const { liberarPecaParaOutroPedido, conferirDestinoLiberacao, trocarPecas } = vi.hoisted(() => ({
  liberarPecaParaOutroPedido: vi.fn(),
  conferirDestinoLiberacao: vi.fn(),
  trocarPecas: vi.fn(),
}))
vi.mock('@/logistica/api', () => ({ liberarPecaParaOutroPedido, conferirDestinoLiberacao }))
vi.mock('@/kanban/troca', async (original) => ({
  ...(await original<typeof import('@/kanban/troca')>()),
  trocarPecas,
}))
vi.mock('@/kanban/api', () => ({
  unidadesDoPedido: vi.fn(async () => [
    {
      card_id: 501,
      item_descricao: 'Mesa Jantar 4 lugares – Branco',
      indice_unidade: 1,
      total_unidades: 1,
      setor_nome: 'PEDIDOS EM AGUARDO',
      etapa_nome: null,
      desde: '2026-11-30T11:00:00Z',
      setor_terminal: true,
    },
  ]),
}))

const pedido: PedidoExpedicao = {
  card_id: 31,
  pedido_id: 31,
  numero: 14020,
  cliente_nome: 'Cliente Teste',
  data_prevista: '2026-12-10',
  situacao: 'Preparando envio',
  total_unidades: 1,
  a_entregar: 1,
  unidades_liberadas: 1,
  unidades_prontas: 1,
  pronto: true,
  estado: 'pronto',
  primeira_pronta_em: null,
  completo_em: null,
  lancado: false,
  em_devolucao: false,
  alterado_apos_liberacao: false,
  programacao: null,
  tiny_adiantado: false,
}

const peca = (extra: Partial<PecaDaTroca>): PecaDaTroca => ({
  ok: true,
  motivo: null,
  peca_id: 501,
  descricao: 'Mesa Jantar 4 lugares – Branco',
  indice: 1,
  total: 1,
  numero: 14020,
  pedido_id: 31,
  onde: 'PEDIDOS EM AGUARDO',
  setor: 'PEDIDOS EM AGUARDO',
  etapa: null,
  executor: null,
  pausado: false,
  pronta: true,
  entrega_prevista: '2026-12-10',
  situacao_tiny: 'Preparando envio',
  ...extra,
})
const fit = peca({ peca_id: 77, numero: 14030, pedido_id: 40, onde: 'FITAMENTO · Fitando', pronta: false, total: 2, tiny: [] })
const limp = peca({ peca_id: 78, numero: 14030, pedido_id: 40, indice: 2, total: 2, onde: 'LIMPEZA E EMBALAGEM · Limpando', pronta: false, tiny: [] })

function renderizar() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ProvedorNotificacao>
        <ModalLiberarPeca pedido={pedido} aoFechar={vi.fn()} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
}

async function ate14030() {
  await userEvent.click(await screen.findByRole('button', { name: /Mesa Jantar 4 lugares/ }))
  const grupo = screen.getByRole('group', { name: 'O produto foi liberado para um pedido?' })
  await userEvent.click(within(grupo).getByRole('button', { name: 'Sim' }))
  await userEvent.type(screen.getByLabelText('Para qual pedido o produto foi liberado?'), '14030')
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('Liberar peça — a oferta da troca', () => {
  it('destino com o móvel em produção: a oferta no lugar do erro; trocar some a pergunta do PCP e o botão vira "Trocar"', async () => {
    conferirDestinoLiberacao.mockResolvedValue({
      ok: false,
      motivo: 'O pedido 14030 já tem esse móvel liberado para a produção — a peça só vai para um pedido que ainda espera esse móvel no PCP.',
      troca: {
        ok: true,
        motivo: null,
        origem: peca({}),
        destino: { numero: 14030, pedido_id: 40, cliente: '', situacao_tiny: 'Aprovado', entrega_prevista: '2026-12-03' },
        candidatas: [fit, limp],
      },
    })
    trocarPecas.mockResolvedValue({ feito: true })
    renderizar()
    await ate14030()
    const oferta = await screen.findByRole('group', { name: /O 14030 tem 2 peças deste móvel em produção\. Trocar\?/ }, { timeout: 2000 })
    expect(screen.queryByText(/já tem esse móvel liberado/)).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: /Lançar produto novo para o PCP/ })).toBeInTheDocument()
    await userEvent.click(within(oferta).getByRole('button', { name: 'Sim, trocar' }))
    // a menos adiantada (a primeira que o banco manda) já vem marcada
    expect(screen.getByRole('radio', { name: /1\/2 · FITAMENTO/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.queryByRole('group', { name: /Lançar produto novo para o PCP/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    await waitFor(() =>
      expect(trocarPecas).toHaveBeenCalledWith(
        expect.objectContaining({ pecaA: 501, pecaB: 77, numeroA: 14020, numeroB: 14030, tiny: null }),
      ),
    )
    expect(liberarPecaParaOutroPedido).not.toHaveBeenCalled()
  })

  it('uma peça só: a frase do dono, com onde ela está', async () => {
    conferirDestinoLiberacao.mockResolvedValue({
      ok: false,
      motivo: 'já tem esse móvel liberado',
      troca: { ok: true, motivo: null, origem: peca({}), candidatas: [{ ...fit, total: 1 }] },
    })
    renderizar()
    await ate14030()
    expect(
      await screen.findByRole(
        'group',
        {
          name: 'O 14030 tem esta peça em FITAMENTO · Fitando. Trocar? A pronta vai para o 14030 e o 14020 fica com a que está em FITAMENTO · Fitando, sem voltar ao PCP.',
        },
        { timeout: 2000 },
      ),
    ).toBeInTheDocument()
  })

  it('com a vaga ainda no PCP: tudo como antes (sem oferta, botão "Confirmar")', async () => {
    conferirDestinoLiberacao.mockResolvedValue({
      ok: true,
      peca_id: 501,
      descricao: 'Mesa',
      numero_origem: 14020,
      numero_destino: 14030,
      vaga: { item_seq: 1, indice_unidade: 1, total: 1, descricao: 'Mesa Jantar' },
    })
    renderizar()
    await ate14030()
    expect(await screen.findByText(/que ele ainda esperava no PCP/, {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sim, trocar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument()
  })
})
