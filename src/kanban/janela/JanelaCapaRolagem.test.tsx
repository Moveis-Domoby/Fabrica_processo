import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { AnexoDoCard, JanelaDoCard as Dados } from './api'

/**
 * SESSAO-73b: a faixa da capa é o 1º item da coluna que rola (vai embora
 * rolando, nada fica escondido embaixo dela) e toda prévia que abre o arquivo
 * tem o destaque do mouse e do teclado.
 */
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async () => ({ data: null, error: null }),
    storage: {
      from: () => ({
        createSignedUrls: async (caminhos: string[]) => ({
          data: caminhos.map((path) => ({ path, signedUrl: `https://armario/${path}`, error: null })),
          error: null,
        }),
      }),
    },
  },
}))
vi.mock('@/perfil/api', () => ({ urlDaFoto: () => null }))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  // SESSAO-76c: escolher a capa é uma permissão própria
  useSessao: () => ({ perfil: { id: 'u-1', papel: 'operador', nivel: null, permissoes: ['producao.card.capa'] }, ehLider: false }),
}))
vi.mock('@/chat/canais', () => ({ ouvirCanal: () => () => undefined }))

let dados: Dados
vi.mock('./api', async (original) => {
  const real = await original<typeof import('./api')>()
  return { ...real, abrirJanela: async () => dados }
})

const anexo = (id: number, nome: string, mime: string): AnexoDoCard => ({
  id, tipo: 'foto', caminho: `9/${nome}`, nome_arquivo: nome, mime, tamanho: 2048, duracao_s: null, enviado_por: 'u1',
  enviado_por_nome: 'Fulana', enviado_em: '2026-12-08T22:07:00Z', removido_em: null, removido_por_nome: null,
  miniatura: null, thumbhash: null, largura: null, altura: null, pode_tirar: true,
})

function janela(): Dados {
  return {
    card: {
      id: 901, tipo: 'avulso', titulo: 'Card de teste', pedido_id: null, produto_tiny_id: null, card_pai_id: null,
      item_seq: null, item_codigo: null, item_descricao: null, indice_unidade: null, total_unidades: null,
      setor_atual_id: 4, etapa_atual_id: 20, desde: null, executor_atual_id: null, responsavel_id: null,
      delegado_em: null, qualidade_atual: null, concluido_em: null, pausado_em: null, liberado_completo_em: null,
      capa: {
        anexo_id: 1, previa: 'imagem', caminho: '9/foto.jpg', nome: 'foto.jpg', mime: 'image/jpeg',
        thumbhash: null, largura: 800, altura: 600,
      },
    },
    arquivado_em: null,
    criado_em: '2026-12-08T20:00:00Z',
    setor: { id: 4, nome: 'SECC', codigo: 'secc', papel_no_fluxo: 'producao' },
    etapa: { id: 20, nome: 'A CORTAR', eh_fila: true },
    execucao: null,
    auxilios: [],
    pessoas: {},
    pedido: null,
    prazo: null,
    campos: [],
    etiquetas: [],
    anexos: [anexo(1, 'foto.jpg', 'image/jpeg'), anexo(2, 'planta.pdf', 'application/pdf')],
    anexos_total: 2,
    permissoes: {
      editar: false, editar_nome: false, concluir: false, anexar: true, ver_removidos: false,
      pausar: false, retomar: false, auxiliar: false, sair_auxilio: false,
    },
  } as unknown as Dados
}

async function abrir() {
  const { JanelaDoCard } = await import('./JanelaDoCard')
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProvedorNotificacao>
        <MemoryRouter>
          <JanelaDoCard cardId={901} aoFechar={() => undefined} />
        </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  return screen.findByRole('region', { name: 'Capa do card' })
}

describe('a capa na janela do card (SESSAO-73b)', () => {
  it('a faixa é o 1º item da coluna que rola, e a Atividade fica ao lado (não embaixo dela)', async () => {
    dados = janela()
    const faixa = await abrir()
    const rolagem = document.querySelector('[data-rolagem-do-card]') as HTMLElement
    expect(rolagem.className).toMatch(/lg:overflow-y-auto/)
    expect(rolagem.firstElementChild).toBe(faixa)
    const atividade = screen.getByRole('complementary', { name: 'Atividade do card' })
    expect(atividade.parentElement).toBe(rolagem.parentElement)
    expect(atividade.contains(faixa)).toBe(false)
  })

  it('a faixa e as miniaturas dos anexos têm o destaque de abrir; "trocar a capa" o de escolher', async () => {
    dados = janela()
    const faixa = await abrir()
    const botaoDaFaixa = faixa.querySelector('button') as HTMLButtonElement
    expect(botaoDaFaixa.className).toMatch(/group\/previa/)
    expect(botaoDaFaixa.querySelector('[data-destaque="abrir"] [data-veu-da-previa]')).not.toBeNull()
    for (const nome of ['Abrir foto.jpg', 'Abrir planta.pdf']) {
      const botoes = screen.getAllByRole('button', { name: nome })
      for (const b of botoes) {
        expect(b.className).toMatch(/group\/previa/)
        expect(b.querySelector('[data-destaque="abrir"]')).not.toBeNull()
      }
    }
    fireEvent.click(screen.getByRole('button', { name: 'Capa' }))
    const opcoes = (await screen.findByRole('dialog', { name: 'Capa do card' })).querySelectorAll('li button')
    expect(opcoes).toHaveLength(2)
    for (const o of opcoes) {
      expect(o.className).toMatch(/group\/previa/)
      expect(o.querySelector('[data-destaque="escolher"]')).not.toBeNull()
    }
  })
})
