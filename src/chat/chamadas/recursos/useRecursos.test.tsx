import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { Room } from 'livekit-client'

vi.mock('livekit-client', () => ({
  RoomEvent: new Proxy({}, { get: (_a, n) => String(n) }),
  Track: { Source: { ScreenShare: 'screen_share' } },
}))
vi.mock('../som', () => ({ avisoSonoro: vi.fn(), soltarAvisosSonoros: vi.fn() }))

import { avisoSonoro } from '../som'
import { useRecursos } from './useRecursos'
import { codificarRecado } from './protocolo'
import type { Recado } from './protocolo'
import { mudarPreferencia } from './preferencias'

/**
 * SESSAO-72 — os recursos passageiros com a sala SIMULADA: reações (com o
 * limite de quem manda demais), a mão em ordem, "abaixar todas", o estado
 * para quem entra depois, os rabiscos só sobre a tela de quem liberou, o
 * traço em lotes, os sons (que a preferência desliga). Nada disso toca o
 * banco: tudo vai por publishData.
 */
function salaFalsa() {
  const ouvintes = new Map<string, Set<(...a: unknown[]) => void>>()
  const remotos = new Map<string, { identity: string; name: string }>([
    ['bia', { identity: 'bia', name: 'Bia' }],
    ['caio', { identity: 'caio', name: 'Caio' }],
  ])
  const sala = {
    on: (ev: string, f: (...a: unknown[]) => void) => (ouvintes.get(ev) ?? ouvintes.set(ev, new Set()).get(ev)!).add(f),
    off: (ev: string, f: (...a: unknown[]) => void) => ouvintes.get(ev)?.delete(f),
    emitir: (ev: string, ...a: unknown[]) => [...(ouvintes.get(ev) ?? [])].forEach((f) => f(...a)),
    localParticipant: {
      identity: 'eu',
      isSpeaking: false,
      publishData: vi.fn<(d: Uint8Array, o?: { destinationIdentities?: string[]; topic?: string }) => Promise<void>>(async () => undefined),
    },
    remoteParticipants: remotos,
    ouvintes,
  }
  return sala
}

const chegou = (sala: ReturnType<typeof salaFalsa>, de: string, r: Recado) =>
  act(() => sala.emitir('DataReceived', codificarRecado(r), sala.remoteParticipants.get(de), undefined, 'domoby-recursos'))
const enviados = (sala: ReturnType<typeof salaFalsa>) =>
  sala.localParticipant.publishData.mock.calls.map((c) => ({
    r: JSON.parse(new TextDecoder().decode(c[0])),
    para: c[1]?.destinationIdentities,
    topico: c[1]?.topic,
  }))

function montar() {
  const sala = salaFalsa()
  const avisar = vi.fn()
  const h = renderHook(() => useRecursos(sala as unknown as Room, { eu: 'eu', avisar }))
  return { sala, avisar, h }
}

beforeEach(() => {
  vi.useFakeTimers()
  mudarPreferencia('sons', true)
  mudarPreferencia('abaixarAoFalar', true)
  vi.mocked(avisoSonoro).mockClear()
})
afterEach(() => vi.useRealTimers())

describe('os recursos da chamada (sala simulada)', () => {
  it('reação: aparece para mim e vai pela sala; quem manda demais é cortado na chegada', () => {
    const { sala, h } = montar()
    act(() => void h.result.current.reagir('👏'))
    expect(h.result.current.reacoes.map((r) => r.nome)).toEqual(['Você'])
    expect(enviados(sala)[0]).toMatchObject({ r: { t: 'reacao', e: '👏' }, topico: 'domoby-recursos' })
    for (let i = 0; i < 9; i++) chegou(sala, 'bia', { t: 'reacao', e: '👍' })
    expect(h.result.current.reacoes.filter((r) => r.nome === 'Bia')).toHaveLength(5)
    act(() => void vi.advanceTimersByTime(3300))
    expect(h.result.current.reacoes).toHaveLength(0) // subiram e sumiram
  })

  it('a mão: em ordem de quem levantou; aviso e som baixo; "abaixar todas" abaixa a minha também', () => {
    const { sala, h, avisar } = montar()
    chegou(sala, 'caio', { t: 'mao', on: true, em: 2000 })
    chegou(sala, 'bia', { t: 'mao', on: true, em: 1000 })
    expect(h.result.current.maos.map((m) => m.nome)).toEqual(['Bia', 'Caio'])
    expect(avisar).toHaveBeenCalledWith('Bia levantou a mão.')
    expect(avoSons()).toContain('mao')
    act(() => h.result.current.levantarMao(true))
    expect(h.result.current.minhaMao).toBe(true)
    chegou(sala, 'bia', { t: 'abaixar_todas' })
    expect(h.result.current.maos).toHaveLength(0)
    expect(avisar).toHaveBeenCalledWith('Bia abaixou todas as mãos.')
  })

  it('quem entra depois recebe o MEU estado (mão e rabiscos), só ele, 1 s depois', () => {
    const { sala, h } = montar()
    act(() => h.result.current.levantarMao(true))
    act(() => h.result.current.liberarRabiscos(true))
    sala.localParticipant.publishData.mockClear()
    act(() => sala.emitir('ParticipantConnected', { identity: 'dani', name: 'Dani' }))
    expect(enviados(sala)).toHaveLength(0)
    act(() => void vi.advanceTimersByTime(1000))
    const [e] = enviados(sala)
    expect(e.r).toMatchObject({ t: 'estado', rabiscos: true })
    expect(typeof e.r.mao).toBe('number')
    expect(e.para).toEqual(['dani'])
    expect(avoSons()).toContain('entrou')
  })

  it('rabiscos: só sobre a tela de quem liberou; quem apresenta limpa e desliga; quem sai leva os dele', () => {
    const { sala, h } = montar()
    chegou(sala, 'caio', { t: 'traco', de: 'bia', id: 'x', c: 0, p: [0.1, 0.1, 0.2, 0.2] })
    expect(h.result.current.quadro.vivos('bia')).toHaveLength(0) // a Bia não liberou
    chegou(sala, 'bia', { t: 'rabiscos', on: true })
    chegou(sala, 'caio', { t: 'traco', de: 'bia', id: 'x', c: 0, p: [0.1, 0.1, 0.2, 0.2] })
    expect(h.result.current.quadro.vivos('bia')).toHaveLength(1)
    chegou(sala, 'caio', { t: 'limpar' }) // o Caio não apresenta: limpar dele não apaga a tela da Bia
    expect(h.result.current.quadro.vivos('bia')).toHaveLength(1)
    chegou(sala, 'bia', { t: 'limpar' })
    expect(h.result.current.quadro.vivos('bia')).toHaveLength(0)
    chegou(sala, 'bia', { t: 'rabiscos', on: false })
    expect(h.result.current.liberados.has('bia')).toBe(false)
  })

  it('o meu traço aparece na hora e vai em LOTES (não um recado por ponto)', () => {
    const { sala, h } = montar()
    act(() => {
      for (let i = 0; i < 30; i++) h.result.current.desenhar('bia', 't1', 2, [i / 100, i / 100])
      h.result.current.desenhar('bia', 't1', 2, [], true)
    })
    expect(h.result.current.quadro.vivos('bia')[0].p).toHaveLength(60)
    act(() => void vi.advanceTimersByTime(60))
    const tracos = enviados(sala).filter((e) => e.r.t === 'traco')
    expect(tracos).toHaveLength(1)
    expect(tracos[0].r).toMatchObject({ t: 'traco', de: 'bia', id: 't1', c: 2, fim: true })
    expect(tracos[0].r.p).toHaveLength(60)
  })

  it('a mão abaixa sozinha quando eu falo 3 s (preferência ligada); com ela desligada, não', () => {
    const { sala, h, avisar } = montar()
    act(() => h.result.current.levantarMao(true))
    sala.localParticipant.isSpeaking = true
    act(() => sala.emitir('ActiveSpeakersChanged', [sala.localParticipant]))
    act(() => void vi.advanceTimersByTime(3000))
    expect(h.result.current.minhaMao).toBe(false)
    expect(avisar).toHaveBeenCalledWith('Sua mão abaixou porque você começou a falar.')
    mudarPreferencia('abaixarAoFalar', false)
    act(() => h.result.current.levantarMao(true))
    act(() => sala.emitir('ActiveSpeakersChanged', [sala.localParticipant]))
    act(() => void vi.advanceTimersByTime(4000))
    expect(h.result.current.minhaMao).toBe(true)
  })

  it('os sons desligam na preferência; ao desmontar, nenhum ouvinte fica na sala', () => {
    mudarPreferencia('sons', false)
    const { sala, h } = montar()
    act(() => sala.emitir('ParticipantConnected', { identity: 'dani', name: 'Dani' }))
    chegou(sala, 'bia', { t: 'mao', on: true, em: 1 })
    expect(avoSons()).toEqual([])
    h.unmount()
    expect([...sala.ouvintes.values()].every((s) => s.size === 0)).toBe(true)
  })

  it('o aviso da moderação: quem foi silenciado fica sabendo', () => {
    const { sala, avisar } = montar()
    chegou(sala, 'bia', { t: 'moderacao', acao: 'silenciou', por: 'Bia' })
    expect(avisar).toHaveBeenCalledWith('Bia silenciou o seu microfone. Ligue de novo quando quiser falar.')
  })
})

function avoSons() {
  return vi.mocked(avisoSonoro).mock.calls.map((c) => c[0])
}
