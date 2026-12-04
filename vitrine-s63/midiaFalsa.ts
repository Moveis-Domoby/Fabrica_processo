/**
 * VITRINE DA SESSAO-63 — câmera, microfone e tela FALSOS. A vitrine nunca
 * liga a câmera nem o microfone de verdade do computador: o "vídeo" é um
 * quadro desenhado (o nome da pessoa, a hora e uma barra que anda) e o "som"
 * é um tom baixinho. Dá para ver e ouvir a chamada passando de uma aba à outra.
 *
 * ?negar=microfone ou ?negar=camera simula a permissão negada pelo navegador.
 */
const params = new URLSearchParams(location.search)
const quem = params.get('quem') ?? 'ana'
const negar = params.get('negar') ?? ''
// para provar que nada ficou ligado ao sair: quantas faixas falsas seguem vivas
const faixas: MediaStreamTrack[] = []
;(window as unknown as { faixasVivas: () => number }).faixasVivas = () =>
  faixas.filter((t) => t.readyState === 'live').length
const guardar = (t: MediaStreamTrack) => (faixas.push(t), t)
const CORES: Record<string, string> = { ana: '#2563eb', bia: '#16a34a', caio: '#9333ea' }

function quadro(largura: number, altura: number, rotulo: string, cor: string): MediaStreamTrack {
  const tela = document.createElement('canvas')
  tela.width = largura
  tela.height = altura
  const g = tela.getContext('2d')!
  let x = 0
  const desenhar = () => {
    g.fillStyle = cor
    g.fillRect(0, 0, largura, altura)
    g.fillStyle = 'rgba(255,255,255,0.85)'
    g.fillRect(x, altura - 24, 80, 12)
    x = (x + 6) % largura
    g.fillStyle = '#fff'
    g.font = `bold ${Math.round(altura / 8)}px sans-serif`
    g.fillText(rotulo, 24, altura / 2)
    g.font = `${Math.round(altura / 14)}px sans-serif`
    g.fillText(new Date().toLocaleTimeString('pt-BR'), 24, altura / 2 + altura / 9)
  }
  desenhar()
  setInterval(desenhar, 1000 / 15) // só a vitrine: desenha o quadro falso
  return guardar(tela.captureStream(15).getVideoTracks()[0])
}

function tom(freq: number): MediaStreamTrack {
  const ctx = new AudioContext()
  const osc = ctx.createOscillator()
  const ganho = ctx.createGain()
  osc.frequency.value = freq
  // SESSAO-72: ?volume=alto = alguém falando de verdade (prova o aviso "Você está no mudo")
  ganho.gain.value = params.get('volume') === 'alto' ? 0.3 : 0.03
  const destino = ctx.createMediaStreamDestination()
  osc.connect(ganho).connect(destino)
  osc.start()
  return guardar(destino.stream.getAudioTracks()[0])
}

function erroPermissao() {
  return new DOMException('Permission denied', 'NotAllowedError')
}

const md = navigator.mediaDevices
if (md) {
  md.getUserMedia = async (c?: MediaStreamConstraints) => {
    const s = new MediaStream()
    if (c?.audio) {
      if (negar === 'microfone') throw erroPermissao()
      s.addTrack(tom(quem === 'bia' ? 330 : quem === 'caio' ? 392 : 262))
    }
    if (c?.video) {
      if (negar === 'camera') throw erroPermissao()
      const v = typeof c.video === 'object' ? c.video : {}
      const w = Number((v.width as ConstrainULongRange)?.ideal ?? v.width ?? 1280) || 1280
      const h = Number((v.height as ConstrainULongRange)?.ideal ?? v.height ?? 720) || 720
      s.addTrack(quadro(w, h, `Câmera falsa · ${quem}`, CORES[quem] ?? '#475569'))
    }
    return s
  }
  md.getDisplayMedia = async () => {
    const s = new MediaStream()
    s.addTrack(quadro(1280, 720, `Tela compartilhada · ${quem}`, '#334155'))
    return s
  }
  md.enumerateDevices = async () =>
    [
      { deviceId: 'mic-falso', kind: 'audioinput', label: 'Microfone falso', groupId: 'g' },
      { deviceId: 'cam-falsa-1', kind: 'videoinput', label: 'Câmera falsa da frente', groupId: 'g' },
      { deviceId: 'cam-falsa-2', kind: 'videoinput', label: 'Câmera falsa de trás', groupId: 'g' },
      { deviceId: 'default', kind: 'audiooutput', label: 'Alto-falante', groupId: 'g' },
      { deviceId: 'fone', kind: 'audiooutput', label: 'Fone de ouvido', groupId: 'g' },
    ].map((d) => ({ ...d, toJSON: () => d })) as MediaDeviceInfo[]
}

export {}
