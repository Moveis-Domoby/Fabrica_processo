import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'

/**
 * SESSAO-72 (revisão r1) — a tela da chamada INTEIRA (a sala, os recursos e os
 * painéis de verdade; só a biblioteca do LiveKit é simulada), nos caminhos que
 * a revisão achou quebrados: o "+" das reações, o Espaço segurado, fixar pelo
 * quadro, a segunda apresentação e o foco da barra de reações.
 */
const lk = vi.hoisted(() => {
  class Emissor {
    ouvintes = new Map<string, Set<(...a: unknown[]) => void>>()
    on(ev: string, f: (...a: unknown[]) => void) {
      if (!this.ouvintes.has(ev)) this.ouvintes.set(ev, new Set())
      this.ouvintes.get(ev)!.add(f)
      return this
    }
    off(ev: string, f: (...a: unknown[]) => void) {
      this.ouvintes.get(ev)?.delete(f)
      return this
    }
    emit(ev: string, ...a: unknown[]) {
      for (const f of [...(this.ouvintes.get(ev) ?? [])]) f(...a)
    }
  }
  const faixa = (sid: string) => ({ sid, attach: () => undefined, detach: () => undefined })
  class Pessoa extends Emissor {
    identity: string
    name: string
    isSpeaking = false
    connectionQuality = 'excellent'
    isMicrophoneEnabled = false
    isCameraEnabled = false
    isScreenShareEnabled = false
    audioTrackPublications = new Map()
    videoTrackPublications = new Map()
    trackPublications = new Map()
    publicacoes = new Map<string, unknown>()
    constructor(identity: string, name: string) {
      super()
      this.identity = identity
      this.name = name
    }
    getTrackPublication(fonte: string) {
      return this.publicacoes.get(fonte)
    }
  }
  const atual = { sala: null as unknown as Sala, demora: 0 }
  class Sala extends Emissor {
    state = 'connected'
    canPlaybackAudio = true
    enviados: Array<{ r: Record<string, unknown>; para?: string[] }> = []
    localParticipant: Pessoa & Record<string, unknown>
    remoteParticipants = new Map<string, Pessoa>([
      ['bia', new Pessoa('bia', 'Bia')],
      ['caio', new Pessoa('caio', 'Caio')],
    ])
    constructor() {
      super()
      const eu = new Pessoa('eu', 'Ana') as Pessoa & Record<string, unknown>
      this.localParticipant = eu
      eu.setMicrophoneEnabled = async (sim: boolean) => {
        if (atual.demora) await new Promise((r) => setTimeout(r, atual.demora))
        eu.isMicrophoneEnabled = sim
      }
      eu.setCameraEnabled = async () => undefined
      eu.setScreenShareEnabled = async (sim: boolean) => this.tela(sim)
      eu.publishData = async (d: Uint8Array, o?: { destinationIdentities?: string[] }) => {
        this.enviados.push({ r: JSON.parse(new TextDecoder().decode(d)), para: o?.destinationIdentities })
      }
      atual.sala = this
    }
    /** Liga/desliga a minha tela — também é o que o "Parar" do NAVEGADOR provoca. */
    tela(sim: boolean) {
      const eu = this.localParticipant
      const pub = { source: 'screen_share', isMuted: false, track: faixa('TR_tela') }
      eu.isScreenShareEnabled = sim
      if (sim) eu.publicacoes.set('screen_share', pub)
      else eu.publicacoes.delete('screen_share')
      this.emit(sim ? 'LocalTrackPublished' : 'LocalTrackUnpublished', pub, eu)
    }
    connect = async () => undefined
    disconnect = async () => undefined
    getActiveDevice = () => undefined
    static getLocalDevices = async () => []
  }
  return { atual, Sala }
})
vi.mock('livekit-client', () => ({
  AudioPresets: { speech: {} },
  ConnectionQuality: { Excellent: 'excellent', Good: 'good', Poor: 'poor', Lost: 'lost' },
  ConnectionState: { Disconnected: 'disconnected' },
  DisconnectReason: {},
  MediaDeviceFailure: { getFailure: () => null },
  ParticipantEvent: { ConnectionQualityChanged: 'q' },
  Room: lk.Sala,
  RoomEvent: new Proxy({}, { get: (_a, n) => String(n) }),
  Track: { Kind: { Video: 'video', Audio: 'audio' }, Source: { Camera: 'camera', Microphone: 'microphone', ScreenShare: 'screen_share' } },
  VideoPresets: { h180: {}, h360: {}, h720: {} },
  setLogLevel: () => undefined,
}))
vi.mock('@/lib/supabase', () => ({ supabase: { channel: () => ({}), rpc: async () => ({ data: null, error: null }) } }))
vi.mock('./gravacao/registrar', () => ({}))
vi.mock('./som', () => ({ tocar: () => () => undefined, avisoSonoro: vi.fn(), soltarAvisosSonoros: vi.fn() }))
const EMOJIS = vi.hoisted(() => ({
  locale: 'pt',
  categories: [{ index: 0, label: 'Smileys e emoções' }],
  skinTones: { light: 'a', 'medium-light': 'b', medium: 'c', 'medium-dark': 'd', dark: 'e' },
  emojis: [{ emoji: '🥳', category: 0, label: 'Rosto de festa', version: 11, tags: ['festa'] }],
}))
vi.mock('../emojis/dados', () => ({
  carregarEmojis: () => Promise.resolve(EMOJIS),
  emojisNaMemoria: () => EMOJIS,
  emojisJaBaixadosNoAparelho: () => true,
}))

import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoChamadas } from './contexto'
import type { EstadoChamadas, NaChamada } from './contexto'
import TelaChamada from './TelaChamada'

const CHAMADA: NaChamada = {
  chamadaId: 7,
  conversaId: 3,
  tipoConversa: 'canal',
  titulo: 'Montagem',
  foto: null,
  video: false,
  souQuemLigou: true,
  situacao: 'em_andamento',
  atendidaEm: Date.now(),
  conexao: { servidor: 'ws://x', credencial: 'y' },
  minimizada: false,
  comCamera: false,
}
const cliente = new QueryClient()
const encerrar = vi.fn()
const arvore = (mudar: Partial<NaChamada> = {}) => (
  <QueryClientProvider client={cliente}>
    <MemoryRouter>
      <ProvedorNotificacao>
        <ContextoChamadas.Provider
          value={{ eu: 'eu', chamada: { ...CHAMADA, ...mudar }, emEspera: null, souTablet: false, minimizar: vi.fn(), encerrar } as unknown as EstadoChamadas}
        >
          <TelaChamada />
        </ContextoChamadas.Provider>
      </ProvedorNotificacao>
    </MemoryRouter>
  </QueryClientProvider>
)
async function montar() {
  const r = render(arvore())
  await waitFor(() => expect(lk.atual.sala.localParticipant.isMicrophoneEnabled).toBe(true))
  return { ...r, sala: lk.atual.sala, eu: lk.atual.sala.localParticipant }
}
const passar = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))))
const espaco = { code: 'Space', key: ' ' }

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getDisplayMedia: () => undefined } })
})
beforeEach(() => {
  lk.atual.demora = 0
  encerrar.mockClear()
})
afterEach(cleanup)

describe('o "+" das reações (o seletor completo de verdade)', () => {
  it('abre, deixa buscar, e o emoji escolhido vai para a sala — a chamada continua de pé', async () => {
    const { sala } = await montar()
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Reagir' }))
    await u.click(screen.getByRole('button', { name: 'Mais emojis' }))
    const painel = await screen.findByRole('dialog', { name: 'Escolher a reação' }, { timeout: 15_000 })
    const busca = within(painel).getByRole('searchbox')
    await u.click(busca)
    await u.type(busca, 'fes')
    await passar(1200) // o cronômetro redesenha a tela no meio da busca
    expect(document.activeElement).toBe(busca)
    await u.click(await within(painel).findByText('🥳'))
    expect(sala.enviados.map((e) => e.r)).toContainEqual({ t: 'reacao', e: '🥳' })
    expect(screen.queryByRole('dialog', { name: 'Escolher a reação' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Chamada: Montagem' })).toBeTruthy()
  }, 30_000)
})

describe('a barra de reações', () => {
  it('o foco fica onde a pessoa pôs (o cronômetro não o puxa de volta); o botão Reagir fecha', async () => {
    await montar()
    const u = userEvent.setup()
    const reagir = screen.getByRole('button', { name: 'Reagir' })
    await u.click(reagir)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Reagir com 👍' }))
    await passar(20) // o "clique fora" já está ouvindo
    const susto = screen.getByRole('button', { name: 'Reagir com 😮' })
    act(() => susto.focus())
    await passar(1200)
    expect(document.activeElement).toBe(susto)
    await u.click(reagir)
    expect(screen.queryByRole('dialog', { name: 'Reagir' })).toBeNull()
    await u.click(reagir)
    await passar(20)
    await u.click(document.body)
    expect(screen.queryByRole('dialog', { name: 'Reagir' })).toBeNull()
  })
})

describe('o Espaço segurado nunca deixa o microfone aberto', () => {
  async function noMudo() {
    const r = await montar()
    fireEvent.click(screen.getByRole('button', { name: 'Microfone' }))
    await waitFor(() => expect(r.eu.isMicrophoneEnabled).toBe(false))
    return r
  }
  it('segura = liga, solta = desliga — mesmo com o foco no botão do microfone recém-clicado', async () => {
    const { eu } = await noMudo()
    const botao = screen.getByRole('button', { name: 'Microfone' })
    fireEvent.pointerDown(botao)
    botao.focus()
    expect(fireEvent.keyDown(botao, espaco)).toBe(false) // não "aperta" o botão
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(true))
    fireEvent.keyUp(botao, espaco)
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(false))
  })
  it('quem chegou no botão pelo Tab aperta o botão (o Espaço é dele)', async () => {
    const { eu } = await noMudo()
    const botao = screen.getByRole('button', { name: 'Microfone' })
    fireEvent.keyDown(document.body, { key: 'Tab', code: 'Tab' })
    botao.focus()
    expect(fireEvent.keyDown(botao, espaco)).toBe(true)
    await passar(10)
    expect(eu.isMicrophoneEnabled).toBe(false)
  })
  it('caso A: o administrador silencia enquanto segura; ao soltar, continua no mudo', async () => {
    const { eu } = await noMudo()
    fireEvent.keyDown(document.body, espaco)
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(true))
    eu.isMicrophoneEnabled = false // o servidor silenciou
    fireEvent.keyUp(document.body, espaco)
    await passar(20)
    expect(eu.isMicrophoneEnabled).toBe(false)
  })
  it('caso B: minimiza a chamada com o Espaço apertado; volta ao mudo', async () => {
    const { eu, rerender } = await noMudo()
    fireEvent.keyDown(document.body, espaco)
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(true))
    rerender(arvore({ minimizada: true }))
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(false))
    fireEvent.keyUp(document.body, espaco)
    await passar(20)
    expect(eu.isMicrophoneEnabled).toBe(false)
  })
  it('toque muito rápido (solta antes de o aparelho ligar): termina no mudo', async () => {
    const { eu } = await noMudo()
    lk.atual.demora = 30
    for (let i = 0; i < 3; i++) {
      fireEvent.keyDown(document.body, espaco)
      fireEvent.keyUp(document.body, espaco)
    }
    await passar(300)
    expect(eu.isMicrophoneEnabled).toBe(false)
  })
})

describe('revisão r2 · o Espaço não aperta o botão em que a pessoa não chegou pelo Tab', () => {
  /** Segura o Espaço como um teclado de verdade: o 1º aperto, as repetições e soltar. O navegador só "clica" se nada foi barrado. */
  function segurarNoFoco() {
    const alvo = document.activeElement as HTMLElement
    const passou = [fireEvent.keyDown(alvo, espaco)]
    for (let i = 0; i < 5; i++) passou.push(fireEvent.keyDown(document.activeElement!, { ...espaco, repeat: true }))
    passou.push(fireEvent.keyUp(document.activeElement!, espaco))
    if (passou.some(Boolean)) alvo.click()
    return passou
  }
  const BARROU_TUDO = Array(7).fill(false)

  it('ao entrar (microfone ligado, foco no "Sair"): nem o aperto nem as repetições encerram; o microfone segue ligado', async () => {
    const { eu } = await montar()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sair da chamada' }))
    expect(segurarNoFoco()).toEqual(BARROU_TUDO)
    await passar(20)
    expect(encerrar).not.toHaveBeenCalled()
    expect(eu.isMicrophoneEnabled).toBe(true)
  })
  it('minimizou, voltou e ligou o microfone com Ctrl+D: o Espaço não encerra', async () => {
    const { eu, rerender } = await montar()
    fireEvent.keyDown(document.body, { key: 'd', code: 'KeyD', ctrlKey: true })
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(false))
    rerender(arvore({ minimizada: true }))
    rerender(arvore())
    fireEvent.keyDown(document.body, { key: 'd', code: 'KeyD', ctrlKey: true })
    await waitFor(() => expect(eu.isMicrophoneEnabled).toBe(true))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sair da chamada' }))
    expect(segurarNoFoco()).toEqual(BARROU_TUDO)
    expect(encerrar).not.toHaveBeenCalled()
  })
  it('clicou em Tela com o mouse (o foco fica nele): a apresentação continua', async () => {
    const { eu } = await montar()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Mostrar a minha tela' }))
    await waitFor(() => expect(eu.isScreenShareEnabled).toBe(true))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Parar de mostrar a minha tela' }))
    expect(segurarNoFoco()).toEqual(BARROU_TUDO)
    await passar(20)
    expect(eu.isScreenShareEnabled).toBe(true)
  })
  it('segurando desde antes de a chamada abrir (só chegam repetições): barra, e não mexe no microfone', async () => {
    const { eu } = await montar()
    expect(fireEvent.keyDown(document.activeElement!, { ...espaco, repeat: true })).toBe(false)
    expect(fireEvent.keyUp(document.activeElement!, espaco)).toBe(false)
    expect(encerrar).not.toHaveBeenCalled()
    expect(eu.isMicrophoneEnabled).toBe(true)
  })
  it('ainda conectando (foco no "Cancelar"): o Espaço não cancela', () => {
    render(arvore({ conexao: null }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }))
    expect(segurarNoFoco()).toEqual(BARROU_TUDO)
    expect(encerrar).not.toHaveBeenCalled()
  })
  it('pelo Tab, com o microfone ligado: o Espaço aperta o botão; o Enter aperta sempre', async () => {
    await montar()
    const u = userEvent.setup()
    const sair = screen.getByRole('button', { name: 'Sair da chamada' })
    await u.keyboard('{Enter}') // sem Tab
    expect(encerrar).toHaveBeenCalledTimes(1)
    await u.tab({ shift: true })
    await u.tab()
    expect(document.activeElement).toBe(sair)
    await u.keyboard('[Space]')
    expect(encerrar).toHaveBeenCalledTimes(2)
  })
  it('numa janela (a ajuda) o Espaço aperta o botão dela', async () => {
    await montar()
    fireEvent.keyDown(document.body, { key: '?', code: 'Slash', shiftKey: true })
    const janela = await screen.findByRole('dialog', { name: 'Atalhos e recursos da chamada' })
    const fechar = within(janela).getAllByRole('button')[0]
    fechar.focus()
    expect(fireEvent.keyDown(fechar, espaco)).toBe(true)
  })
})

describe('fixar pelo quadro', () => {
  it('o botão do quadro fixa e desafixa; a posição não briga com a área de toque', async () => {
    await montar()
    const fixar = screen.getByRole('button', { name: 'Fixar Bia em destaque (só para você)' })
    // `toque-seguro` é `position: relative`: junto com `absolute`, o botão saía do quadro
    expect(fixar.classList.contains('absolute')).toBe(false)
    expect(fixar.parentElement!.classList.contains('absolute')).toBe(true)
    fireEvent.click(fixar)
    const faixa = screen.getByRole('list', { name: 'Outras pessoas na chamada' })
    expect(within(faixa).queryByText('Bia')).toBeNull() // a Bia está no palco
    fireEvent.click(screen.getByRole('button', { name: 'Desafixar Bia' }))
    expect(screen.queryByRole('list', { name: 'Outras pessoas na chamada' })).toBeNull()
  })
})

describe('duas apresentações seguidas', () => {
  const caminhos: Array<[string, (sala: InstanceType<typeof lk.Sala>) => void]> = [
    ['o botão da barra', () => fireEvent.click(screen.getByRole('button', { name: 'Parar de mostrar a minha tela' }))],
    ['o "Parar" do navegador', (sala) => act(() => sala.tela(false))],
    [
      'o "Parar" do quadradinho',
      () => {
        fireEvent.click(screen.getByRole('button', { name: 'Voltar para a chamada' }))
        fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
      },
    ],
  ]
  it.each(caminhos)('parar por %s: a segunda começa no quadradinho, com os rabiscos fechados (e a sala avisada)', async (_n, parar) => {
    const { sala, container } = await montar()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar a minha tela' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver grande' }))
    fireEvent.click(screen.getByRole('button', { name: 'Permitir rabiscos' }))
    expect(sala.enviados.at(-1)!.r).toEqual({ t: 'rabiscos', on: true })
    parar(sala)
    await waitFor(() => expect(sala.enviados.at(-1)!.r).toEqual({ t: 'rabiscos', on: false }))
    expect(sala.enviados.filter((e) => e.r.t === 'rabiscos')).toHaveLength(2)

    fireEvent.click(await screen.findByRole('button', { name: 'Mostrar a minha tela' }))
    const verGrande = await screen.findByRole('button', { name: 'Ver grande' })
    expect(container.querySelector('[data-palco-tela]')).toBeNull()
    expect(screen.queryByText('Rabiscos liberados')).toBeNull()
    fireEvent.click(verGrande)
    expect(screen.getByRole('button', { name: 'Permitir rabiscos' }).getAttribute('aria-pressed')).toBe('false')
    // a barra tem o espaço dela: não fica por cima da imagem
    expect(container.querySelector('[data-barra-palco]')!.className).not.toMatch(/absolute/)
  })
})
