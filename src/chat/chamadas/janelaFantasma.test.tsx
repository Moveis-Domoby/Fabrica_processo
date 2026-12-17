import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { CHAVE_RECURSOS_CHAT } from '../recursos'
import { acertarRelogio } from '../canais'
import { ProvedorChamadas } from './ProvedorChamadas'
import { BotoesChamada } from './BotoesChamada'
import type { ServicoChamadas } from './servico'
import type { LinhaHistorico, SinalChamada } from './tipos'

/**
 * SESSAO-85 — a janela "está ligando" que voltava sozinha (15–16/12).
 *
 * Os testes antigos entregavam um aviso por vez — e passavam. Aqui os avisos
 * chegam NO MESMO INSTANTE (um `act` só), como na reprise do canal depois de
 * uma queda de internet: os 11 avisos reais do João Lucas em 15/12.
 */
const som = vi.hoisted(() => ({ tocou: 0 }))
vi.mock('./som', () => ({
  tocar: () => {
    som.tocou++
    return () => undefined
  },
}))

const EU = 'u-joao'
const GUI = 'u-guilherme'

function ComRecursos({ children }: { children: ReactNode }) {
  const [cliente] = useState(() => new QueryClient())
  cliente.setQueryData(CHAVE_RECURSOS_CHAT, { chamadas: true, gravacao: false, avisos: false })
  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
}

function TelaFalsa() {
  return <div data-testid="tela-chamada" />
}

async function montar(ultima: () => Promise<LinhaHistorico | null> = async () => null) {
  let emitir: (s: SinalChamada) => void = () => undefined
  const conferencias = { n: 0 }
  const pedidos: unknown[] = []
  const servico: ServicoChamadas = {
    pedir: (async (p: unknown) => {
      pedidos.push(p)
      return {}
    }) as ServicoChamadas['pedir'],
    ouvir: (_eu, f) => {
      emitir = f
      return () => undefined
    },
    ultimaChamada: () => {
      conferencias.n++
      return ultima()
    },
  }
  const sessao = { perfil: { id: EU, nome: 'João Lucas', nivel: 'operador', permissoes: [], conta_tablet: false } } as unknown as EstadoSessao
  const ui = render(
    <ContextoSessao.Provider value={sessao}>
      <ComRecursos>
        <ProvedorNotificacao>
          <MemoryRouter initialEntries={['/inicio/meu-painel']}>
            <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
              <BotoesChamada conversa={{ conversa_id: 9, tipo: 'particular', titulo: 'Guilherme', foto_caminho: null, pode_ligar: true }} />
            </ProvedorChamadas>
          </MemoryRouter>
        </ProvedorNotificacao>
      </ComRecursos>
    </ContextoSessao.Provider>,
  )
  await act(async () => {
    await vi.dynamicImportSettled()
  })
  /** Vários avisos no MESMO instante (uma rajada). */
  const rajada = (lista: SinalChamada[]) =>
    act(() => {
      for (const s of lista) emitir(s)
    })
  const esperar = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
      await vi.dynamicImportSettled()
    })
  return { ui, rajada, esperar, conferencias, pedidos }
}

const base = { conversa_id: 9, video: true, de_id: GUI, de_nome: 'Guilherme', de_foto: null, tipo_conversa: 'particular' }
const sinal = (chamada_id: number, acao: SinalChamada['acao'], situacao: SinalChamada['situacao'], extra: Partial<SinalChamada> = {}): SinalChamada => ({
  ...base,
  chamada_id,
  acao,
  situacao,
  ...extra,
})

/** Os 11 avisos do canal do João Lucas em 15/12 (ligações 3, 4 e 5), na ordem. */
const ONZE_DE_15_12 = (reprise: boolean): SinalChamada[] =>
  [
    sinal(3, 'tocar', 'tocando'),
    sinal(3, 'recusou', 'tocando', { por: EU }),
    sinal(3, 'encerrar', 'recusada'),
    sinal(4, 'tocar', 'tocando'),
    sinal(4, 'atendida', 'em_andamento', { por: EU, aparelho: 'aba-do-joao-em-15-12' }),
    sinal(4, 'saiu', 'em_andamento', { por: GUI }),
    sinal(4, 'encerrar', 'encerrada'),
    sinal(5, 'tocar', 'tocando'),
    sinal(5, 'atendida', 'em_andamento', { por: EU, aparelho: 'aba-do-joao-em-15-12' }),
    sinal(5, 'saiu', 'em_andamento', { por: GUI }),
    sinal(5, 'encerrar', 'encerrada'),
  ].map((s) => ({ ...s, reprise }))

const linha = (chamada_id: number, situacao: LinhaHistorico['situacao'], idadeMs: number, minha: LinhaHistorico['minha_resposta'] = 'tocando'): LinhaHistorico => ({
  chamada_id,
  conversa_id: 9,
  video: true,
  situacao,
  iniciada_por: GUI,
  iniciada_nome: 'Guilherme',
  criada_em: new Date(Date.now() - idadeMs).toISOString(),
  atendida_em: null,
  encerrada_em: null,
  duracao_s: null,
  minha_resposta: minha,
})

const janela = () => screen.queryByRole('alertdialog')

describe('SESSAO-85 · a janela só toca de verdade', () => {
  // a janela é um pedaço próprio: carregado antes, para "nenhuma janela" não
  // passar só porque o pedaço ainda não tinha chegado
  beforeAll(async () => {
    await import('./JanelaRecebendo')
    await import('./ProvedorLigado')
  })
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    som.tocou = 0
    acertarRelogio(Date.now()) // a hora do servidor = a deste computador, nos testes
  })
  afterEach(() => vi.useRealTimers())

  it('os 11 avisos de 15/12 de REPRISE, no mesmo instante: nenhuma janela, nenhum som, nenhum aviso de canto, nenhuma ida ao banco', async () => {
    const t = await montar()
    await t.rajada(ONZE_DE_15_12(true))
    await t.esperar(1_000)
    expect(janela()).toBeNull()
    expect(som.tocou).toBe(0)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByText(/Chamada perdida/)).toBeNull()
    expect(screen.queryByText(/outro aparelho/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull()
    expect(t.conferencias.n).toBe(0) // todo "tocar" tinha o seu "encerrar"
  })

  it('a mesma rajada ao vivo (sem a marca de reprise): a janela NÃO fica aberta no fim', async () => {
    const t = await montar()
    await t.rajada(ONZE_DE_15_12(false))
    await t.esperar(1_000)
    expect(janela()).toBeNull()
  })

  it('derrubar e voltar a conexão 5 vezes depois de ligações encerradas: a janela não aparece nenhuma vez', async () => {
    const t = await montar()
    for (let i = 0; i < 5; i++) {
      await t.rajada(ONZE_DE_15_12(true))
      await t.esperar(500)
      expect(janela()).toBeNull()
    }
    expect(som.tocou).toBe(0)
  })

  it('ligação que acabou não toca mais: "tocar" repetido de uma ligação encerrada nesta aba é ignorado', async () => {
    const t = await montar()
    await t.rajada([sinal(6, 'tocar', 'tocando')])
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await t.rajada([sinal(6, 'encerrar', 'cancelada')])
    expect(janela()).toBeNull()
    await t.rajada([sinal(6, 'tocar', 'tocando')])
    await t.esperar(500)
    expect(janela()).toBeNull()
  })

  it('reconexão com a ligação tocando há 10 s: o banco confirma, a janela abre e toca só o que falta (35 s)', async () => {
    const t = await montar(async () => linha(7, 'tocando', 10_000))
    await t.rajada([sinal(7, 'tocar', 'tocando', { reprise: true })])
    expect(janela()).toBeNull() // reprise nunca abre direto
    await t.esperar(400)
    expect(t.conferencias.n).toBe(1)
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Guilherme')
    await t.esperar(34_000)
    expect(janela()).not.toBeNull()
    await t.esperar(1_500)
    expect(janela()).toBeNull()
  })

  it('reconexão com a ligação tocando há mais de 45 s: não abre', async () => {
    const t = await montar(async () => linha(7, 'tocando', 46_000))
    await t.rajada([sinal(7, 'tocar', 'tocando', { reprise: true })])
    await t.esperar(1_000)
    expect(t.conferencias.n).toBe(1)
    expect(janela()).toBeNull()
  })

  it('o banco diz que a ligação já acabou, ou que eu já respondi: não abre', async () => {
    const a = await montar(async () => linha(7, 'perdida', 5_000, 'perdeu'))
    await a.rajada([sinal(7, 'tocar', 'tocando', { reprise: true })])
    await a.esperar(1_000)
    expect(janela()).toBeNull()
    a.ui.unmount()
    const b = await montar(async () => linha(7, 'tocando', 5_000, 'recusou'))
    await b.rajada([sinal(7, 'tocar', 'tocando', { reprise: true })])
    await b.esperar(1_000)
    expect(janela()).toBeNull()
  })

  it('o banco sem responder na conferência: não abre e não quebra a tela', async () => {
    const t = await montar(() => Promise.reject(new Error('fora do ar')))
    await t.rajada([sinal(7, 'tocar', 'tocando', { reprise: true })])
    await t.esperar(1_000)
    expect(t.conferencias.n).toBe(1)
    expect(janela()).toBeNull()
    expect(screen.getByRole('button', { name: 'Chamada de vídeo' })).toBeInTheDocument()
  })

  it('várias ligações na reprise: UMA ida ao banco só, e a janela só da que ainda toca', async () => {
    const t = await montar(async () => linha(8, 'tocando', 3_000))
    await t.rajada([
      sinal(6, 'tocar', 'tocando', { reprise: true }),
      sinal(8, 'tocar', 'tocando', { reprise: true }),
    ])
    await t.esperar(1_000)
    expect(t.conferencias.n).toBe(1)
    const j = await screen.findByRole('alertdialog')
    expect(j).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Recusar' }))
    expect(t.pedidos).toEqual([{ acao: 'recusar', chamada_id: 8 }])
  })

  it('"Entrar na chamada" nunca aparece para ligação encerrada (nem de reprise sem confirmar)', async () => {
    const t = await montar(async () => linha(9, 'encerrada', 60_000, 'atendeu'))
    await t.rajada([sinal(9, 'atendida', 'em_andamento', { por: GUI, reprise: true })])
    expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull()
    await t.esperar(1_000)
    expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull()
  })

  it('a perdida que chega por reprise com a janela aberta fecha SEM aviso de canto', async () => {
    const t = await montar()
    await t.rajada([sinal(7, 'tocar', 'tocando')])
    await screen.findByRole('alertdialog')
    await t.rajada([sinal(7, 'encerrar', 'perdida', { reprise: true })])
    expect(janela()).toBeNull()
    await t.esperar(100)
    expect(screen.queryByText(/Chamada perdida/)).toBeNull()
  })

  it('ligação normal continua igual: tocar ao vivo abre na hora e o fim ao vivo avisa "Chamada perdida"', async () => {
    const t = await montar()
    await t.rajada([sinal(7, 'tocar', 'tocando')])
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(som.tocou).toBe(1)
    await t.rajada([sinal(7, 'encerrar', 'perdida')])
    expect(janela()).toBeNull()
    expect(await screen.findByText('Chamada perdida de Guilherme.')).toBeInTheDocument()
  })
})
