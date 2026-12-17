import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'

// a bateria inteira roda pesada (várias mesas na mesma máquina): folga nas esperas
configure({ asyncUtilTimeout: 4000 })
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { MensagemChat } from '../tipos'
import { chaveMensagens } from '../consultas'
import { CorpoAnexo } from './CorpoAnexo'
import { CorpoAudio } from './CorpoAudio'
import { zerarLinks } from './links'
import { estadoAtual, fechar } from './reprodutor'

/**
 * SESSAO-61 — as bolhas com o Supabase simulado CONTANDO as idas:
 *  - uma conversa com 30 mídias (fotos, vídeos, áudios) = UMA ida ao armário
 *    para os links (e nenhuma leitura de dados a mais);
 *  - o áudio: tocar, a velocidade lembrada, "ouvido" marcado UMA vez (só no
 *    dos outros), o microfone azul, o próximo áudio em sequência;
 *  - documento com nome, tamanho e baixar; a legenda.
 */
const conta = vi.hoisted(() => ({ assinaturas: [] as string[][], rpc: [] as { fn: string; args: unknown }[] }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async (fn: string, args: unknown) => {
      conta.rpc.push({ fn, args })
      return { data: true, error: null }
    },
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
          conta.assinaturas.push(caminhos)
          return { data: caminhos.map((c) => ({ path: c, signedUrl: `https://armario/${c}?t=1`, error: null })), error: null }
        },
        createSignedUrl: async (c: string) => ({ data: { signedUrl: `https://armario/${c}?download` }, error: null }),
      }),
    },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'eu', nome: 'Eu', nivel: 'operador', permissoes: [], foto_caminho: null } }),
}))

const ONDA = btoa(String.fromCharCode(...Array.from({ length: 64 }, (_, i) => (i * 4) % 256)))
let seq = 100
function foto(n: number): MensagemChat {
  const c = `2/ana/00000000-0000-4000-8000-${String(n).padStart(12, '0')}.webp`
  return {
    id: seq++, conversa_id: 2, autor_id: 'ana', autor_nome: 'Ana Souza', autor_foto: null, tipo: 'anexo', texto: '',
    criada_em: '2026-12-01T10:00:00Z', reacoes: [], favorita: false,
    dados: { nome: `f${n}.webp`, mime: 'image/webp', imagem: true, arquivos: [{ caminho: c, nome: `f${n}.webp`, mime: 'image/webp', tamanho: 1000, largura: 1600, altura: 900, miniatura: c.replace('.webp', '-m.webp'), thumbhash: 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG' }] },
  }
}
function audio(id: number, autor: string, ouvido = false): MensagemChat {
  return {
    id, conversa_id: 2, autor_id: autor, autor_nome: autor === 'eu' ? 'Eu' : 'Ana Souza', autor_foto: null, tipo: 'audio', texto: '',
    criada_em: '2026-12-01T10:00:00Z', reacoes: [], favorita: false, ouvido,
    dados: { caminho: `2/${autor}/00000000-0000-4000-8000-0000000${id}.webm`, mime: 'audio/webm', tamanho: 9000, duracao_s: 42, onda: ONDA },
  }
}

function montar(mensagens: MensagemChat[]) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  cliente.setQueryData(chaveMensagens('eu', 2), {
    pages: [{ mensagens: [...mensagens].reverse(), fixadas: null, min_lida: 0, ponteiro: 0 }],
    pageParams: [null],
  })
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        {mensagens.map((m) =>
          m.tipo === 'audio' ? (
            <CorpoAudio key={m.id} mensagem={m} minha={m.autor_id === 'eu'} souAdmin={false} />
          ) : (
            <CorpoAnexo key={m.id} mensagem={m} minha={m.autor_id === 'eu'} souAdmin={false} />
          ),
        )}
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  return cliente
}

beforeEach(() => {
  conta.assinaturas.length = 0
  conta.rpc.length = 0
  zerarLinks()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    this.dispatchEvent(new Event('playing'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    this.dispatchEvent(new Event('pause'))
  })
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined)
})
afterEach(() => {
  fechar()
  cleanup()
  vi.restoreAllMocks()
})

describe('uma conversa com 30 mídias', () => {
  it('= UMA ida ao armário para os links da página (e nenhuma leitura de dados a mais)', async () => {
    const lista = [...Array.from({ length: 24 }, (_, i) => foto(i)), ...Array.from({ length: 6 }, (_, i) => audio(900 + i, 'ana'))]
    montar(lista)
    await waitFor(() => expect(conta.assinaturas).toHaveLength(1))
    expect(conta.assinaturas[0]).toHaveLength(30) // 24 miniaturas + 6 áudios
    expect(conta.rpc).toHaveLength(0)
    // a proporção certa reservada antes de carregar (sem pulo): 16:9
    const ladrilho = screen.getAllByRole('button', { name: /Ver a foto f0.webp/ })[0]
    expect(ladrilho.style.aspectRatio).toMatch(/^1.77/)
    expect(ladrilho.style.backgroundImage).toContain('data:image/png') // a prévia borrada por baixo
    await waitFor(() => expect(ladrilho.querySelector('img')?.getAttribute('loading')).toBe('lazy'))
  })
})

describe('a bolha de áudio', () => {
  it('tocar o áudio dos OUTROS marca "ouvido" UMA vez, e o microfone fica azul (no cache)', async () => {
    const cliente = montar([audio(501, 'ana')])
    expect(screen.getByLabelText('Você ainda não ouviu')).toBeInTheDocument()
    await waitFor(() => expect(conta.assinaturas).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Tocar o áudio de 0:42' }))
    await waitFor(() => expect(conta.rpc.filter((r) => r.fn === 'plt_fn_chat_marcar_ouvido')).toHaveLength(1))
    expect(estadoAtual().faixa?.mensagemId).toBe(501)
    const cache = cliente.getQueryData<{ pages: { mensagens: MensagemChat[] }[] }>(chaveMensagens('eu', 2))
    expect(cache?.pages[0].mensagens[0].ouvido).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pausar o áudio' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Tocar o áudio de 0:42' }))
    expect(conta.rpc.filter((r) => r.fn === 'plt_fn_chat_marcar_ouvido')).toHaveLength(1)
  })

  it('o MEU áudio não marca ouvido; o microfone: cinza (não ouvido) e azul (ouvido)', async () => {
    montar([audio(601, 'eu', false), audio(602, 'eu', true)])
    expect(screen.getByLabelText('Ainda não ouvido')).toBeInTheDocument()
    expect(screen.getByLabelText('Ouvido')).toBeInTheDocument()
    await waitFor(() => expect(conta.assinaturas).toHaveLength(1))
    fireEvent.click(screen.getAllByRole('button', { name: 'Tocar o áudio de 0:42' })[0])
    await act(async () => undefined)
    expect(conta.rpc).toHaveLength(0)
  })

  it('velocidade 1× → 1,5× → 2× → 1×, lembrada no aparelho', async () => {
    montar([audio(701, 'ana', true)])
    await waitFor(() => expect(conta.assinaturas).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Tocar o áudio de 0:42' }))
    const vel = await screen.findByRole('button', { name: /Velocidade 1 vezes/ })
    fireEvent.click(vel)
    expect(await screen.findByRole('button', { name: /Velocidade 1,5 vezes/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Velocidade 1,5 vezes/ }))
    expect(estadoAtual().velocidade).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: /Velocidade 2 vezes/ }))
    expect(estadoAtual().velocidade).toBe(1)
  })

  it('ao acabar, toca o PRÓXIMO áudio seguido (e para no que não é áudio)', async () => {
    montar([audio(801, 'ana', true), audio(802, 'ana', true), foto(99)])
    await waitFor(() => expect(conta.assinaturas).toHaveLength(1))
    fireEvent.click(screen.getAllByRole('button', { name: 'Tocar o áudio de 0:42' })[0])
    expect(estadoAtual().faixa?.mensagemId).toBe(801)
    // o elemento de áudio do reprodutor é único e fica fora da árvore: dispara o fim por ele
    const audios = (HTMLMediaElement.prototype.play as unknown as { mock: { contexts: HTMLMediaElement[] } }).mock.contexts
    await act(async () => {
      audios[audios.length - 1].dispatchEvent(new Event('ended'))
      await new Promise((r) => setTimeout(r, 0))
    })
    await waitFor(() => expect(estadoAtual().faixa?.mensagemId).toBe(802))
    const ultimo = (HTMLMediaElement.prototype.play as unknown as { mock: { contexts: HTMLMediaElement[] } }).mock.contexts
    await act(async () => {
      ultimo[ultimo.length - 1].dispatchEvent(new Event('ended'))
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(estadoAtual().tocando).toBe(false)
    expect(estadoAtual().faixa?.mensagemId).toBe(802)
  })
})

describe('a bolha de documento', () => {
  it('revisão r1: foto de iPhone (HEIC) e vídeo MKV aparecem como DOCUMENTO (nome e baixar), não como mosaico vazio', async () => {
    const m: MensagemChat = {
      id: 3, conversa_id: 2, autor_id: 'ana', autor_nome: 'Ana', autor_foto: null, tipo: 'anexo', texto: '',
      criada_em: '2026-12-01T10:00:00Z', reacoes: [], favorita: false,
      dados: { nome: 'IMG_0001.HEIC', mime: 'image/heic', arquivos: [
        { caminho: '2/ana/00000000-0000-4000-8000-000000000031.heic', nome: 'IMG_0001.HEIC', mime: 'image/heic', tamanho: 2_000_000 },
        { caminho: '2/ana/00000000-0000-4000-8000-000000000032.mkv', nome: 'obra.mkv', mime: 'video/x-matroska', tamanho: 9_000_000 },
      ] },
    }
    montar([m])
    expect(screen.getByText('IMG_0001.HEIC')).toBeInTheDocument()
    expect(screen.getByText('obra.mkv')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar IMG_0001.HEIC' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar obra.mkv' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ver a foto|Ver o vídeo/ })).toBeNull()
  })

  it('ícone, nome, tamanho, "baixar" (o link só no clique) e a legenda', async () => {
    const doc: MensagemChat = {
      id: 1, conversa_id: 2, autor_id: 'ana', autor_nome: 'Ana', autor_foto: null, tipo: 'anexo', texto: 'Segue a *planilha*',
      criada_em: '2026-12-01T10:00:00Z', reacoes: [], favorita: false,
      dados: { nome: 'Pedidos.xlsx', mime: 'application/vnd.ms-excel', arquivos: [{ caminho: '2/ana/00000000-0000-4000-8000-000000000001.xlsx', nome: 'Pedidos.xlsx', mime: 'application/vnd.ms-excel', tamanho: 1.5 * 1024 * 1024 }] },
    }
    montar([doc])
    expect(screen.getByText('Pedidos.xlsx')).toBeInTheDocument()
    expect(screen.getByText('1,5 MB · XLSX')).toBeInTheDocument()
    expect(screen.getByText('planilha').tagName).toBe('STRONG')
    await act(async () => undefined)
    expect(conta.assinaturas).toHaveLength(0) // documento: nada de link antes do clique
    const clique = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Baixar Pedidos.xlsx' }))
    await waitFor(() => expect(clique).toHaveBeenCalled())
  })
})
