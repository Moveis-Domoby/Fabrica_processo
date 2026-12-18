import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CHAVE_RECURSOS_CHAT } from '../../recursos'
import type { Room } from 'livekit-client'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoChamadas } from '../contexto'
import type { EstadoChamadas } from '../contexto'
import { BotaoGravar } from './BotaoGravar'
import JanelaGravar from './JanelaGravar'
import { SeloGravacao } from './SeloGravacao'
import { atualizarGravador, zerarEstado } from './estado'
import { trocarServicoGravacao } from './servico'
import { ErroDaFuncao } from './servico'
import type { ConfigGravacao, RespostaCodigo, ServicoGravacao, SinalGravacao } from './servico'

/**
 * SESSAO-64 — as telas da gravação com o serviço SIMULADO: a janela "Gravar
 * esta chamada?" (padrão, e-mail inválido, de fora com confirmação, de fora
 * proibido), o botão (desabilitado COM a explicação) e o selo para todos.
 */
const comecar = vi.fn()
vi.mock('./gravador', () => ({
  comecarGravacao: (...a: unknown[]) => comecar(...a),
  pararGravacao: vi.fn(),
  prepararFormato: vi.fn(),
}))

const EU = '00000000-0000-4000-8000-0000000000a1'
const salaFalsa = () =>
  ({
    on: vi.fn(),
    off: vi.fn(),
    state: 'connected',
    // SESSAO-72: "Gravar" grava vídeo se alguma câmera estiver ligada — aqui, a minha
    localParticipant: {
      publishData: vi.fn(async () => undefined),
      getTrackPublication: () => ({ isMuted: false, track: {} }),
    },
    remoteParticipants: new Map(),
  }) as unknown as Room

function servico(cfg: Partial<ConfigGravacao> = {}) {
  let ouvinte: ((s: SinalGravacao) => void) | null = null
  const s: ServicoGravacao = {
    config: vi.fn(async () => ({
      email_padrao: 'contato@domoby.com.br',
      dominio_empresa: 'domoby.com.br',
      permitir_externo: true,
      ...cfg,
    })),
    pedirCodigo: vi.fn(async (): Promise<RespostaCodigo> => ({ ok: true, espera_s: 0, janela_s: 30 })),
    conferirCodigo: vi.fn(async (): Promise<RespostaCodigo> => ({ ok: true, espera_s: 0, janela_s: 30 })),
    iniciar: vi.fn(),
    parar: vi.fn(),
    concluir: vi.fn(),
    falhar: vi.fn(),
    falharAoSair: vi.fn(),
    transporte: vi.fn(),
    ouvir: (_eu, cb) => {
      ouvinte = cb
      return () => (ouvinte = null)
    },
  }
  return { s, emitir: (x: SinalGravacao) => ouvinte?.(x) }
}

function comChamada(
  children: ReactNode,
  situacao: 'em_andamento' | 'tocando' = 'em_andamento',
  gravacaoLigada = true,
) {
  const valor = {
    eu: EU,
    chamada: { chamadaId: 7, conversaId: 3, video: true, situacao },
  } as unknown as EstadoChamadas
  // SESSAO-68: a chave "Gravação" de Configurações → Chat (vem na abertura do app)
  const qc = new QueryClient()
  qc.setQueryData(CHAVE_RECURSOS_CHAT, { chamadas: true, gravacao: gravacaoLigada, avisos: false })
  return (
    <QueryClientProvider client={qc}>
      <ProvedorNotificacao>
        <ContextoChamadas.Provider value={valor}>{children}</ContextoChamadas.Provider>
      </ProvedorNotificacao>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  zerarEstado()
  comecar.mockReset()
})
afterEach(() => vi.unstubAllGlobals())

describe('a janela "Gravar esta chamada?"', () => {
  it('pede a configuração no clique e já vem com o e-mail padrão; avisa que todos serão avisados', async () => {
    const { s } = servico()
    trocarServicoGravacao(s)
    render(
      comChamada(
        <JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />,
      ),
    )
    expect(await screen.findByDisplayValue('contato@domoby.com.br')).toBeInTheDocument()
    expect(s.config).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/Todos na chamada serão avisados/)).toBeInTheDocument()
  })

  it('e-mail inválido: explica e não começa', async () => {
    trocarServicoGravacao(servico().s)
    render(
      comChamada(
        <JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />,
      ),
    )
    const campo = await screen.findByLabelText('Enviar a gravação para')
    fireEvent.change(campo, { target: { value: 'fulano@gmail' } })
    fireEvent.click(screen.getByRole('button', { name: 'Começar a gravar' }))
    expect(await screen.findByText(/não parece um endereço válido/)).toBeInTheDocument()
    expect(comecar).not.toHaveBeenCalled()
  })

  it('SESSAO-68 · e-mail de fora: manda o código, digita, confirma e só então começa a gravar', async () => {
    const { s: sv } = servico()
    trocarServicoGravacao(sv)
    const fechar = vi.fn()
    render(comChamada(<JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={fechar} />))
    fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), {
      target: { value: ' Fulano@Gmail.com ' },
    })
    expect(screen.getByText(/Este e-mail não é da Domoby\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Começar a gravar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mandar código para este e-mail' }))
    await waitFor(() =>
      expect(sv.pedirCodigo).toHaveBeenCalledWith({ chamada_id: 7, email: 'fulano@gmail.com' }),
    )
    expect(await screen.findByText(/Mandamos um código de 6 números para fulano@gmail.com/)).toBeInTheDocument()
    const campo = screen.getByLabelText('Código que chegou no e-mail')
    expect(campo).toHaveAttribute('inputmode', 'numeric')
    expect(campo).toHaveAttribute('autocomplete', 'one-time-code')
    fireEvent.change(campo, { target: { value: '12a34 56' } })
    expect(campo).toHaveValue('123456')
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    await waitFor(() =>
      expect(sv.conferirCodigo).toHaveBeenCalledWith({ chamada_id: 7, email: 'fulano@gmail.com', codigo: '123456' }),
    )
    expect(comecar).not.toHaveBeenCalled()
    expect(await screen.findByText(/E-mail confirmado/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Começar a gravar' }))
    await waitFor(() => expect(comecar).toHaveBeenCalledTimes(1))
    expect(comecar.mock.calls[0][0]).toMatchObject({ destino: 'fulano@gmail.com', chamadaId: 7, video: true })
    expect(comecar.mock.calls[0][0]).not.toHaveProperty('confirmouExterno')
    await waitFor(() => expect(fechar).toHaveBeenCalled())
  })

  it('SESSAO-68 · código errado: diz quantas tentativas restam; vencido e esgotado pedem um código novo', async () => {
    const { s: sv } = servico()
    sv.conferirCodigo = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, motivo: 'errado', restam: 3, espera_s: 0, janela_s: 30 })
      .mockResolvedValueOnce({ ok: false, motivo: 'vencido', espera_s: 0, janela_s: 60 })
    trocarServicoGravacao(sv)
    render(comChamada(<JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />))
    fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), { target: { value: 'x@gmail.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mandar código para este e-mail' }))
    const campo = await screen.findByLabelText('Código que chegou no e-mail')
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('Digite os 6 números do código.')).toBeInTheDocument()
    fireEvent.change(campo, { target: { value: '000000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('Código errado. Restam 3 tentativas.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText(/Este código venceu/)).toBeInTheDocument()
    // vencido: volta ao "Mandar código"
    expect(screen.getByRole('button', { name: 'Mandar código para este e-mail' })).toBeInTheDocument()
    expect(comecar).not.toHaveBeenCalled()
  })

  it('SESSAO-68 · o limite: "espere" do banco vira a contagem na tela e o botão fica parado até zerar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { s: sv } = servico()
      sv.pedirCodigo = vi.fn(async () => ({ ok: false, motivo: 'espera' as const, espera_s: 3, janela_s: 60 }))
      trocarServicoGravacao(sv)
      render(comChamada(<JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />))
      fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), { target: { value: 'x@gmail.com' } })
      fireEvent.click(screen.getByRole('button', { name: 'Mandar código para este e-mail' }))
      expect(await screen.findByText('Espere 3 segundos para pedir outro código.')).toBeInTheDocument()
      const botao = await screen.findByRole('button', { name: /Mandar código \(em [123] s\)/ })
      expect(botao).toBeDisabled()
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000)
      })
      expect(await screen.findByRole('button', { name: 'Mandar código para este e-mail' })).not.toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('SESSAO-68 · o n8n não mandou o código: a mensagem humana aparece e a espera do banco vale', async () => {
    const { s: sv } = servico()
    sv.pedirCodigo = vi.fn(async () => {
      throw new ErroDaFuncao('Não deu para mandar o código agora. Tente de novo em instantes.', 503, false, 20)
    })
    trocarServicoGravacao(sv)
    render(comChamada(<JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />))
    fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), { target: { value: 'x@gmail.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mandar código para este e-mail' }))
    expect(await screen.findByText(/Não deu para mandar o código agora/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Mandar código \(em 2\d s\)/ })).toBeDisabled()
  })

  it('SESSAO-68 · e-mail da Domoby não pede código: começa direto', async () => {
    const { s: sv } = servico()
    trocarServicoGravacao(sv)
    render(comChamada(<JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />))
    fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), { target: { value: 'ana@domoby.com.br' } })
    fireEvent.click(screen.getByRole('button', { name: 'Começar a gravar' }))
    await waitFor(() => expect(comecar).toHaveBeenCalledTimes(1))
    expect(sv.pedirCodigo).not.toHaveBeenCalled()
  })

  it('o admin proibiu e-mail de fora: explica e não deixa começar', async () => {
    trocarServicoGravacao(servico({ permitir_externo: false }).s)
    render(
      comChamada(
        <JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />,
      ),
    )
    fireEvent.change(await screen.findByLabelText('Enviar a gravação para'), {
      target: { value: 'x@gmail.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Começar a gravar' }))
    expect(
      await screen.findByText(/não permite enviar gravações para e-mail de fora/),
    ).toBeInTheDocument()
    expect(comecar).not.toHaveBeenCalled()
  })

  it('a configuração não chegou (sem rede): mensagem humana e "Tentar de novo"', async () => {
    const { s } = servico()
    s.config = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue({
      email_padrao: 'contato@domoby.com.br',
      dominio_empresa: 'domoby.com.br',
      permitir_externo: true,
    })
    trocarServicoGravacao(s)
    render(
      comChamada(
        <JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />,
      ),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByDisplayValue('contato@domoby.com.br')).toBeInTheDocument()
  })

  it('a gravação não começou (n8n fora): a mensagem da função aparece e a janela segue aberta', async () => {
    trocarServicoGravacao(servico().s)
    comecar.mockRejectedValueOnce(
      new Error('Não consegui iniciar a gravação agora. A chamada continua normalmente.'),
    )
    render(
      comChamada(
        <JanelaGravar sala={salaFalsa()} chamadaId={7} video aoFechar={() => undefined} />,
      ),
    )
    await screen.findByDisplayValue('contato@domoby.com.br')
    fireEvent.click(screen.getByRole('button', { name: 'Começar a gravar' }))
    expect(await screen.findByText(/A chamada continua normalmente/)).toBeInTheDocument()
  })
})

describe('o botão "Gravar"', () => {
  const comGravador = () => {
    class Gravador {
      static isTypeSupported = (m: string) =>
        m.startsWith('video/webm') || m.startsWith('audio/webm')
    }
    vi.stubGlobal('MediaRecorder', Gravador)
    vi.stubGlobal('AudioContext', class {})
    HTMLCanvasElement.prototype.captureStream = vi.fn() as never
  }

  it('navegador que não grava: o botão aparece desabilitado e o toque explica o que fazer', async () => {
    vi.stubGlobal('MediaRecorder', undefined)
    trocarServicoGravacao(servico().s)
    render(comChamada(<BotaoGravar sala={salaFalsa()} chamadaId={7} conversaId={3} />))
    const b = screen.getByRole('button', { name: /Gravar \(indisponível/ })
    expect(b).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(b)
    expect(await screen.findByText(/Use o Chrome ou o Edge/)).toBeInTheDocument()
  })

  it('ninguém atendeu ainda: desabilitado com "Espere alguém entrar"', async () => {
    comGravador()
    trocarServicoGravacao(servico().s)
    render(comChamada(<BotaoGravar sala={salaFalsa()} chamadaId={7} conversaId={3} />, 'tocando'))
    fireEvent.click(screen.getByRole('button', { name: /indisponível/ }))
    expect(
      await screen.findByText('Espere alguém entrar na chamada para gravar.'),
    ).toBeInTheDocument()
  })

  it('SESSAO-68 · a chave "Gravação" desligada: nenhum botão de gravar', () => {
    comGravador()
    trocarServicoGravacao(servico().s)
    render(comChamada(<BotaoGravar sala={salaFalsa()} chamadaId={7} conversaId={3} />, 'em_andamento', false))
    expect(screen.queryByRole('button', { name: /Gravar/ })).toBeNull()
  })

  it('pode gravar: o toque abre a janela (que baixa só agora)', async () => {
    comGravador()
    trocarServicoGravacao(servico().s)
    render(comChamada(<BotaoGravar sala={salaFalsa()} chamadaId={7} conversaId={3} />))
    fireEvent.click(screen.getByRole('button', { name: 'Gravar esta chamada' }))
    expect(await screen.findByText('Gravar esta chamada?')).toBeInTheDocument()
  })

  it('gravando: vira "Parar gravação" com o cronômetro', () => {
    comGravador()
    trocarServicoGravacao(servico().s)
    act(() =>
      atualizarGravador({
        fase: 'gravando',
        chamadaId: 7,
        gravacaoId: 1,
        inicio: Date.now() - 65_000,
      }),
    )
    render(comChamada(<BotaoGravar sala={salaFalsa()} chamadaId={7} conversaId={3} />))
    expect(screen.getByRole('button', { name: 'Parar gravação' })).toBeInTheDocument()
    expect(screen.getByText(/01:0[45]/)).toBeInTheDocument()
  })
})

describe('o selo "● Gravando · Fulano" (para todos)', () => {
  it('chega o aviso do banco: aparece o selo e o aviso; "parou" tira; outra chamada não conta', async () => {
    const { s, emitir } = servico()
    trocarServicoGravacao(s)
    render(comChamada(<SeloGravacao sala={salaFalsa()} chamadaId={7} />))
    expect(screen.queryByText(/Gravando/)).toBeNull()
    const base = {
      gravacao_id: 9,
      chamada_id: 7,
      conversa_id: 3,
      por: 'outra-pessoa',
      por_nome: 'Bia Lima',
      video: true,
    }
    act(() => emitir({ ...base, chamada_id: 8, acao: 'comecou' }))
    expect(screen.queryByText(/Gravando/)).toBeNull()
    act(() => emitir({ ...base, acao: 'comecou' }))
    expect(screen.getByText('Gravando · Bia Lima')).toBeInTheDocument()
    expect(await screen.findByText('Bia Lima começou a gravar a chamada.')).toBeInTheDocument()
    act(() => emitir({ ...base, acao: 'parou' }))
    expect(screen.queryByText('Gravando · Bia Lima')).toBeNull()
    expect(await screen.findByText('Bia Lima parou de gravar a chamada.')).toBeInTheDocument()
  })

  it('quem grava vê o cronômetro e o andamento do envio; depois de parar, "Terminando de enviar…"', () => {
    trocarServicoGravacao(servico().s)
    act(() =>
      atualizarGravador({
        fase: 'gravando',
        chamadaId: 7,
        gravacaoId: 1,
        inicio: Date.now(),
        gravado: 130e6,
        enviado: 120 * 1024 * 1024,
      }),
    )
    const { rerender } = render(comChamada(<SeloGravacao sala={salaFalsa()} chamadaId={7} />))
    expect(screen.getByText('Gravando · você')).toBeInTheDocument()
    expect(screen.getByText(/enviado 120 MB/)).toBeInTheDocument()
    act(() => atualizarGravador({ fase: 'terminando' }))
    rerender(comChamada(<SeloGravacao sala={salaFalsa()} chamadaId={7} />))
    expect(screen.getByText('Terminando de enviar…')).toBeInTheDocument()
  })
})
