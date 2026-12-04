// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RoomEvent } from 'livekit-client'
import type { Room } from 'livekit-client'
import { comecarGravacao, pararGravacao, trocarFabricas } from './gravador'
import { estadoDoGravador, gravacaoDaChamada, zerarEstado } from './estado'
import { transporteDireto } from './envioRetomavel'
import { GoogleSimulado } from './googleSimulado'
import {
  escolherFormato,
  formatosAceitos,
  textoDaGravacao,
  emailValido,
  ehDaEmpresa,
} from './regras'
import { ErroDaFuncao, trocarServicoGravacao } from './servico'
import type { ServicoGravacao } from './servico'

/**
 * SESSAO-64 — o gravador de ponta a ponta com o gravador do aparelho, o
 * misturador e o compositor FALSOS (o jsdom não tem áudio nem canvas de
 * verdade) e o Google SIMULADO: começar, partes durante a chamada, parar,
 * concluir; sair da chamada = para e termina; erro do aparelho = falha
 * avisada; tudo solto no fim. (De verdade, com o LiveKit local e câmera falsa,
 * foi provado na vitrine — ver o diário.)
 */
class GravadorFalso {
  static ultimo: GravadorFalso | null = null
  state: 'inactive' | 'recording' = 'inactive'
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onerror: (() => void) | null = null
  private ouvintes: Record<string, Array<() => void>> = {}
  opcoes: MediaRecorderOptions
  constructor(_f: unknown, opcoes: MediaRecorderOptions) {
    this.opcoes = opcoes
    GravadorFalso.ultimo = this
  }
  start() {
    this.state = 'recording'
  }
  entregar(n: number) {
    this.ondataavailable?.({ data: new Blob([new Uint8Array(n)]) })
  }
  stop() {
    this.entregar(1000) // o último pedaço
    this.state = 'inactive'
    for (const f of this.ouvintes.stop ?? []) f()
  }
  addEventListener(ev: string, f: () => void) {
    ;(this.ouvintes[ev] ??= []).push(f)
  }
}

function salaFalsa() {
  const ouvintes = new Map<string, Set<(...a: unknown[]) => void>>()
  const sala = {
    state: 'connected',
    on: (ev: string, f: (...a: unknown[]) => void) =>
      (ouvintes.get(ev) ?? ouvintes.set(ev, new Set()).get(ev)!).add(f),
    off: (ev: string, f: (...a: unknown[]) => void) => ouvintes.get(ev)?.delete(f),
    emitir: (ev: string, ...a: unknown[]) => [...(ouvintes.get(ev) ?? [])].forEach((f) => f(...a)),
    localParticipant: { publishData: vi.fn(async () => undefined) },
    ouvintes,
  }
  return sala
}

const soltos = { mix: 0, comp: 0 }
let google: GoogleSimulado
let servico: ServicoGravacao & { chamadas: string[] }
let avisos: string[]

beforeEach(() => {
  zerarEstado()
  soltos.mix = 0
  soltos.comp = 0
  avisos = []
  vi.stubGlobal('MediaStream', class {})
  vi.stubGlobal('window', new EventTarget())
  google = new GoogleSimulado()
  const chamadas: string[] = []
  servico = {
    chamadas,
    config: vi.fn(),
    pedirCodigo: vi.fn(),
    conferirCodigo: vi.fn(),
    iniciar: vi.fn(async (p) => {
      chamadas.push(`iniciar:${p.formato}`)
      return {
        gravacao: {
          gravacao_id: 42,
          chamada_id: 7,
          conversa_id: 3,
          video: true,
          destino: 'contato@domoby.com.br',
          externo: false,
          iniciada_em: '',
          titulo: 'T',
          eu_nome: 'Ana',
        },
        sessao: google.abrir('a.webm', 'video/webm'),
        modo: 'direto' as const,
        nome_arquivo: 'a.webm',
        mime: 'video/webm',
        parte_bytes: 256 * 1024,
      }
    }),
    parar: vi.fn(async () => void chamadas.push('parar')),
    concluir: vi.fn(async (p) => {
      chamadas.push(`concluir:${p.tamanho}:${p.arquivo_id}`)
      return { link: 'x' }
    }),
    falhar: vi.fn(async () => void chamadas.push('falhar')),
    falharAoSair: vi.fn(),
    transporte: vi.fn(async (_m, s) => transporteDireto(s, google.buscar())),
    ouvir: () => () => undefined,
  }
  trocarServicoGravacao(servico)
  trocarFabricas({
    misturador: () => ({ faixa: {} as MediaStreamTrack, soltar: () => void (soltos.mix += 1) }),
    compositor: () => ({
      faixa: {} as MediaStreamTrack,
      soltar: () => void (soltos.comp += 1),
      desenhar: () => undefined,
    }),
    gravador: (f, o) => new GravadorFalso(f, o) as unknown as MediaRecorder,
    esperar: async () => undefined,
    formato: async () => ({ mime: 'video/webm;codecs=vp8,opus', formato: 'webm' }),
  })
})
afterEach(() => {
  trocarFabricas(null)
  vi.unstubAllGlobals()
})

const opcoes = (sala: ReturnType<typeof salaFalsa>) => ({
  sala: sala as unknown as Room,
  chamadaId: 7,
  video: true,
  destino: 'contato@domoby.com.br',
  eu: 'eu',
  avisar: (t: string) => void avisos.push(t),
})
const assentar = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0))
}

describe('o gravador', () => {
  it('começa (formato testado), avisa todos, manda as partes DURANTE a chamada, para e conclui; solta tudo', async () => {
    const sala = salaFalsa()
    await comecarGravacao(opcoes(sala))
    expect(servico.chamadas).toEqual(['iniciar:webm'])
    expect(estadoDoGravador().fase).toBe('gravando')
    expect(gravacaoDaChamada(7)?.porNome).toBe('Ana')
    // SESSAO-72: "comecou" para a sala JÁ no clique (número provisório) e de novo com o número de verdade
    expect(sala.localParticipant.publishData).toHaveBeenCalledTimes(2)
    expect(GravadorFalso.ultimo!.opcoes).toMatchObject({
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 700_000, // ↩️ SESSAO-72 (era 1,2 Mbit/s)
      audioBitsPerSecond: 48_000,
    })
    for (let i = 0; i < 6; i++) GravadorFalso.ultimo!.entregar(100 * 1024)
    await assentar()
    expect(google.sessoes.get('sessaoTeste1')!.guardado).toBe(512 * 1024) // 2 partes já subiram
    // quem entra depois recebe o "comecou" só para ele
    sala.emitir(RoomEvent.ParticipantConnected, { identity: 'caio' })
    expect((sala.localParticipant.publishData.mock.calls.at(-1) as unknown[])[1]).toMatchObject({
      destinationIdentities: ['caio'],
    })
    await pararGravacao()
    expect(servico.chamadas).toEqual([
      'iniciar:webm',
      'parar',
      `concluir:${600 * 1024 + 1000}:arquivoSimulado_sessaoTeste1`,
    ])
    expect(google.arquivo('sessaoTeste1').byteLength).toBe(600 * 1024 + 1000)
    expect(avisos.at(-1)).toBe('Gravação enviada para contato@domoby.com.br ✓')
    expect(soltos).toEqual({ mix: 1, comp: 1 })
    expect(estadoDoGravador().fase).toBe('ocioso')
    expect(gravacaoDaChamada(7)).toBeNull()
    expect([...sala.ouvintes.values()].every((s) => s.size === 0)).toBe(true) // nenhum ouvinte esquecido
  })

  it('sair da chamada (a sala desconecta) = para e termina de enviar, com aviso', async () => {
    const sala = salaFalsa()
    await comecarGravacao(opcoes(sala))
    GravadorFalso.ultimo!.entregar(300 * 1024)
    sala.state = 'disconnected'
    sala.emitir(RoomEvent.Disconnected)
    await vi.waitFor(() => expect(estadoDoGravador().fase).toBe('ocioso'))
    expect(avisos).toContain(
      'Você saiu da chamada: terminando de enviar a gravação. Não feche esta aba.',
    )
    expect(servico.chamadas.at(-1)).toMatch(/^concluir:/)
  })

  it('o aparelho falha no meio (erro do gravador): interrompe, marca a falha, avisa — e a chamada segue', async () => {
    const sala = salaFalsa()
    await comecarGravacao(opcoes(sala))
    GravadorFalso.ultimo!.onerror!()
    await vi.waitFor(() => expect(estadoDoGravador().fase).toBe('ocioso'))
    expect(servico.chamadas).toContain('falhar')
    expect(avisos.at(-1)).toMatch(/A chamada continua normalmente/)
    expect(soltos).toEqual({ mix: 1, comp: 1 })
  })

  it('a função não abriu o envio: nada grava, o estado volta e o erro sobe para a janela', async () => {
    servico.iniciar = vi.fn(async () => {
      throw new ErroDaFuncao(
        'Não consegui iniciar a gravação agora. A chamada continua normalmente.',
        503,
      )
    })
    const sala = salaFalsa()
    await expect(comecarGravacao(opcoes(sala))).rejects.toThrow(/continua normalmente/)
    expect(estadoDoGravador().fase).toBe('ocioso')
    // SESSAO-72: o gravador tinha ligado no clique — para, solta tudo e avisa a sala que parou
    expect(GravadorFalso.ultimo!.state).toBe('inactive')
    expect(soltos).toEqual({ mix: 1, comp: 1 })
    expect(gravacaoDaChamada(7)).toBeNull()
    const recados = sala.localParticipant.publishData.mock.calls.map((c) => JSON.parse(new TextDecoder().decode((c as unknown as [Uint8Array])[0])).acao)
    expect(recados).toEqual(['comecou', 'parou'])
  })

  it('nenhum formato grava de verdade neste aparelho: explica e nem chama a função', async () => {
    trocarFabricas({ formato: async () => null })
    await expect(comecarGravacao(opcoes(salaFalsa()))).rejects.toThrow(/Chrome ou o Edge/)
    expect(servico.chamadas).toEqual([])
  })

  it('o n8n demorou no fim: tenta concluir de novo (espera crescente) e conclui', async () => {
    let n = 0
    servico.concluir = vi.fn(async () => {
      if (n++ < 2) throw new ErroDaFuncao('depois', 502, true)
      return { link: 'x' }
    })
    await comecarGravacao(opcoes(salaFalsa()))
    await pararGravacao()
    expect(servico.concluir).toHaveBeenCalledTimes(3)
    expect(avisos.at(-1)).toMatch(/Gravação enviada/)
  })
})

describe('SESSAO-72 · o começo sem corte, o tipo certo e o aviso da câmera', () => {
  it('o gravador liga NO CLIQUE: o que grava enquanto a sessão do Drive abre sobe primeiro, na ordem', async () => {
    const sala = salaFalsa()
    let abrir!: () => void
    const original = servico.iniciar
    servico.iniciar = vi.fn(async (p) => {
      // enquanto o n8n "abre a sessão", o gravador já está entregando pedaços
      GravadorFalso.ultimo!.entregar(200 * 1024)
      GravadorFalso.ultimo!.entregar(100 * 1024)
      await new Promise<void>((r) => (abrir = r))
      return original(p)
    })
    const indo = comecarGravacao({ ...opcoes(sala), video: false })
    await assentar()
    expect(GravadorFalso.ultimo!.state).toBe('recording') // gravando ANTES da sessão abrir
    expect(gravacaoDaChamada(7)?.gravacaoId).toBeLessThan(0) // todos já veem "Gravando" (provisório)
    expect(servico.iniciar).toHaveBeenCalledWith(expect.objectContaining({ video: false }))
    abrir()
    await indo
    await assentar()
    expect(gravacaoDaChamada(7)?.gravacaoId).toBe(42)
    // 300 kB guardados → 256 kB já subiram (o mínimo de voz), sem esperar mais nada
    expect(google.sessoes.get('sessaoTeste1')!.guardado).toBe(256 * 1024)
    expect(estadoDoGravador().atrasoInicioMs).toBeLessThan(estadoDoGravador().atrasoSessaoMs!)
    await pararGravacao()
    // o arquivo começa pelos pedaços de antes da sessão: nada do começo se perdeu
    expect(google.arquivo('sessaoTeste1').byteLength).toBe(300 * 1024 + 1000)
  })

  it('gravação só de áudio e alguém liga a câmera: UM aviso discreto (o arquivo segue só com áudio)', async () => {
    const sala = salaFalsa() as ReturnType<typeof salaFalsa> & { remoteParticipants: Map<string, unknown> }
    let ligada = false
    const pessoa = { getTrackPublication: () => (ligada ? { isMuted: false, track: {} } : undefined) }
    Object.assign(sala.localParticipant, { getTrackPublication: () => undefined })
    sala.remoteParticipants = new Map([['bia', pessoa]])
    await comecarGravacao({ ...opcoes(sala), video: false })
    sala.emitir(RoomEvent.TrackSubscribed)
    expect(avisos.filter((a) => /câmera ligou/.test(a))).toHaveLength(0)
    ligada = true
    sala.emitir(RoomEvent.TrackSubscribed)
    sala.emitir(RoomEvent.TrackUnmuted)
    expect(avisos.filter((a) => /câmera ligou/.test(a))).toEqual([
      'Uma câmera ligou: a gravação continua só com áudio. Para gravar o vídeo, pare e grave de novo.',
    ])
    await pararGravacao()
  })
})

describe('as regras', () => {
  it('formato: MP4 primeiro; sem MP4, WebM; nada, null', () => {
    expect(escolherFormato(true, () => true)?.formato).toBe('mp4')
    expect(escolherFormato(true, (m) => m.includes('webm'))).toEqual({
      mime: 'video/webm;codecs=vp8,opus',
      formato: 'webm',
    })
    expect(escolherFormato(false, (m) => m.startsWith('audio/webm'))?.mime).toBe(
      'audio/webm;codecs=opus',
    )
    expect(escolherFormato(true, () => false)).toBeNull()
    expect(formatosAceitos(true, () => true).length).toBeGreaterThan(3)
  })
  it('e-mail', () => {
    expect(emailValido(' Fulano@Domoby.com.br ')).toBe(true)
    expect(emailValido('a@b')).toBe(false)
    expect(ehDaEmpresa('X@DOMOBY.COM.BR', 'domoby.com.br')).toBe(true)
    expect(ehDaEmpresa('x@gmail.com', 'domoby.com.br')).toBe(false)
  })
  it('o texto da linha do tempo (para a junção)', () => {
    expect(
      textoDaGravacao({
        por_nome: 'Ana Souza',
        video: true,
        situacao: 'concluida',
        duracao_s: 725,
      }),
    ).toBe('⏺ Ana Souza gravou a chamada de vídeo (12 min)')
    expect(
      textoDaGravacao({ por_nome: 'Ana', video: false, situacao: 'concluida', souEu: true }),
    ).toBe('⏺ Você gravou a chamada de voz')
    expect(textoDaGravacao({ por_nome: 'Ana', video: false, situacao: 'falhou' })).toMatch(
      /interrompida/,
    )
  })
})

describe('SESSAO-72 · o formato da voz', () => {
  it('voz: WebM primeiro (o Chrome respeita os 48 kbit/s só nele); vídeo: MP4 primeiro (abre em qualquer lugar)', () => {
    expect(escolherFormato(false, () => true)).toEqual({ mime: 'audio/webm;codecs=opus', formato: 'webm' })
    expect(escolherFormato(true, () => true)?.formato).toBe('mp4')
    // navegador sem WebM (ex.: Safari): a voz cai no MP4
    expect(escolherFormato(false, (m) => m.startsWith('audio/mp4'))?.formato).toBe('mp4')
  })
})
