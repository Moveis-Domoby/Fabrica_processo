import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'

// a bateria inteira roda pesada (várias mesas na mesma máquina): folga nas esperas
configure({ asyncUtilTimeout: 4000 })
import { ProvedorNotificacao } from '@/componentes/ui'
import { EncaixeAudio } from '../compositor/EncaixeAudio'
import type { PropsEncaixe } from '../compositor/contrato'

/**
 * SESSAO-61 — o MICROFONE no compositor, com um gravador simulado (o jsdom
 * não tem microfone): clique no computador, segurar/soltar/deslizar/travar no
 * celular, o toque simples, o áudio curto, a permissão negada, o navegador sem
 * gravador — e, em TODOS os caminhos, o microfone solto no fim.
 */
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nome: 'Pessoa Um', nivel: 'operador', permissoes: [], foto_caminho: null } }),
}))
vi.mock('./armario', () => ({
  EnvioCancelado: class extends Error {},
  subir: async () => undefined,
  assinar: async () => new Map(),
  apagar: async () => undefined,
  linkDeBaixar: async () => '',
}))

const mic = vi.hoisted(() => ({ trilhas: [] as { stop: ReturnType<typeof vi.fn> }[], negar: '' as string, agora: 0 }))

class GravadorFalso {
  static isTypeSupported = (t: string) => t.startsWith('audio/webm')
  state: 'inactive' | 'recording' | 'paused' = 'inactive'
  mimeType: string
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  private ouvintes: ((e: { data: Blob }) => void)[] = []
  constructor(_f: unknown, o: { mimeType: string }) {
    this.mimeType = o.mimeType
  }
  start() {
    this.state = 'recording'
  }
  pause() {
    this.state = 'paused'
  }
  resume() {
    this.state = 'recording'
  }
  requestData() {
    const e = { data: new Blob(['abc'], { type: 'audio/webm' }) }
    this.ondataavailable?.(e)
    this.ouvintes.forEach((o) => o(e))
  }
  addEventListener(_t: string, o: (e: { data: Blob }) => void) {
    this.ouvintes.push(o)
  }
  removeEventListener() {}
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['opus'.repeat(50)], { type: 'audio/webm' }) })
    this.onstop?.()
  }
}

function props(extra: Partial<PropsEncaixe> = {}): PropsEncaixe {
  return {
    conversaId: 7,
    desabilitado: false,
    textoVazio: true,
    inserirTexto: vi.fn(),
    campo: { current: null },
    texto: '',
    trocarTexto: vi.fn(),
    enviar: vi.fn(async () => undefined),
    avisar: vi.fn(),
    ...extra,
  }
}

function montar(p = props()) {
  render(
    <ProvedorNotificacao>
      <form className="relative">
        <EncaixeAudio {...p} />
      </form>
    </ProvedorNotificacao>,
  )
  return p
}

const botao = () => screen.getByRole('button', { name: /Gravar áudio|Gravando áudio/ })
const microfoneSolto = () => mic.trilhas.length > 0 && mic.trilhas.every((t) => t.stop.mock.calls.length > 0)

beforeEach(() => {
  mic.trilhas = []
  mic.negar = ''
  mic.agora = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => mic.agora)
  vi.stubGlobal('MediaRecorder', GravadorFalso)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn(async () => {
        if (mic.negar) throw Object.assign(new Error('não'), { name: mic.negar })
        const t = { stop: vi.fn() }
        mic.trilhas.push(t)
        return { getTracks: () => [t] }
      }),
    },
  })
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:gravado')
  globalThis.URL.revokeObjectURL = vi.fn()
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('computador: clique', () => {
  it('clique grava; pausar mostra Ouvir e Continuar; a lixeira descarta e SOLTA o microfone', async () => {
    const p = montar()
    fireEvent.click(botao())
    expect(await screen.findByRole('button', { name: 'Pausar a gravação' })).toBeInTheDocument()
    expect(p.avisar).toHaveBeenCalledWith('gravando_audio')
    expect(screen.queryByRole('button', { name: 'Ouvir o que foi gravado' })).toBeNull() // só depois de pausar
    fireEvent.click(screen.getByRole('button', { name: 'Pausar a gravação' }))
    expect(await screen.findByRole('button', { name: 'Ouvir o que foi gravado' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar gravando' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir o que foi gravado' }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled())
    // retomar depois de ouvir: continua o MESMO áudio (o microfone não foi pedido de novo)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar gravando' }))
    expect(await screen.findByRole('button', { name: 'Pausar a gravação' })).toBeInTheDocument()
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Descartar o áudio' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Pausar a gravação' })).toBeNull())
    expect(microfoneSolto()).toBe(true)
    expect(p.enviar).not.toHaveBeenCalled()
    expect(p.avisar).toHaveBeenLastCalledWith('parou')
  })

  it('Enviar no meio da gravação manda direto (sem ouvir), com a bolha local e o preparar', async () => {
    const p = montar()
    fireEvent.click(botao())
    await screen.findByRole('button', { name: 'Pausar a gravação' })
    mic.agora += 4200
    fireEvent.click(screen.getByRole('button', { name: 'Enviar o áudio' }))
    await waitFor(() => expect(p.enviar).toHaveBeenCalledTimes(1))
    const envio = (p.enviar as ReturnType<typeof vi.fn>).mock.calls[0][0]
    expect(envio).toMatchObject({ tipo: 'audio', texto: '' })
    expect(envio.dados).toMatchObject({ mime: 'audio/webm', duracao_s: 4.2, local_url: 'blob:gravado' })
    expect(envio.dados.onda).toMatch(/^[A-Za-z0-9+/]{86}==$/)
    expect(typeof envio.preparar).toBe('function')
    expect(microfoneSolto()).toBe(true)
  })
})

describe('celular: segurar, soltar, deslizar, travar', () => {
  const apertar = (x = 300, y = 600) => fireEvent.pointerDown(botao(), { pointerType: 'touch', pointerId: 1, clientX: x, clientY: y })
  const mover = (x: number, y: number) => fireEvent.pointerMove(botao(), { pointerType: 'touch', pointerId: 1, clientX: x, clientY: y })
  const soltar = () => fireEvent.pointerUp(botao(), { pointerType: 'touch', pointerId: 1 })

  it('segurar grava e SOLTAR envia direto (sem ouvir)', async () => {
    const p = montar()
    apertar()
    expect(await screen.findByText(/deslize para cancelar/)).toBeInTheDocument()
    mic.agora += 2500
    soltar()
    await waitFor(() => expect(p.enviar).toHaveBeenCalledTimes(1))
    expect((p.enviar as ReturnType<typeof vi.fn>).mock.calls[0][0].dados.duracao_s).toBe(2.5)
    expect(microfoneSolto()).toBe(true)
  })

  it('deslizar para a ESQUERDA cancela (nada é enviado, microfone solto)', async () => {
    const p = montar()
    apertar()
    await screen.findByText(/deslize para cancelar/)
    mic.agora += 1500
    act(() => {
      mover(260, 600)
    })
    act(() => {
      mover(150, 605)
    })
    await waitFor(() => expect(screen.queryByText(/deslize para cancelar/)).toBeNull())
    expect(p.enviar).not.toHaveBeenCalled()
    expect(microfoneSolto()).toBe(true)
  })

  it('deslizar para CIMA trava: solta a mão e continua gravando, com Pausar/Lixeira/Enviar', async () => {
    const p = montar()
    apertar()
    await screen.findByText(/deslize para cancelar/)
    act(() => {
      mover(300, 480)
    })
    expect(await screen.findByRole('button', { name: 'Pausar a gravação' })).toBeInTheDocument()
    soltar()
    expect(p.enviar).not.toHaveBeenCalled()
    expect(mic.trilhas[0].stop).not.toHaveBeenCalled()
    mic.agora += 3000
    fireEvent.click(screen.getByRole('button', { name: 'Enviar o áudio' }))
    await waitFor(() => expect(p.enviar).toHaveBeenCalledTimes(1))
  })

  it('TOQUE simples abre o modo travado (para quem não acerta o gesto)', async () => {
    const p = montar()
    apertar()
    await screen.findByText(/deslize para cancelar/)
    mic.agora += 120
    soltar()
    expect(await screen.findByRole('button', { name: 'Pausar a gravação' })).toBeInTheDocument()
    expect(p.enviar).not.toHaveBeenCalled()
  })

  it('soltar com menos de 1 s: descarta e avisa "segure para gravar"', async () => {
    const p = montar()
    apertar()
    await screen.findByText(/deslize para cancelar/)
    act(() => {
      mover(300, 595) // mexeu um pouco: não é toque
    })
    act(() => {
      mover(290, 590)
    })
    mic.agora += 600
    soltar()
    expect(await screen.findByText('Áudio curto demais')).toBeInTheDocument()
    expect(p.enviar).not.toHaveBeenCalled()
    expect(microfoneSolto()).toBe(true)
  })
})

describe('permissões e navegador', () => {
  it('microfone negado: explica o caminho para liberar no navegador', async () => {
    mic.negar = 'NotAllowedError'
    montar()
    fireEvent.click(botao())
    expect(await screen.findByText('O microfone está bloqueado')).toBeInTheDocument()
    expect(screen.getByText(/clique no cadeado ao lado do endereço/)).toBeInTheDocument()
  })
  it('navegador sem gravador: diz qual usar (texto e arquivos seguem funcionando)', async () => {
    vi.stubGlobal('MediaRecorder', undefined)
    montar()
    fireEvent.click(botao())
    expect(await screen.findByText('Não deu para gravar')).toBeInTheDocument()
    expect(screen.getByText(/Chrome, no Edge ou no Safari/)).toBeInTheDocument()
  })
  it('sair da conversa no meio da gravação SOLTA o microfone (nenhuma gravação fantasma)', async () => {
    montar()
    fireEvent.click(botao())
    await screen.findByRole('button', { name: 'Pausar a gravação' })
    cleanup()
    expect(microfoneSolto()).toBe(true)
  })
})

describe('revisão r1: o teto de 15 minutos vale com a aba escondida', () => {
  it('o gravador PAUSA sozinho aos 15 min (e avisa aos 14) só com o relógio — nenhum quadro de animação', async () => {
    vi.useFakeTimers()
    try {
      vi.spyOn(performance, 'now').mockImplementation(() => Date.now())
      const { Gravador } = await import('./gravador')
      const g = new Gravador()
      const aviso = vi.fn()
      const limite = vi.fn()
      g.ouvirPrazos((e) => (e === 'limite' ? limite() : aviso()))
      await g.iniciar()
      // o requestAnimationFrame está desligado neste arquivo (aba "escondida")
      vi.advanceTimersByTime(14 * 60_000 - 1000)
      expect(aviso).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1000)
      expect(aviso).toHaveBeenCalledTimes(1)
      // pausar e retomar no meio recalcula o que falta
      g.pausar()
      vi.advanceTimersByTime(5 * 60_000) // pausado não conta
      g.retomar()
      vi.advanceTimersByTime(60_000 - 1)
      expect(g.estado).toBe('gravando')
      vi.advanceTimersByTime(1)
      expect(g.estado).toBe('pausado')
      expect(g.noLimite).toBe(true)
      expect(limite).toHaveBeenCalledTimes(1)
      g.retomar() // no limite não retoma
      expect(g.estado).toBe('pausado')
      vi.advanceTimersByTime(30 * 60_000) // o tempo passa: nada muda
      const gravado = await g.terminar()
      expect(gravado.duracao_ms).toBe(15 * 60_000)
      expect(gravado.duracao_s).toBe(900)
      expect(g.solto).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('descartar no meio desarma os prazos (nenhum aviso depois)', async () => {
    vi.useFakeTimers()
    try {
      vi.spyOn(performance, 'now').mockImplementation(() => Date.now())
      const { Gravador } = await import('./gravador')
      const g = new Gravador()
      const aviso = vi.fn()
      const limite = vi.fn()
      g.ouvirPrazos((e) => (e === 'limite' ? limite() : aviso()))
      await g.iniciar()
      vi.advanceTimersByTime(60_000)
      g.descartar()
      vi.advanceTimersByTime(30 * 60_000)
      expect(aviso).not.toHaveBeenCalled()
      expect(limite).not.toHaveBeenCalled()
      expect(g.solto).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})

// SESSAO-69 (o dono: "o áudio corta o primeiro segundo, mesmo mostrando o
// símbolo de que já está gravando"): enquanto o microfone não entrega som, a
// tela diz "Preparando o microfone…" — nada de ponto vermelho nem cronômetro;
// o "gravando" só quando o gravador começou. (O som de verdade, decodificado,
// é provado no navegador: scripts/teste-audio/gravacao-audio.mjs.)
describe('SESSAO-69 · nunca mentir que está gravando', () => {
  it('clique: "Preparando o microfone…" até o microfone ligar; depois o gravando', async () => {
    let liberar: () => void = () => undefined
    const pronto = new Promise<void>((ok) => {
      liberar = ok
    })
    const original = navigator.mediaDevices.getUserMedia as unknown as () => Promise<unknown>
    ;(navigator.mediaDevices as unknown as { getUserMedia: () => Promise<unknown> }).getUserMedia = vi.fn(async () => {
      await pronto
      return original()
    })
    montar()
    fireEvent.click(botao())
    expect(await screen.findByText('Preparando o microfone…')).toBeInTheDocument()
    expect(document.querySelector('[data-gravacao="gravando"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pausar a gravação' })).toBeNull()
    await act(async () => liberar())
    await waitFor(() => expect(document.querySelector('[data-gravacao="gravando"]')).not.toBeNull())
    expect(screen.queryByText('Preparando o microfone…')).toBeNull()
    expect(screen.getByRole('button', { name: 'Pausar a gravação' })).toBeInTheDocument()
  })

  it('dedo: segurar mostra "Preparando…" (sem o ponto vermelho) até o microfone ligar', async () => {
    let liberar: () => void = () => undefined
    const pronto = new Promise<void>((ok) => {
      liberar = ok
    })
    const original = navigator.mediaDevices.getUserMedia as unknown as () => Promise<unknown>
    ;(navigator.mediaDevices as unknown as { getUserMedia: () => Promise<unknown> }).getUserMedia = vi.fn(async () => {
      await pronto
      return original()
    })
    montar()
    fireEvent.pointerDown(botao(), { pointerType: 'touch', pointerId: 3, clientX: 100, clientY: 100 })
    expect(await screen.findByText('Preparando o microfone…')).toBeInTheDocument()
    expect(screen.queryByText(/deslize para cancelar/)).toBeNull()
    await act(async () => liberar())
    expect(await screen.findByText(/deslize para cancelar/)).toBeInTheDocument()
    expect(document.querySelector('[data-gravacao="gravando"]')).not.toBeNull()
  })
})
