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
    expect(sala.localParticipant.publishData).toHaveBeenCalledTimes(1) // "comecou" para a sala
    expect(GravadorFalso.ultimo!.opcoes).toMatchObject({
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 1_200_000,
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
    await expect(comecarGravacao(opcoes(salaFalsa()))).rejects.toThrow(/continua normalmente/)
    expect(estadoDoGravador().fase).toBe('ocioso')
    expect(GravadorFalso.ultimo === null || soltos.mix === 0).toBe(true)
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
