import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'

const invocar = vi.hoisted(() => vi.fn())
// SESSAO-75: os botões perguntam ao motor — aqui a pessoa tem tudo, menos o que o teste tirar
const semPermissao = vi.hoisted(() => new Set<string>())
vi.mock('@/permissoes/usePermissao', () => ({
  usePermissao: () => ({
    pode: (c: string) => !semPermissao.has(c),
    podeAlguma: (...c: string[]) => c.some((x) => !semPermissao.has(x)),
    podeNoSetor: (c: string) => !semPermissao.has(c),
    podeComoGestor: (c: string) => !semPermissao.has(c),
  }),
}))

vi.mock('@/lib/supabase', () => ({ supabase: { functions: { invoke: invocar } } }))
vi.mock('@/componentes/CabecalhoDaTela', () => ({
  CabecalhoDaTela: ({ titulo }: { titulo: ReactNode }) => <h1>{titulo}</h1>,
}))
import { ConfigInterleads } from './ConfigInterleads'

const DESLIGADA = { chave: true, chave_ok: true, chave_problema: null, respostas_ligadas: false, ligado_em: null }
const abrir = (estado: object) => {
  invocar.mockResolvedValue({ data: estado, error: null })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProvedorNotificacao>
        <ConfigInterleads />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
}

describe('Configurações → Interleads', () => {
  beforeEach(() => invocar.mockReset())

  it.each([
    [{ ...DESLIGADA }, 'Cadastrada e funcionando'],
    [{ ...DESLIGADA, chave: false, chave_ok: false, chave_problema: 'sem_chave' }, 'Falta cadastrar a chave no Supabase'],
    [{ ...DESLIGADA, chave_ok: false, chave_problema: 'chave_recusada' }, 'A Interleads recusou a chave'],
    [{ ...DESLIGADA, chave_ok: false, chave_problema: 'fora_do_ar' }, 'Cadastrada, mas a Interleads não respondeu agora'],
  ])('mostra o estado da chave (%#)', async (estado, texto) => {
    abrir(estado)
    expect(await screen.findByText(texto)).toBeInTheDocument()
    const ligar = screen.getByRole('button', { name: 'Ligar respostas' })
    if (estado.chave_ok) expect(ligar).toBeEnabled()
    else expect(ligar).toBeDisabled()
    expect(invocar).toHaveBeenCalledTimes(1)
  })

  it('ligar só depois de confirmar; a tela mostra desde quando', async () => {
    const usuario = userEvent.setup()
    abrir(DESLIGADA)
    await usuario.click(await screen.findByRole('button', { name: 'Ligar respostas' }))
    const janela = await screen.findByRole('dialog')
    expect(invocar).toHaveBeenCalledTimes(1)
    invocar.mockResolvedValue({
      data: { ...DESLIGADA, respostas_ligadas: true, ligado_em: '2026-12-10T13:00:00Z' },
      error: null,
    })
    await usuario.click(within(janela).getByRole('button', { name: 'Ligar respostas' }))
    await waitFor(() => expect(invocar).toHaveBeenLastCalledWith('interleads', { body: { acao: 'ligar_respostas' } }))
    expect(await screen.findByText(/Ligadas desde 10\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desligar respostas' })).toBeInTheDocument()
  })
})

describe('Configurações → Interleads — SESSAO-75', () => {
  beforeEach(() => invocar.mockReset())
  afterEach(() => semPermissao.clear())

  it('sem a permissão de ligar, a tela mostra o estado e não oferece ligar nem desligar', async () => {
    semPermissao.add('configuracoes.interleads.ligar')
    abrir(DESLIGADA)
    expect(await screen.findByText(/Ligadas: quando o cliente responde/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ligar respostas' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Desligar respostas' })).toBeNull()
  })
})
