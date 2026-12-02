import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRef, useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { EncaixeEmoji, SeletorDeReacao, TEM_SELETOR_DE_REACAO } from '../compositor/EncaixeEmoji'
import type { EnvioDoEncaixe } from '../compositor/contrato'
import type { DadosEmojis } from './dados'

/**
 * SESSAO-62 · o encaixe do emoji ligado no compositor:
 * - o 😊 abre o painel (Emojis | Figurinhas) só no clique;
 * - o emoji entra NO CURSOR (não no fim);
 * - o atalho `:joi` sugere 👍; Enter escolhe SEM enviar a mensagem;
 * - a figurinha sai pela porta única (tipo figurinha, dados {figurinha_id});
 * - abrir a aba Figurinhas = UMA leitura;
 * - o "+" das reações está ligado.
 */
// o Node novo põe um localStorage próprio por cima do jsdom: um de mentira em memória
const memoria = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (c: string) => memoria.get(c) ?? null,
  setItem: (c: string, v: string) => void memoria.set(c, v),
  removeItem: (c: string) => void memoria.delete(c),
  clear: () => memoria.clear(),
})
const estado = vi.hoisted(() => ({ chamadas: [] as { fn: string; args: Record<string, unknown> }[] }))
const SHA = 'ab'.repeat(32)

vi.mock('@/lib/supabase', () => ({
  supabase: {
    async rpc(fn: string, args: Record<string, unknown>) {
      estado.chamadas.push({ fn, args })
      if (fn === 'plt_fn_chat_figurinhas_abrir') {
        return {
          data: {
            admin: false,
            limite: 60,
            pacotes: [{ id: 9, nome: 'Domoby', empresa: true, qtd: 1, capa: SHA }],
            minhas: [{ id: 7, sha256: SHA, animada: false, favorita: true, usada_em: '2026-12-01T03:00:00Z' }],
          },
          error: null,
        }
      }
      if (fn === 'plt_fn_chat_figurinhas_do_pacote') return { data: [{ id: 8, sha256: SHA, animada: true, ordem: 1, minha: false, favorita: false }], error: null }
      return { data: null, error: { message: `não simulada: ${fn}` } }
    },
    // SESSAO-68: o armário das figurinhas é privado — links assinados em lote (contados)
    storage: {
      from: () => ({
        async createSignedUrls(caminhos: string[]) {
          estado.chamadas.push({ fn: 'links_assinados', args: { caminhos } })
          return { data: caminhos.map((c) => ({ path: c, signedUrl: `https://armazem.teste/${c}`, error: null })), error: null }
        },
      }),
    },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nome: 'Pessoa Um', papel: 'operador' }, ehLider: false, vinculos: [] }),
}))
const DADOS: DadosEmojis = {
  locale: 'pt',
  categories: [{ index: 0, label: 'Smileys e emoções' }],
  skinTones: { light: 'Pele clara', 'medium-light': 'Pele morena clara', medium: 'Pele morena', 'medium-dark': 'Pele morena escura', dark: 'Pele escura' },
  emojis: [
    { emoji: '😂', category: 0, label: 'Rosto chorando de rir', version: 0.6, tags: ['kkk'] },
    { emoji: '👍', category: 0, label: 'Polegar para cima', version: 0.6, tags: ['joia', 'beleza'] },
  ],
}
vi.mock('./dados', () => ({
  carregarEmojis: () => Promise.resolve(DADOS),
  emojisNaMemoria: () => DADOS,
  emojisJaBaixadosNoAparelho: () => true,
}))
// a grade virtualizada desenha tudo no teste (o jsdom não mede tela)
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 84,
    getVirtualItems: () => Array.from({ length: count }, (_, i) => ({ key: i, index: i, start: i * 84 })),
  }),
}))

beforeAll(async () => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  await import('./PainelEmoji')
  await import('../figurinhas/AbaFigurinhas')
})
beforeEach(() => {
  estado.chamadas.length = 0
  localStorage.clear()
  // o aparelho já baixou os emojis uma vez (senão o atalho não sugere nada)
  localStorage.setItem('chat-emojis-baixados', '1')
})

function Banco({ enviar, enviouTexto }: { enviar: (e: EnvioDoEncaixe) => Promise<void>; enviouTexto: () => void }) {
  const [texto, setTexto] = useState('')
  const campo = useRef<HTMLTextAreaElement>(null)
  return (
    <form>
      <EncaixeEmoji
        conversaId={1}
        desabilitado={false}
        textoVazio={texto === ''}
        inserirTexto={() => undefined}
        campo={campo}
        texto={texto}
        trocarTexto={(novo, cursor) => {
          setTexto(novo)
          requestAnimationFrame(() => campo.current?.setSelectionRange(cursor, cursor))
        }}
        enviar={enviar}
        avisar={() => undefined}
      />
      <textarea
        aria-label="Mensagem"
        ref={campo}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            enviouTexto()
          }
        }}
      />
    </form>
  )
}

function montar() {
  const enviar = vi.fn(async (envio: EnvioDoEncaixe) => void envio)
  const enviouTexto = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ProvedorNotificacao>
          <Banco enviar={enviar} enviouTexto={enviouTexto} />
        </ProvedorNotificacao>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { enviar, enviouTexto, campo: screen.getByRole('textbox', { name: 'Mensagem' }) as HTMLTextAreaElement }
}

describe('o encaixe do emoji', () => {
  it('o atalho :joi sugere 👍; Enter põe o emoji no lugar do atalho e NÃO envia', async () => {
    const u = userEvent.setup()
    const { campo, enviouTexto } = montar()
    await u.type(campo, 'beleza :joi')
    const lista = await screen.findByRole('listbox')
    expect(within(lista).getAllByRole('option')[0]).toHaveTextContent('👍')
    await u.keyboard('{Enter}')
    await waitFor(() => expect(campo.value).toBe('beleza 👍'))
    expect(enviouTexto).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('antes de o aparelho baixar os emojis, o atalho não sugere nada (nenhum download escondido)', async () => {
    localStorage.removeItem('chat-emojis-baixados')
    const u = userEvent.setup()
    const { campo } = montar()
    await u.type(campo, ':joi')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Esc dispensa a sugestão (e o texto fica como está)', async () => {
    const u = userEvent.setup()
    const { campo } = montar()
    await u.type(campo, ':kk')
    await screen.findByRole('listbox')
    await u.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    expect(campo.value).toBe(':kk')
  })

  it('o 😊 abre o painel só no clique; o emoji entra no CURSOR, não no fim', async () => {
    localStorage.setItem('chat-emojis-recentes:u1', JSON.stringify(['😂']))
    const u = userEvent.setup()
    const { campo } = montar()
    await u.type(campo, 'ab')
    campo.setSelectionRange(1, 1)
    expect(screen.queryByRole('dialog')).toBeNull()
    await u.click(screen.getByRole('button', { name: 'Emojis e figurinhas' }))
    const painel = await screen.findByRole('dialog', { name: 'Emojis e figurinhas' })
    expect(within(painel).getByRole('tab', { name: /Emojis/ })).toHaveAttribute('aria-selected', 'true')
    await u.click(within(painel).getByRole('button', { name: 'Recente 😂' }))
    await waitFor(() => expect(campo.value).toBe('a😂b'))
    // nenhuma ida ao servidor para os emojis (os dados são do próprio site)
    expect(estado.chamadas).toHaveLength(0)
  })

  it('a aba Figurinhas: UMA leitura ao abrir; tocar envia pela porta única (tipo figurinha); o pacote da empresa vai junto', async () => {
    const u = userEvent.setup()
    const { enviar } = montar()
    await u.click(screen.getByRole('button', { name: 'Emojis e figurinhas' }))
    const painel = await screen.findByRole('dialog', { name: 'Emojis e figurinhas' })
    await u.click(within(painel).getByRole('tab', { name: /Figurinhas/ }))
    await u.click(await within(painel).findByRole('button', { name: 'Minhas figurinhas' }))
    await u.click((await within(painel).findAllByRole('button', { name: 'Enviar a figurinha' }))[0])
    expect(enviar).toHaveBeenCalledWith({ tipo: 'figurinha', texto: '', dados: { figurinha_id: 7 } })
    // SESSAO-68: abrir a aba = a leitura + UMA ida dos links assinados (a capa e a grade juntas)
    await waitFor(() => expect(estado.chamadas.map((c) => c.fn)).toEqual(['plt_fn_chat_figurinhas_abrir', 'links_assinados']))
    // o pacote da empresa: uma leitura no clique; a figurinha leva o pacote
    await u.click(within(painel).getByRole('button', { name: 'Pacote Domoby (da empresa)' }))
    await u.click((await within(painel).findAllByRole('button', { name: 'Enviar a figurinha' }))[0])
    expect(enviar).toHaveBeenLastCalledWith({ tipo: 'figurinha', texto: '', dados: { figurinha_id: 8, pacote_id: 9 } })
    // o pacote: uma leitura no clique; a figurinha dele já tinha link (mesmo conteúdo) — nenhuma ida a mais
    expect(estado.chamadas.map((c) => c.fn)).toEqual(['plt_fn_chat_figurinhas_abrir', 'links_assinados', 'plt_fn_chat_figurinhas_do_pacote'])
    // a recente fica no aparelho
    expect(JSON.parse(localStorage.getItem('chat-figurinhas-recentes:u1') ?? '[]')[0]).toMatchObject({ id: 8, pacote_id: 9 })
  })

  it('o "+" das reações está ligado e abre o seletor no modo de reação (sem figurinhas)', async () => {
    expect(TEM_SELETOR_DE_REACAO).toBe(true)
    localStorage.setItem('chat-emojis-recentes:u1', JSON.stringify(['🙏']))
    const aoEscolher = vi.fn()
    const u = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SeletorDeReacao aoEscolher={aoEscolher} aoFechar={() => undefined} />
      </QueryClientProvider>,
    )
    const painel = await screen.findByRole('dialog', { name: 'Escolher a reação' })
    expect(within(painel).queryByRole('tab', { name: /Figurinhas/ })).toBeNull()
    await u.click(within(painel).getByRole('button', { name: 'Recente 🙏' }))
    expect(aoEscolher).toHaveBeenCalledWith('🙏')
  })
})
