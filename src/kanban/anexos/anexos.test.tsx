import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { Card, CapaDoCard } from '../tipos'
import type { AnexoDoCard } from '../janela/api'

const assinar = vi.fn(async (caminhos: string[]) => ({
  data: caminhos.map((path) => ({ path, signedUrl: `https://armario/${path}`, error: null })),
  error: null,
}))
const upload = vi.fn(async (caminho: string) => ({ data: { path: caminho }, error: null as { message: string } | null }))
const baldes: string[] = []
const rpc = vi.fn(async (nome: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }> => {
  void args
  if (nome === 'plt_fn_regua_tempo') return { data: null, error: null }
  return { data: nome === 'plt_fn_anexos' ? lista : 77, error: null }
})
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (n: string, a: Record<string, unknown>) => rpc(n, a),
    storage: {
      from: (balde: string) => {
        baldes.push(balde)
        return { createSignedUrls: assinar, upload }
      },
    },
  },
}))
vi.mock('@/perfil/api', () => ({ urlDaFoto: () => null }))

import { CartaoUnidade } from '../componentes/CartaoUnidade'
import { anexarAoCard } from '../janela/api'
import { contagemDosAnexos, zerarLinksDosAnexos } from './links'
import { caminhoDaMiniatura } from './miniatura'
import { aceitaCapa, caminhoDaPrevia, previaDoMime, rotuloDoTipo } from './previa'
import VisualizadorDeAnexos from './VisualizadorDeAnexos'

const capa = (n: number, mais: Partial<CapaDoCard> = {}): CapaDoCard => ({
  anexo_id: n,
  previa: 'imagem',
  caminho: `${n}/mini/foto.jpg.webp`,
  nome: `foto ${n}.jpg`,
  mime: 'image/jpeg',
  thumbhash: 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG',
  largura: 800,
  altura: 600,
  ...mais,
})
const card = (id: number, mais: Partial<Card> = {}): Card =>
  ({
    id, tipo: 'avulso', titulo: `Card ${id}`, pedido_id: null, item_seq: null, item_descricao: null, indice_unidade: null,
    total_unidades: null, setor_atual_id: 7, etapa_atual_id: 1, desde: null, executor_atual_id: null, pausado_em: null,
    qualidade_atual: null, concluido_em: null, capa: capa(id), ...mais,
  }) as unknown as Card
const anexo = (id: number, nome: string, mime: string, mais: Partial<AnexoDoCard> = {}): AnexoDoCard => ({
  id, tipo: 'foto', caminho: `9/${nome}`, nome_arquivo: nome, mime, tamanho: 2048, duracao_s: null, enviado_por: 'u1',
  enviado_por_nome: 'Fulana', enviado_em: '2026-12-08T22:07:00Z', removido_em: null, removido_por_nome: null,
  miniatura: null, thumbhash: null, largura: null, altura: null, pode_tirar: true, ...mais,
})
let lista: AnexoDoCard[] = []

function Envolto({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProvedorNotificacao>{children}</ProvedorNotificacao>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  zerarLinksDosAnexos()
  baldes.length = 0
  for (const f of [assinar, upload, rpc]) f.mockClear()
})

describe('as regras da prévia (as mesmas do banco)', () => {
  it('o tipo pelo arquivo: o que o navegador não mostra é "arquivo"', () => {
    expect(['image/png', 'application/pdf', 'audio/webm', 'image/heic', 'application/msword'].map(previaDoMime)).toEqual([
      'imagem', 'pdf', 'audio', 'arquivo', 'arquivo',
    ])
    expect(rotuloDoTipo('Lista.docx', 'arquivo')).toBe('DOCX')
    expect(rotuloDoTipo('sem-extensao', 'arquivo')).toBe('ARQUIVO')
  })
  it('a miniatura; sem ela o original só se for imagem', () => {
    expect(caminhoDaPrevia({ mime: 'application/pdf', caminho: '9/a.pdf', miniatura: null })).toBeNull()
    expect(caminhoDaPrevia({ mime: 'image/png', caminho: '9/a.png', miniatura: null })).toBe('9/a.png')
    expect(caminhoDaMiniatura('9/abc-planta.pdf')).toBe('9/mini/abc-planta.pdf.webp')
  })
  it('nunca no PCP: card de pedido, setor de entrada ou ainda sem setor', () => {
    expect(aceitaCapa('avulso', 'producao')).toBe(true)
    expect(aceitaCapa('unidade', 'terminal')).toBe(true)
    expect(aceitaCapa('avulso', 'entrada')).toBe(false)
    expect(aceitaCapa('avulso', undefined)).toBe(false)
    expect(aceitaCapa('pedido', 'producao')).toBe(false)
  })
})

describe('a capa no card do quadro', () => {
  it('40 capas do mesmo desenho saem em UMA ida ao armário dos cards', async () => {
    render(<>{Array.from({ length: 40 }, (_, i) => <CartaoUnidade key={i} card={card(i + 1)} agora={0} aoAbrirCapa={() => undefined} />)}</>, { wrapper: Envolto })
    await waitFor(() => expect(document.querySelectorAll('img[src^="https://armario/"]').length).toBe(40))
    expect(contagemDosAnexos.idas).toBe(1)
    expect(assinar.mock.calls[0][0]).toHaveLength(40)
    expect(new Set(baldes)).toEqual(new Set(['plt-anexos']))
  })
  it('tocar abre o arquivo e não o card; Enter e Espaço não chegam ao arrasto', () => {
    const [aoAbrirCapa, aoAbrir, teclaFora] = [vi.fn(), vi.fn(), vi.fn()]
    render(
      <div onKeyDown={teclaFora}>
        <CartaoUnidade card={card(1)} agora={0} aoAbrir={aoAbrir} aoAbrirCapa={aoAbrirCapa} />
      </div>,
      { wrapper: Envolto },
    )
    const botao = screen.getByRole('button', { name: 'Abrir foto 1.jpg' })
    fireEvent.click(botao)
    fireEvent.keyDown(botao, { key: 'Enter' })
    fireEvent.keyDown(botao, { key: ' ' })
    expect(aoAbrirCapa).toHaveBeenCalledTimes(1)
    expect(aoAbrir).not.toHaveBeenCalled()
    expect(teclaFora).not.toHaveBeenCalled()
  })
  it('SESSAO-73b: o destaque do mouse e do teclado na capa; a cópia que voa no arrasto não tem', () => {
    render(
      <>
        <CartaoUnidade card={card(1)} agora={0} aoAbrirCapa={() => undefined} />
        <CartaoUnidade card={card(2)} agora={0} aoAbrirCapa={() => undefined} arrastando />
      </>,
      { wrapper: Envolto },
    )
    const botao = screen.getByRole('button', { name: 'Abrir foto 1.jpg' })
    // o padrão: o botão é o gatilho; o hover só com mouse, o foco do teclado, e
    // com movimento reduzido nada cresce
    expect(botao.className).toMatch(/group\/previa/)
    expect(botao.className).toMatch(/cursor-pointer/)
    const previa = botao.querySelector('[data-destaque="abrir"]') as HTMLElement
    expect(previa.querySelector('[data-veu-da-previa]')?.className).toMatch(
      /group-hover\/previa:bg-grafite-950\/25.*group-focus-visible\/previa:bg-grafite-950\/25/,
    )
    expect(previa.querySelector('[data-veu-da-previa] svg')).not.toBeNull()
    for (const img of previa.querySelectorAll('img'))
      expect(img.className).toMatch(/motion-safe:group-hover\/previa:scale-\[1\.03\]/)
    const voando = screen.getByRole('button', { name: 'Abrir foto 2.jpg' })
    expect(voando.querySelector('[data-destaque]')).toBeNull()
    expect(voando.querySelector('[data-veu-da-previa]')).toBeNull()
  })
  it('sem prévia: o quadro com o tipo e o nome, sem ida ao armário', () => {
    render(<CartaoUnidade card={card(1, { capa: capa(1, { previa: 'arquivo', caminho: null, nome: 'Lista.docx', thumbhash: null }) })} agora={0} />, { wrapper: Envolto })
    expect(screen.getByText('DOCX')).toBeInTheDocument()
    expect(screen.getByText('Lista.docx')).toBeInTheDocument()
    expect(contagemDosAnexos.idas).toBe(0)
  })
  it('sem capa, card de pedido ou setor de entrada: nada no topo', () => {
    render(
      <>
        <CartaoUnidade card={card(1, { capa: undefined })} agora={0} aoAbrirCapa={() => undefined} />
        <CartaoUnidade card={card(2, { tipo: 'pedido' })} agora={0} aoAbrirCapa={() => undefined} />
        <CartaoUnidade card={card(3)} agora={0} aoAbrirCapa={() => undefined} semCapa />
      </>,
      { wrapper: Envolto },
    )
    expect(screen.queryByRole('button', { name: /^Abrir foto/ })).toBeNull()
  })
})

describe('o visualizador', () => {
  const abrir = (mais: Partial<Parameters<typeof VisualizadorDeAnexos>[0]> = {}) => {
    const aoFechar = vi.fn()
    render(<VisualizadorDeAnexos cardId={9} anexoId={1} podeMudarCapa aoFechar={aoFechar} {...mais} />, { wrapper: Envolto })
    return aoFechar
  }
  beforeEach(() => {
    lista = [anexo(3, 'voz.webm', 'audio/webm'), anexo(2, 'lista.docx', 'application/msword'), anexo(1, 'foto.jpg', 'image/jpeg')]
  })
  it('do quadro: 1 leitura, abre no anexo tocado, ← passa, e áudio não oferece capa', async () => {
    abrir({ capa: capa(1) })
    expect(await screen.findByText('3 de 3')).toBeInTheDocument()
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Remover capa' })).toBeInTheDocument()
    expect(screen.getByText(/por Fulana · 2 kB/)).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'ArrowLeft' })
    expect(screen.getByRole('heading', { name: 'lista.docx' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tornar capa' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'ArrowLeft' })
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /capa/ })).toBeNull()
  })
  it('da janela: nenhuma leitura (os anexos já vieram)', async () => {
    abrir({ anexos: lista, total: 3 })
    await screen.findByText('3 de 3')
    expect(rpc).not.toHaveBeenCalled()
  })
  it('tornar e remover a capa; tirar pede confirmação', async () => {
    abrir({ anexos: lista, total: 3, anexoId: 2, capa: capa(1) })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Tornar capa' })))
    expect(rpc).toHaveBeenCalledWith('plt_fn_card_capa', { p_card_id: 9, p_anexo_id: 2, p_operador_id: null })
    fireEvent.click(screen.getByRole('button', { name: 'Tirar' }))
    expect(rpc).toHaveBeenCalledTimes(1)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Tirar' })))
    expect(rpc).toHaveBeenLastCalledWith('plt_fn_anexo_remover', { p_anexo_id: 2, p_operador_id: null })
  })
  it('no PCP não há botão de capa; no tablet só se vê', () => {
    abrir({ anexos: lista, total: 3, podeMudarCapa: false })
    expect(screen.queryByRole('button', { name: /capa/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Tirar' })).toBeInTheDocument()
  })
  it('no tablet: abrir e baixar, sem capa nem tirar', () => {
    abrir({ anexos: lista, total: 3, somenteVer: true })
    expect(screen.getByRole('button', { name: 'Baixar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /capa|Tirar/ })).toBeNull()
  })
  it('Esc fecha', () => {
    const aoFechar = abrir({ anexos: lista, total: 3 })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(aoFechar).toHaveBeenCalled()
  })
})

describe('o envio', () => {
  it('a miniatura que não dá para fazer não impede o anexo (aqui não há canvas)', async () => {
    const id = await anexarAoCard(9, new File(['x'], 'foto.gif', { type: 'image/gif' }))
    expect(id).toBe(77)
    expect(upload).toHaveBeenCalledTimes(1)
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_card_id: 9, p_miniatura: null, p_thumbhash: null })
  })
})
