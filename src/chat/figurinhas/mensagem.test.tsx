import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { MensagemFigurinha } from './MensagemFigurinha'
import { MensagemTexto } from '../mensagem/corpos'
import type { MensagemChat } from '../tipos'

/**
 * SESSAO-62 · a bolha da figurinha (sem balão, tamanho reservado, preguiçosa)
 * e o menu ao tocar: adicionar às minhas, favoritar, ver pacote (só quando
 * veio do pacote da empresa). E o emoji sozinho grande.
 */
const estado = vi.hoisted(() => ({ chamadas: [] as { fn: string; args: Record<string, unknown> }[] }))
const SHA = 'cd'.repeat(32)

vi.mock('@/lib/supabase', () => ({
  supabase: {
    async rpc(fn: string, args: Record<string, unknown>) {
      estado.chamadas.push({ fn, args })
      return { data: { figurinha_id: args.p_figurinha_id, minha: true, favorita: args.p_acao === 'favoritar' }, error: null }
    },
    storage: { from: (b: string) => ({ getPublicUrl: (c: string) => ({ data: { publicUrl: `https://armazem.teste/${b}/${c}` } }) }) },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nome: 'Pessoa Um', papel: 'operador' }, ehLider: false, vinculos: [] }),
}))

beforeEach(() => {
  estado.chamadas.length = 0
})

const msg = (x: Partial<MensagemChat>) =>
  ({ id: 50, conversa_id: 2, autor_id: 'u2', autor_nome: 'Ana', tipo: 'figurinha', texto: '', criada_em: '2026-12-01T10:00:00Z', ...x }) as MensagemChat

function montar(m: MensagemChat, Corpo = MensagemFigurinha, minha = false) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProvedorNotificacao>
        <Corpo mensagem={m} minha={minha} souAdmin={false} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
}

describe('a bolha da figurinha', () => {
  it('desenha a imagem do balde público pelo resumo, preguiçosa e com o tamanho reservado', () => {
    montar(msg({ dados: { figurinha_id: 7, sha256: SHA, animada: false } }))
    const img = screen.getByRole('img', { name: 'Figurinha' })
    expect(img).toHaveAttribute('src', `https://armazem.teste/plt-figurinhas/figurinhas/${SHA}.webp`)
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('width', '180')
  })

  it('tocar: "Adicionar às minhas" e "Favoritar" gravam pela porta; sem pacote da empresa não há "Ver pacote"', async () => {
    const u = userEvent.setup()
    montar(msg({ dados: { figurinha_id: 7, sha256: SHA, animada: false } }))
    await u.click(screen.getByRole('button', { name: /Figurinha — opções/ }))
    expect(screen.queryByRole('menuitem', { name: 'Ver pacote' })).toBeNull()
    await u.click(screen.getByRole('menuitem', { name: 'Adicionar às minhas' }))
    await waitFor(() => expect(estado.chamadas[0]).toMatchObject({ fn: 'plt_fn_chat_figurinha_acao', args: { p_figurinha_id: 7, p_acao: 'adicionar' } }))
    await u.click(screen.getByRole('button', { name: /Figurinha — opções/ }))
    await u.click(screen.getByRole('menuitem', { name: 'Favoritar' }))
    await waitFor(() => expect(estado.chamadas[1]).toMatchObject({ args: { p_acao: 'favoritar' } }))
  })

  it('revisão r1: o menu mostra o estado — a que eu enviei não oferece "Adicionar"; favoritada vira "Tirar das favoritas"', async () => {
    const u = userEvent.setup()
    montar(msg({ autor_id: 'u1', dados: { figurinha_id: 7, sha256: SHA, animada: false } }), MensagemFigurinha, true)
    await u.click(screen.getByRole('button', { name: /Figurinha — opções/ }))
    expect(screen.queryByRole('menuitem', { name: 'Adicionar às minhas' })).toBeNull()
    await u.click(screen.getByRole('menuitem', { name: 'Favoritar' }))
    await waitFor(() => expect(estado.chamadas[0]).toMatchObject({ args: { p_acao: 'favoritar' } }))
    await u.click(screen.getByRole('button', { name: /Figurinha — opções/ }))
    await u.click(await screen.findByRole('menuitem', { name: 'Tirar das favoritas' }))
    await waitFor(() => expect(estado.chamadas[1]).toMatchObject({ args: { p_acao: 'desfavoritar' } }))
  })

  it('veio do pacote da empresa: o menu oferece "Ver pacote"', async () => {
    const u = userEvent.setup()
    montar(msg({ dados: { figurinha_id: 7, sha256: SHA, animada: true, pacote_id: 3 } }))
    await u.click(screen.getByRole('button', { name: /Figurinha animada — opções/ }))
    expect(screen.getByRole('menuitem', { name: 'Ver pacote' })).toBeInTheDocument()
  })

  it('dados quebrados não derrubam a conversa', () => {
    montar(msg({ dados: null }))
    expect(screen.getByText('Figurinha indisponível')).toBeInTheDocument()
  })
})

describe('emoji sozinho', () => {
  it('1 emoji = bem grande; 3 = menor; com texto = normal', () => {
    montar(msg({ tipo: 'texto', texto: '👍' }), MensagemTexto)
    expect(screen.getByText('👍')).toHaveClass('text-5xl', 'emoji-nativo')
  })
  it('3 emojis', () => {
    montar(msg({ tipo: 'texto', texto: '😂😂😂' }), MensagemTexto)
    expect(screen.getByText('😂😂😂')).toHaveClass('text-3xl')
  })
  it('com texto, normal', () => {
    montar(msg({ tipo: 'texto', texto: 'bom dia 👍' }), MensagemTexto)
    expect(screen.getByText(/bom dia/).className).not.toMatch(/text-5xl/)
  })
})
