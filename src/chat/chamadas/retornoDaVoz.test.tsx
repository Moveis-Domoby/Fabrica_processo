import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'

vi.mock('livekit-client', () => ({
  ConnectionQuality: {},
  RoomEvent: new Proxy({}, { get: (_a, n) => String(n) }),
  Track: { Source: {}, Kind: {} },
  AudioPresets: { speech: {} },
  VideoPresets: { h180: {}, h360: {}, h720: {} },
  DisconnectReason: {},
  MediaDeviceFailure: { getFailure: () => null },
  ParticipantEvent: {},
  Room: class {},
  setLogLevel: () => undefined,
}))

import { AudiosRemotos } from './TelaChamada'
import type { SalaViva } from './sala'

/**
 * SESSAO-72 (o dono: "minha voz está dando retorno no meu fone"): a página
 * NUNCA toca a própria voz — só as faixas de quem está do outro lado ganham
 * um elemento de áudio; o meu microfone não entra (na vitrine, com o servidor
 * de chamadas local, cada aba tem só os <audio> "remote audio" — diário).
 */
describe('o retorno da voz', () => {
  it('só as faixas dos OUTROS tocam; o meu microfone nunca é ligado a um <audio>', () => {
    const faixa = (sid: string) => ({ sid, attach: vi.fn(), detach: vi.fn() })
    const minha = faixa('TR_meu_microfone')
    const daBia = faixa('TR_bia')
    const doCaio = faixa('TR_caio')
    const s = {
      sala: {
        localParticipant: { audioTrackPublications: new Map([['m', { track: minha }]]) },
        remoteParticipants: new Map([
          ['bia', { audioTrackPublications: new Map([['a', { track: daBia }]]) }],
          ['caio', { audioTrackPublications: new Map([['b', { track: doCaio }], ['c', { track: undefined }]]) }],
        ]),
      },
    } as unknown as SalaViva
    const { container, unmount } = render(<AudiosRemotos sala={s} />)
    const tocando = [...container.querySelectorAll('audio')].map((a) => a.dataset.audioRemoto)
    expect(tocando).toEqual(['TR_bia', 'TR_caio'])
    expect(minha.attach).not.toHaveBeenCalled()
    expect(daBia.attach).toHaveBeenCalledTimes(1)
    unmount()
    expect(daBia.detach).toHaveBeenCalledTimes(1)
  })
})
