import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { MensagemChat } from '../tipos'
import { CorpoAnexo } from './CorpoAnexo'
import { contagem, zerarLinks } from './links'

configure({ asyncUtilTimeout: 6000 })

/**
 * SESSAO-69 (o incidente de 03/12: a imagem ficava num quadro escuro com o ↻
 * e o "baixar" dizia "tente de novo em instantes"):
 *  - o espaço da foto nasce na PROPORÇÃO de verdade, com teto e piso, e com a
 *    prévia borrada por baixo — nunca um quadro preto;
 *  - o link falhou uma vez: tenta de novo sozinho, UMA vez; falhou de novo: "Não
 *    deu para abrir esta imagem" + "Tentar de novo", que pede outra vez e mostra;
 *  - baixar mantém o nome ORIGINAL do arquivo.
 */
const armario = vi.hoisted(() => ({ falhar: 0, pedidos: [] as string[][], baixar: [] as { c: string; nome: unknown }[] }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async () => ({ data: true, error: null }),
    channel: () => {
      const api = { topic: 'x', on: () => api, subscribe: () => api, send: async () => 'ok' }
      return api
    },
    removeChannel: async () => 'ok',
    getChannels: () => [],
    auth: { getSession: async () => ({ data: { session: null } }) },
    storage: {
      from: () => ({
        createSignedUrls: async (caminhos: string[]) => {
          armario.pedidos.push(caminhos)
          if (armario.falhar > 0) {
            armario.falhar -= 1
            return { data: null, error: { message: 'Object not found' } }
          }
          return { data: caminhos.map((c) => ({ path: c, signedUrl: `https://armario/${c}?t=1`, error: null })), error: null }
        },
        createSignedUrl: async (c: string, _s: number, op: { download?: unknown }) => {
          armario.baixar.push({ c, nome: op?.download })
          return { data: { signedUrl: `https://armario/${c}?download=${encodeURIComponent(String(op?.download))}` }, error: null }
        },
      }),
    },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'eu', nome: 'Eu', nivel: 'operador', permissoes: [], foto_caminho: null } }),
}))

const CAMINHO = '2/ana/00000000-0000-4000-8000-000000000001.png'
function mensagem(dados: Record<string, unknown>): MensagemChat {
  return {
    id: 1, conversa_id: 2, autor_id: 'ana', autor_nome: 'Ana Souza', autor_foto: null, tipo: 'anexo', texto: '',
    criada_em: '2026-12-03T05:56:00Z', reacoes: [], favorita: false, dados,
  } as unknown as MensagemChat
}
function print(extra: Record<string, unknown> = {}) {
  return mensagem({
    nome: 'Captura de tela 2026-12-03.png', mime: 'image/png', imagem: true,
    arquivos: [{ caminho: CAMINHO, nome: 'Captura de tela 2026-12-03.png', mime: 'image/png', tamanho: 200_000, largura: 1920, altura: 1080, thumbhash: 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG', ...extra }],
  })
}
function montar(m: MensagemChat) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        <CorpoAnexo mensagem={m} minha={false} souAdmin={false} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  zerarLinks()
  armario.falhar = 0
  armario.pedidos = []
  armario.baixar = []
})

describe('a imagem da conversa (SESSAO-69)', () => {
  it('reserva o espaço na proporção de verdade, com a prévia borrada (sem quadro preto)', async () => {
    montar(print())
    const foto = await screen.findByRole('button', { name: /Ver a foto Captura de tela/ })
    expect(foto.style.aspectRatio.replace(' / 1', '')).toBe('1.778')
    expect(foto.style.backgroundImage).toMatch(/^url\("?data:image\/png/)
    expect(foto.className).not.toMatch(/bg-black/)
  })

  it('a proporção tem teto e piso (nem tira fina, nem poste)', () => {
    const { unmount } = montar(print({ largura: 5000, altura: 300 }))
    expect(screen.getByRole('button', { name: /Ver a foto/ }).style.aspectRatio.replace(' / 1', '')).toBe('1.778')
    unmount()
    montar(print({ largura: 300, altura: 5000 }))
    expect(screen.getByRole('button', { name: /Ver a foto/ }).style.aspectRatio.replace(' / 1', '')).toBe('0.563')
  })

  it('falhou uma vez: tenta de novo sozinho e aparece (uma tentativa a mais, não um relógio)', async () => {
    armario.falhar = 1
    const { container } = montar(print())
    await waitFor(() => expect(container.querySelector('img')).not.toBeNull())
    expect(armario.pedidos.length).toBe(2)
    expect(screen.queryByText('Não deu para abrir esta imagem')).toBeNull()
  })

  it('falhou duas vezes: "Não deu para abrir esta imagem" + "Tentar de novo" (que funciona)', async () => {
    armario.falhar = 2
    const { container } = montar(print())
    expect(await screen.findByText('Não deu para abrir esta imagem')).toBeInTheDocument()
    expect(armario.pedidos.length).toBe(2)
    // e não fica pedindo sozinho para sempre
    await new Promise((r) => setTimeout(r, 1800))
    expect(armario.pedidos.length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(container.querySelector('img')).not.toBeNull())
    expect(screen.queryByText('Não deu para abrir esta imagem')).toBeNull()
    expect(contagem.idas).toBe(3)
  })

  it('baixar mantém o nome original do arquivo', async () => {
    const pdf = mensagem({
      nome: 'Orçamento Guarda-roupa 6 portas (rev 2).pdf', mime: 'application/pdf', documento: true,
      arquivos: [{ caminho: '2/ana/00000000-0000-4000-8000-000000000002.pdf', nome: 'Orçamento Guarda-roupa 6 portas (rev 2).pdf', mime: 'application/pdf', tamanho: 90_000, documento: true }],
    })
    const cliques: { href: string; download: string }[] = []
    const original = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      cliques.push({ href: this.href, download: this.download })
    }
    try {
      montar(pdf)
      fireEvent.click(screen.getByRole('button', { name: /Baixar Orçamento Guarda-roupa/ }))
      await waitFor(() => expect(cliques.length).toBe(1))
    } finally {
      HTMLAnchorElement.prototype.click = original
    }
    expect(armario.baixar[0].nome).toBe('Orçamento Guarda-roupa 6 portas (rev 2).pdf')
    expect(cliques[0].download).toBe('Orçamento Guarda-roupa 6 portas (rev 2).pdf')
    expect(decodeURIComponent(cliques[0].href)).toContain('download=Orçamento Guarda-roupa 6 portas (rev 2).pdf')
  })
})
