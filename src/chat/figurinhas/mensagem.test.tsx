import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { MensagemFigurinha } from './MensagemFigurinha'
import { MensagemTexto } from '../mensagem/corpos'
import { contagemFigurinhas, zerarLinksFigurinhas } from './links'
import type { MensagemChat } from '../tipos'

/**
 * SESSAO-62 · a bolha da figurinha (sem balão, tamanho reservado, preguiçosa)
 * e o menu ao tocar: adicionar às minhas, favoritar, ver pacote (só quando
 * veio do pacote da empresa). E o emoji sozinho grande.
 */
const estado = vi.hoisted(() => ({
  chamadas: [] as { fn: string; args: Record<string, unknown> }[],
  assinaturas: [] as { balde: string; caminhos: string[]; validade: number }[],
}))
const SHA = 'cd'.repeat(32)

vi.mock('@/lib/supabase', () => ({
  supabase: {
    async rpc(fn: string, args: Record<string, unknown>) {
      estado.chamadas.push({ fn, args })
      return { data: { figurinha_id: args.p_figurinha_id, minha: true, favorita: args.p_acao === 'favoritar' }, error: null }
    },
    // SESSAO-68: o armário das figurinhas é privado — só links assinados, em lote
    storage: {
      from: (b: string) => ({
        async createSignedUrls(caminhos: string[], validade: number) {
          estado.assinaturas.push({ balde: b, caminhos, validade })
          return { data: caminhos.map((c) => ({ path: c, signedUrl: `https://armazem.teste/assinado/${b}/${c}`, error: null })), error: null }
        },
      }),
    },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nome: 'Pessoa Um', papel: 'operador' }, ehLider: false, vinculos: [] }),
}))

beforeEach(() => {
  estado.chamadas.length = 0
  estado.assinaturas.length = 0
  zerarLinksFigurinhas()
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
  it('SESSAO-68: desenha a imagem pelo link ASSINADO (armário privado), preguiçosa e com o tamanho reservado', async () => {
    montar(msg({ dados: { figurinha_id: 7, sha256: SHA, animada: false } }))
    const img = await screen.findByRole('img', { name: 'Figurinha' })
    expect(img).toHaveAttribute('src', `https://armazem.teste/assinado/plt-figurinhas/figurinhas/${SHA}.webp`)
    expect(estado.assinaturas).toEqual([{ balde: 'plt-figurinhas', caminhos: [`figurinhas/${SHA}.webp`], validade: 3600 }])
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

describe('SESSAO-68 · figurinhas só dentro da plataforma: links assinados em lote', () => {
  it('uma página de mensagens com figurinhas = UMA ida ao armário; a mesma figurinha não pede de novo', async () => {
    const OUTRA = 'ef'.repeat(32)
    const pagina = [
      msg({ id: 1, dados: { figurinha_id: 7, sha256: SHA, animada: false } }),
      msg({ id: 2, dados: { figurinha_id: 8, sha256: OUTRA, animada: false } }),
      msg({ id: 3, dados: { figurinha_id: 7, sha256: SHA, animada: false } }),
    ]
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <ProvedorNotificacao>
          {pagina.map((m) => (
            <MensagemFigurinha key={m.id} mensagem={m} minha={false} souAdmin={false} />
          ))}
        </ProvedorNotificacao>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(screen.getAllByRole('img', { name: 'Figurinha' })).toHaveLength(3))
    expect(contagemFigurinhas.idas).toBe(1)
    expect(estado.assinaturas[0].caminhos.sort()).toEqual([`figurinhas/${SHA}.webp`, `figurinhas/${OUTRA}.webp`])
    unmount()
    // a conversa reaberta (o link guardado ainda vale): nenhuma ida a mais
    montar(pagina[0])
    expect(await screen.findByRole('img', { name: 'Figurinha' })).toBeInTheDocument()
    expect(contagemFigurinhas.idas).toBe(1)
  })

  it('enquanto o link não chega, o espaço fica reservado (nada pula)', () => {
    montar(msg({ dados: { figurinha_id: 7, sha256: SHA, animada: false } }))
    expect(screen.queryByRole('img', { name: 'Figurinha' })).toBeNull()
    expect(screen.getByRole('button', { name: /Figurinha — opções/ }).className).toMatch(/size-40/)
  })
})
