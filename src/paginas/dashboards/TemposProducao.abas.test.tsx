import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { perfilDeTeste } from '@/permissoes/perfisDeTeste'
import { supabase } from '@/lib/supabase'
import { TemposProducao } from './TemposProducao'
import { EXEMPLO_DIA } from './tempos/exemplos'

/**
 * SESSAO-98 (o dono, 28/12) — Tempos de produção ganha as abas Presença (era
 * "Tempos por pessoa") e Execuções (a lista de "Pessoas"): cada uma com a permissão
 * da tela de onde veio (some para quem não tem), lida só quando abre (Lei §3/§4), e
 * quem só tinha a presença continua chegando nela — a tela abre direto na aba dele.
 */
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: vi.fn(),
    storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
  },
}))
vi.mock('@/lib/aoVivo', () => ({ useAoVivo: vi.fn() }))
vi.mock('@/kanban/api', () => ({
  buscarSetores: vi.fn(async () => [
    { id: 6, nome: 'MONTAGEM', codigo: 'montagem', papel_no_fluxo: 'producao', ativo: true },
  ]),
}))
vi.mock('@/dashboards/tempos/GraficoMoveis', () => ({ GraficoMoveis: () => <div /> }))

const rpc = supabase.rpc as unknown as ReturnType<typeof vi.fn>
const REGISTRO = 'plt_fn_registrar_log'
/** As leituras (o registro da navegação é escrita, fogo-e-esquece, e fica de fora). */
const leituras = () => rpc.mock.calls.map((c) => c[0] as string).filter((p) => p !== REGISTRO)
const registros = () => rpc.mock.calls.filter((c) => c[0] === REGISTRO).map((c) => (c[1] as { p_rota: string }).p_rota)

const TEMPOS = ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor']
const PRESENCA_PROPRIA = ['dashboards.tempos_pessoas.ver']
const PRESENCA_TODOS = ['dashboards.tempos_pessoas.ver_todos']
const EXECUCOES = ['dashboards.pessoas.ver']

const PESSOA = {
  usuario_id: 'u-1',
  nome: 'Ana Operadora',
  foto_caminho: null,
  papel: 'operador',
  estado: 'trabalhando',
  estado_desde: '2026-12-28T12:00:00Z',
  estado_setor_id: 6,
  producao_s: 3600,
  ausente_s: 0,
  deriva_s: 0,
  por_setor: [],
  contagem_total: 1,
}
const EXECUCAO = {
  evento_inicio_id: 1,
  card_id: 9,
  pedido_numero: 13800,
  item_codigo: null,
  item_descricao: 'Mesa de canto',
  indice_unidade: null,
  total_unidades: null,
  setor_id: 6,
  setor_nome: 'MONTAGEM',
  etapa_nome: null,
  executor_nome: 'Beto Montador',
  finalizador_nome: null,
  iniciou_em: '2026-12-27T12:00:00Z',
  finalizou_em: '2026-12-27T13:00:00Z',
  em_andamento: false,
  encerramento: null,
  duracao_bruta: '01:00:00',
  duracao_util: '01:00:00',
  contagem_total: 1,
}

function Endereco() {
  const { pathname, search } = useLocation()
  return <output data-testid="endereco">{pathname + search}</output>
}

function abrirTela(endereco: string, permissoes: string[]) {
  const sessao: EstadoSessao = {
    carregando: false,
    sessao: null,
    perfil: perfilDeTeste({ id: 'u-1', nome: 'Pessoa de Teste', usuario: 'pessoa.teste', permissoes }),
    vinculos: [],
    recarregarPerfil: async () => {},
    sair: async () => {},
  }
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // a abertura do app já trouxe os setores (o menu usa a mesma chave)
  cliente.setQueryData(['setores'], [
    { id: 6, nome: 'MONTAGEM', codigo: 'montagem', papel_no_fluxo: 'producao', ativo: true },
  ])
  return render(
    <MemoryRouter initialEntries={[endereco]}>
      <QueryClientProvider client={cliente}>
        <ContextoSessao.Provider value={sessao}>
          <ProvedorNotificacao>
            <TemposProducao />
            <Endereco />
          </ProvedorNotificacao>
        </ContextoSessao.Provider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  rpc.mockReset()
  rpc.mockImplementation(async (nome: string) => {
    if (nome === 'plt_fn_tempos_pessoas') return { data: [PESSOA], error: null }
    if (nome === 'plt_fn_dash_pessoas_abertura')
      return {
        data: { de: '2026-12-21T12:00:00Z', ate: '2026-12-28T12:00:00Z', setor_id: null, pessoas: [], execucoes: [EXECUCAO], visualizacoes: [] },
        error: null,
      }
    if (nome === 'plt_fn_tempos_dia') return { data: EXEMPLO_DIA, error: null }
    if (nome === REGISTRO) return { data: null, error: null }
    return { data: null, error: { message: `Could not find the function public.${nome}` } }
  })
})

async function assentar() {
  await act(async () => {
    await new Promise((feito) => setTimeout(feito, 60))
  })
}

const nomesDasAbas = () => screen.getAllByRole('tab').map((a) => a.textContent?.trim())

describe('SESSAO-98 · Tempos de produção com Presença e Execuções', () => {
  it('quem só via "Tempos por pessoa" (o operador) abre direto na Presença, com uma leitura só', async () => {
    abrirTela('/dashboards/tempos-de-producao', PRESENCA_PROPRIA)
    expect(await screen.findByText('Ana Operadora')).toBeInTheDocument()
    expect(nomesDasAbas()).toEqual(['Presença'])
    await assentar()
    // nada da abertura dos tempos, só a porta da presença
    expect(leituras()).toEqual(['plt_fn_tempos_pessoas'])
    // os filtros dos tempos (setor, móvel) não aparecem: a presença tem o período dela
    expect(screen.queryByText('Histórico do Trello')).toBeNull()
    expect(registros()).toEqual(['/dashboards/tempos-de-producao?aba=presenca'])
  })

  it('o admin vê as abas dos tempos e as duas novas; quem não tem a permissão da aba não a vê', () => {
    abrirTela('/dashboards/tempos-de-producao?aba=periodo&setor=6', [...TEMPOS, ...PRESENCA_TODOS, ...EXECUCOES])
    expect(nomesDasAbas()).toEqual(['Dia', 'Período', 'Móveis', 'Montadores', 'Presença', 'Execuções'])
  })

  it('o líder sem o painel de pessoas não vê Execuções; sem a presença, não vê Presença', () => {
    const { unmount } = abrirTela('/dashboards/tempos-de-producao?aba=periodo&setor=6', [...TEMPOS, ...PRESENCA_TODOS])
    expect(nomesDasAbas()).not.toContain('Execuções')
    expect(nomesDasAbas()).toContain('Presença')
    unmount()
    abrirTela('/dashboards/tempos-de-producao?aba=periodo&setor=6', TEMPOS)
    expect(nomesDasAbas()).not.toContain('Presença')
    expect(nomesDasAbas()).not.toContain('Execuções')
  })

  it('a aba pedida no endereço sem a permissão cai na aba padrão da pessoa', async () => {
    abrirTela('/dashboards/tempos-de-producao?aba=execucoes', PRESENCA_PROPRIA)
    expect(await screen.findByText('Ana Operadora')).toBeInTheDocument()
    await assentar()
    expect(leituras()).toEqual(['plt_fn_tempos_pessoas'])
  })

  it('Execuções aberta pelo endereço faz só a leitura dela', async () => {
    abrirTela('/dashboards/tempos-de-producao?aba=execucoes', [...TEMPOS, ...EXECUCOES])
    expect((await screen.findAllByText('Beto Montador')).length).toBeGreaterThan(0)
    await assentar()
    expect(leituras()).toEqual(['plt_fn_dash_pessoas_abertura'])
    expect(registros()).toEqual(['/dashboards/tempos-de-producao?aba=execucoes'])
  })

  it('trocar para a Presença lê só a presença, no clique, e o endereço leva só a aba', async () => {
    abrirTela('/dashboards/tempos-de-producao?aba=dia&setor=6', [...TEMPOS, ...PRESENCA_TODOS, ...EXECUCOES])
    await waitFor(() => expect(leituras()).toContain('plt_fn_tempos_dia'))
    await assentar()
    expect(leituras()).not.toContain('plt_fn_tempos_pessoas')
    rpc.mockClear()
    fireEvent.click(screen.getByRole('tab', { name: /Presença/ }))
    expect(await screen.findByText('Ana Operadora')).toBeInTheDocument()
    await assentar()
    expect(leituras()).toEqual(['plt_fn_tempos_pessoas'])
    // o setor dos tempos não vai junto (as execuções usam `setor` para o filtro delas)
    expect(screen.getByTestId('endereco').textContent).toBe('/dashboards/tempos-de-producao?aba=presenca')
    // voltar ao Dia escreve a aba (não refaz a abertura, que escolheria a aba sozinha)
    rpc.mockClear()
    fireEvent.click(screen.getByRole('tab', { name: /Dia/ }))
    expect(screen.getByTestId('endereco').textContent).toBe('/dashboards/tempos-de-producao?aba=dia')
    await assentar()
    expect(leituras()).not.toContain('plt_fn_tempos_abertura')
  })
})
