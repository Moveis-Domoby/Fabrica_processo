import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ModalTrocarPeca } from './ModalTrocarPeca'
import { mostraTrocar, resumoDaTroca } from '../troca'
import type { AvaliacaoTroca, PecaDaTroca } from '../troca'

/**
 * SESSAO-59: "Trocar com peça de outro pedido". A janela lê a peça ao abrir e
 * lê de novo quando o número do outro pedido é achado; uma peça só já vem
 * marcada, duas a pessoa escolhe; o resumo diz quem fica com qual; o erro do
 * banco aparece na própria janela; o Tiny pede a escolha quando cabe.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
const { avaliarTroca, trocarPecas } = vi.hoisted(() => ({
  avaliarTroca: vi.fn(),
  trocarPecas: vi.fn(),
}))
vi.mock('../troca', async (original) => ({
  ...(await original<typeof import('../troca')>()),
  avaliarTroca,
  trocarPecas,
}))

const peca = (extra: Partial<PecaDaTroca> = {}): PecaDaTroca => ({
  ok: true,
  motivo: null,
  peca_id: 10,
  descricao: 'Mesa Jantar 4 lugares – Branco',
  indice: 1,
  total: 1,
  numero: 14020,
  pedido_id: 1,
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
const fitando = peca({
  peca_id: 20,
  numero: 14030,
  pedido_id: 2,
  onde: 'FITAMENTO · Fitando',
  setor: 'FITAMENTO',
  etapa: 'Fitando',
  executor: 'Geovane',
  pronta: false,
  entrega_prevista: '2026-12-03',
  tiny: [],
})

function renderizar() {
  const aoFechar = vi.fn()
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ProvedorNotificacao>
        <ModalTrocarPeca cardId={10} aoFechar={aoFechar} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  return { aoFechar }
}

const comDestino = (candidatas: PecaDaTroca[], extra: Partial<AvaliacaoTroca> = {}): AvaliacaoTroca => ({
  ok: true,
  motivo: null,
  origem: peca(),
  destino: { numero: 14030, pedido_id: 2, cliente: 'Maria', situacao_tiny: 'Aprovado', entrega_prevista: '2026-12-03' },
  candidatas,
  ...extra,
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('Trocar com peça de outro pedido', () => {
  it('uma peça só: já vem marcada, o resumo diz quem fica com qual e o toque leva as duas peças e a chave', async () => {
    avaliarTroca.mockImplementation(async (_id: number, numero: number | null) =>
      numero === null ? { ok: true, motivo: null, origem: peca() } : comDestino([fitando]),
    )
    trocarPecas.mockResolvedValue({ feito: true, numero_a: 14020, numero_b: 14030 })
    const { aoFechar } = renderizar()
    await userEvent.type(await screen.findByLabelText('Com qual pedido?'), '14030')
    const linha = await screen.findByRole('radio', { name: /1\/1 · FITAMENTO · Fitando/ }, { timeout: 2000 })
    expect(linha).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Geovane está nela/)).toBeInTheDocument()
    expect(
      screen.getByText('O 14030 fica com a peça em PEDIDOS EM AGUARDO (pronta) — entrega prevista 03/12.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('O 14020 fica com a peça em FITAMENTO · Fitando — entrega prevista 10/12.'),
    ).toBeInTheDocument()
    // a leitura do pedido foi uma só (a de abrir + a do número encontrado)
    expect(avaliarTroca).toHaveBeenCalledTimes(2)
    expect(avaliarTroca).toHaveBeenLastCalledWith(10, 14030)
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    await waitFor(() => expect(trocarPecas).toHaveBeenCalledTimes(1))
    const args = trocarPecas.mock.calls[0][0]
    expect(args).toMatchObject({ pecaA: 10, pecaB: 20, numeroA: 14020, numeroB: 14030, tiny: null })
    expect(args.chave.length).toBeGreaterThanOrEqual(8)
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
  })

  it('duas peças: nenhuma vem marcada e o botão só acende depois da escolha', async () => {
    const outra = peca({ ...fitando, peca_id: 21, indice: 2, total: 2, onde: 'LIMPEZA E EMBALAGEM · Limpando', executor: null })
    avaliarTroca.mockImplementation(async (_id: number, numero: number | null) =>
      numero === null
        ? { ok: true, motivo: null, origem: peca() }
        : comDestino([{ ...fitando, total: 2 }, outra]),
    )
    renderizar()
    await userEvent.type(await screen.findByLabelText('Com qual pedido?'), '14030')
    const grupo = await screen.findByRole('group', { name: /Com qual delas\? \(2 peças/ }, { timeout: 2000 })
    expect(within(grupo).getAllByRole('radio')).toHaveLength(2)
    expect(within(grupo).getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true)
    expect(screen.getByRole('button', { name: 'Trocar' })).toBeDisabled()
    await userEvent.click(within(grupo).getByRole('radio', { name: /2\/2 · LIMPEZA/ }))
    expect(screen.getByRole('button', { name: 'Trocar' })).toBeEnabled()
  })

  it('o motivo de não dar aparece em português, e o erro do banco aparece na própria janela', async () => {
    avaliarTroca.mockImplementation(async (_id: number, numero: number | null) =>
      numero === null
        ? { ok: true, motivo: null, origem: peca() }
        : numero === 999
          ? { ok: false, motivo: 'O pedido 999 não tem esse móvel (o mesmo produto, cor e medidas) em produção.', origem: peca() }
          : comDestino([fitando]),
    )
    trocarPecas.mockRejectedValue(new Error('O pedido 14020 está programado para a entrega de 20/12: tire-o da programação antes.'))
    renderizar()
    const campo = await screen.findByLabelText('Com qual pedido?')
    await userEvent.type(campo, '999')
    expect(await screen.findByText(/não tem esse móvel/, {}, { timeout: 2000 })).toBeInTheDocument()
    await userEvent.clear(campo)
    await userEvent.type(campo, '14030')
    await screen.findByRole('radio', { name: /FITAMENTO/ }, { timeout: 2000 })
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/tire-o da programação antes/)
  })

  it('o pedido adiantado no Tiny que fica com a peça não pronta: as 3 saídas, e a escolha vai no mesmo toque', async () => {
    const comTiny = { ...fitando, tiny: [{ numero: 14020, pedido_id: 1, situacao: 'Pronto para envio' }] }
    avaliarTroca.mockImplementation(async (_id: number, numero: number | null) =>
      numero === null ? { ok: true, motivo: null, origem: peca() } : comDestino([comTiny]),
    )
    trocarPecas.mockResolvedValue({ feito: true })
    renderizar()
    await userEvent.type(await screen.findByLabelText('Com qual pedido?'), '14030')
    const tiny = await screen.findByRole('group', { name: /No Tiny, o pedido 14020 está como Pronto para envio/ }, { timeout: 2000 })
    expect(within(tiny).getByRole('button', { name: 'Voltar para Em aberto (Tiny)' })).toBeInTheDocument()
    expect(within(tiny).getByRole('button', { name: 'Voltar para Preparando envio (Tiny)' })).toBeInTheDocument()
    expect(within(tiny).getByRole('button', { name: 'Deixar como está' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Trocar' })).toBeDisabled()
    await userEvent.click(within(tiny).getByRole('button', { name: 'Voltar para Em aberto (Tiny)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    await waitFor(() => expect(trocarPecas).toHaveBeenCalledWith(expect.objectContaining({ tiny: 'aberto' })))
  })

  it('SESSAO-59b: com a ida ao Tiny desligada, as duas saídas do Tiny ficam apagadas, com o porquê', async () => {
    const comTiny = { ...fitando, tiny: [{ numero: 14020, pedido_id: 1, situacao: 'Pronto para envio' }] }
    avaliarTroca.mockImplementation(async (_id: number, numero: number | null) =>
      numero === null
        ? { ok: true, motivo: null, origem: peca(), tiny_ligado: false }
        : comDestino([comTiny], { tiny_ligado: false }),
    )
    trocarPecas.mockResolvedValue({ feito: true })
    renderizar()
    await userEvent.type(await screen.findByLabelText('Com qual pedido?'), '14030')
    const tiny = await screen.findByRole('group', { name: /No Tiny, o pedido 14020/ }, { timeout: 2000 })
    expect(within(tiny).getByRole('button', { name: 'Voltar para Em aberto (Tiny)' })).toBeDisabled()
    expect(within(tiny).getByRole('button', { name: 'Voltar para Preparando envio (Tiny)' })).toBeDisabled()
    expect(within(tiny).getByText(/sem a ida ao Tiny ligada/)).toBeInTheDocument()
    // "Deixar como está" segue valendo — e a troca acontece sem pedir nada ao Tiny
    await userEvent.click(within(tiny).getByRole('button', { name: 'Deixar como está' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    await waitFor(() => expect(trocarPecas).toHaveBeenCalledWith(expect.objectContaining({ tiny: 'deixar' })))
  })

  it('a peça que não pode trocar: a janela diz por quê e não pede número', async () => {
    avaliarTroca.mockResolvedValue({
      ok: false,
      motivo: 'A peça já está em ROTAS — não troca de pedido.',
      origem: peca({ ok: false, onde: 'ROTAS' }),
    })
    renderizar()
    expect(await screen.findByText(/já está em ROTAS/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Com qual pedido?')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Trocar' })).not.toBeInTheDocument()
  })
})

describe('quem vê "Trocar com peça de outro pedido"', () => {
  const base = {
    tipo: 'unidade',
    pedidoId: 1,
    vivo: true,
    papelDoSetor: 'producao',
    codigoDoSetor: 'fitamento',
    tablet: false,
    acessoLogistica: true,
    cancelada: false,
    ajuste: false,
    destinoPendente: false,
  }
  it('logística/PCP/admin, peça viva de pedido em produção ou em PEDIDOS EM AGUARDO', () => {
    expect(mostraTrocar(base)).toBe(true)
    expect(mostraTrocar({ ...base, papelDoSetor: 'terminal', codigoDoSetor: 'aguardo' })).toBe(true)
  })
  it('nunca no tablet, para o operador, em ROTAS/ESTOQUE, sem pedido, cancelada ou de ajuste', () => {
    expect(mostraTrocar({ ...base, tablet: true })).toBe(false)
    expect(mostraTrocar({ ...base, acessoLogistica: false })).toBe(false)
    expect(mostraTrocar({ ...base, papelDoSetor: 'terminal', codigoDoSetor: 'rotas' })).toBe(false)
    expect(mostraTrocar({ ...base, papelDoSetor: 'terminal', codigoDoSetor: 'estoque' })).toBe(false)
    expect(mostraTrocar({ ...base, pedidoId: null })).toBe(false)
    expect(mostraTrocar({ ...base, cancelada: true })).toBe(false)
    expect(mostraTrocar({ ...base, ajuste: true })).toBe(false)
    expect(mostraTrocar({ ...base, vivo: false })).toBe(false)
  })
  it('o resumo sem entrega prevista não inventa data', () => {
    const [a, b] = resumoDaTroca(peca({ entrega_prevista: null }), { ...fitando, entrega_prevista: null })
    expect(a).toBe('O 14030 fica com a peça em PEDIDOS EM AGUARDO (pronta).')
    expect(b).toBe('O 14020 fica com a peça em FITAMENTO · Fitando.')
  })
  it('SESSAO-59b: sem artigo antes do setor — nada de "do MONTAGEM" nem "do LIMPEZA E EMBALAGEM"', () => {
    for (const onde of ['MONTAGEM · Montando', 'LIMPEZA E EMBALAGEM · Embalando', 'SECC · Cortando', 'FURAÇÃO · A furar']) {
      const [, linha] = resumoDaTroca(peca({ entrega_prevista: null }), {
        ...fitando,
        onde,
        entrega_prevista: null,
      })
      expect(linha).toBe(`O 14020 fica com a peça em ${onde}.`)
      expect(linha).not.toMatch(/\bdo (MONTAGEM|LIMPEZA)/)
    }
  })
})
