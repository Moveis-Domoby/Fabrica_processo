import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { AbaPresenca } from './AbaPresenca'
import { tempoPessoaDetalhe } from '@/dashboards/api'

/**
 * SESSAO-36 (D-146 resposta 12): a dashboard de tempos por pessoa — um
 * scorecard por pessoa (produção · ausente · fora de setor) e o detalhe só no
 * clique (Lei §3). Quem vê o quê é gate da porta; a tela só desenha.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/lib/aoVivo', () => ({ useAoVivo: () => ({ conectado: true }) }))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({
    carregando: false,
    perfil: { id: 'u-lider', nome: 'Lia Líder', nivel: 'gestor', permissoes: ['dashboards.tempos_pessoas.ver_todos'] },
  }),
}))
vi.mock('@/dashboards/api', async (original) => {
  const real = await original<typeof import('@/dashboards/api')>()
  return {
    ...real,
    temposPessoas: vi.fn(async () => [
      {
        usuario_id: 'u-1',
        nome: 'Ana Operadora',
        foto_caminho: null,
        nivel: 'operador', permissoes: [],
        estado: 'trabalhando',
        estado_desde: '2026-10-18T12:00:00Z',
        estado_setor_id: 2,
        producao_s: 3600,
        ausente_s: 600,
        deriva_s: 0,
        por_setor: [
          {
            setor_id: 2,
            nome: 'SECC',
            producao_s: 3600,
            ausente_s: 600,
            cards: [
              {
                card_id: 9,
                rotulo: 'Mesa de canto',
                segundos: 3600,
                pausado_s: 600,
                em_andamento: false,
                auxiliar: false,
                motivos: ['Falta de material'],
              },
            ],
          },
        ],
        contagem_total: 2,
      },
      {
        usuario_id: 'u-2',
        nome: 'Beto Operador',
        foto_caminho: null,
        nivel: 'operador', permissoes: [],
        estado: 'deriva',
        estado_desde: '2026-10-18T13:00:00Z',
        estado_setor_id: null,
        producao_s: 0,
        ausente_s: 0,
        deriva_s: 1800,
        por_setor: [],
        contagem_total: 2,
      },
      {
        // SESSAO-38: parada por motivo especial — o líder vê o "não conta" à parte
        usuario_id: 'u-3',
        nome: 'Caio Montador',
        foto_caminho: null,
        nivel: 'operador', permissoes: [],
        estado: 'ausente',
        estado_desde: '2026-10-18T14:00:00Z',
        estado_setor_id: 5,
        producao_s: 1200,
        ausente_s: 0,
        deriva_s: 0,
        especial_s: 1800,
        estado_especial: true,
        por_setor: [
          {
            setor_id: 5,
            nome: 'MONTAGEM',
            producao_s: 1200,
            ausente_s: 0,
            especial_s: 1800,
            cards: [
              {
                card_id: 11,
                rotulo: 'Rack baixo',
                segundos: 1200,
                pausado_s: 1800,
                em_andamento: true,
                auxiliar: false,
                motivos: ['Máquina quebrou'],
                especial_s: 1800,
                motivos_especiais: ['Máquina quebrou'],
              },
            ],
          },
        ],
        contagem_total: 3,
      },
    ]),
    tempoPessoaDetalhe: vi.fn(async () => ({
      usuario: { id: 'u-1', nome: 'Ana Operadora', foto_caminho: null, nivel: 'operador', permissoes: [] },
      estado: { estado: 'trabalhando', desde: '2026-10-18T12:00:00Z', setor_id: 2 },
      dias: [{ dia: '2026-10-18', producao_s: 3600, ausente_s: 600, deriva_s: 0 }],
      aberto: [],
      por_setor: [{ setor_id: 2, nome: 'SECC', producao_s: 3600, ausente_s: 0 }],
      execucoes: [
        {
          card_id: 77,
          setor_id: 2,
          etapa_id: null,
          setor: 'SECC',
          iniciou_em: '2026-10-18T12:00:00Z',
          finalizou_em: null,
          em_andamento: true,
          segundos: 3600,
          pausado_s: 0,
          motivos: [],
          rotulo: 'Mesa Lille (1/2)',
        },
      ],
      auxilios: [],
    })),
  }
})

function desenhar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // A tela agora tem a setinha de voltar no cabeçalho (ajuste de 06/11) — ela
  // precisa do roteador.
  return render(
    <MemoryRouter>
      <QueryClientProvider client={cliente}>
        <AbaPresenca />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('Tempos de produção › Presença (era Tempos por pessoa — SESSAO-36, SESSAO-98)', () => {
  it('desenha um scorecard por pessoa, com o estado e os três tempos', async () => {
    desenhar()
    expect(await screen.findByText('Ana Operadora')).toBeInTheDocument()
    expect(screen.getByText('Beto Operador')).toBeInTheDocument()
    // estado com texto, nunca só cor (M-12)
    expect(screen.getByText('Trabalhando')).toBeInTheDocument()
    expect(screen.getAllByText('Fora de setor').length).toBeGreaterThan(0)
    // a produção por setor aparece resumida no cartão
    expect(screen.getByText('SECC')).toBeInTheDocument()
    // SESSAO-37: o card abre produção × ausente do setor e os móveis com o parado
    expect(screen.getByText(/produção 1h/)).toBeInTheDocument()
    expect(screen.getByText(/Mesa de canto.*parado 10min.*Falta de material/)).toBeInTheDocument()
  })

  it('SESSAO-38: o parado por motivo especial aparece à parte, marcado "não conta"', async () => {
    desenhar()
    expect(await screen.findByText('Caio Montador')).toBeInTheDocument()
    expect(screen.getByText('Parado · não conta')).toBeInTheDocument()
    expect(screen.getByText(/Parado por motivo especial \(não conta\): 30min/)).toBeInTheDocument()
    expect(screen.getByText(/produção 20min · não conta 30min/)).toBeInTheDocument()
    expect(
      screen.getByText(
        /Rack baixo.*parado 30min \(não conta 30min\).*Máquina quebrou \(não conta\)/,
      ),
    ).toBeInTheDocument()
    // quem não tem parada especial não ganha nada a mais
    expect(screen.queryByText(/Mesa de canto.*não conta/)).not.toBeInTheDocument()
  })

  it('o detalhe da pessoa só é pedido no clique (Lei §3)', async () => {
    desenhar()
    const cartao = await screen.findByText('Ana Operadora')
    expect(tempoPessoaDetalhe).not.toHaveBeenCalled()
    fireEvent.click(cartao)
    await waitFor(() => expect(tempoPessoaDetalhe).toHaveBeenCalledTimes(1))
    expect(await screen.findByText(/Mesa Lille/)).toBeInTheDocument()
    expect(screen.getByText(/Dia a dia/)).toBeInTheDocument()
  })
})
