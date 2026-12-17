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

/*
 * SESSAO-85 — ?midia=… simula o que o navegador e o Windows fazem:
 *   pergunta   → a pergunta fica ABERTA (sem resposta) até tocar em "Permitir"
 *                ou "Bloquear" no painel da simulação (canto de baixo);
 *                "Liberar no cadeado" muda a permissão do site para liberada
 *   sistema (ou windows) → bloqueado pelo sistema do computador · sem_camera → PC sem câmera
 *   sem_aparelho → sem microfone nem câmera · ocupado → câmera em outro programa
 *   outro      → a câmera falha por outro motivo
 * ?so=mac (adendo do Mac) → o navegador se apresenta como um Mac: Safari
 * (?so=mac&nav=chrome → Chrome no Mac). Sem isso, Windows com Chrome.
 */
const UA_MAC: Record<string, string> = {
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  chrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}
const UA_WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const uaSimulado = params.get('so') === 'mac' ? (UA_MAC[params.get('nav') ?? 'safari'] ?? UA_MAC.safari) : UA_WINDOWS
Object.defineProperty(navigator, 'userAgent', { get: () => uaSimulado, configurable: true })
const modo = params.get('midia') ?? ''
const permissao: Record<string, PermissionState> = { camera: 'prompt', microphone: 'prompt' }
const alvosPermissao: Record<string, EventTarget & { state: PermissionState }> = {}
for (const nome of ['camera', 'microphone']) {
  const alvo = new EventTarget() as EventTarget & { state: PermissionState }
  Object.defineProperty(alvo, 'state', { get: () => permissao[nome] })
  alvosPermissao[nome] = alvo
}
if (navigator.permissions) {
  const original = navigator.permissions.query.bind(navigator.permissions)
  navigator.permissions.query = (async (d: PermissionDescriptor) =>
    alvosPermissao[d.name] ?? original(d)) as typeof navigator.permissions.query
}
const esperando: Array<(r: 'permitir' | 'bloquear') => void> = []
function mudarPermissao(estado: PermissionState) {
  // como no navegador: a permissão do site muda inteira, depois avisa
  for (const nome of ['camera', 'microphone']) permissao[nome] = estado
  for (const nome of ['camera', 'microphone']) alvosPermissao[nome].dispatchEvent(new Event('change'))
}
function responder(r: 'permitir' | 'bloquear') {
  mudarPermissao(r === 'permitir' ? 'granted' : 'denied')
  for (const f of esperando.splice(0)) f(r)
}
;(window as unknown as { simulacao: unknown }).simulacao = { responder, liberar: () => mudarPermissao('granted') }
if (modo === 'pergunta') {
  const painel = document.createElement('div')
  painel.setAttribute('data-vitrine', 'pergunta')
  painel.style.cssText =
    'position:fixed;left:8px;bottom:8px;z-index:99;background:#fff;border:2px dashed #64748b;border-radius:8px;padding:6px 8px;font:12px sans-serif;color:#0f172a;display:flex;gap:6px;align-items:center'
  painel.innerHTML =
    '<span>Simulação da vitrine — a pergunta do navegador:</span><button data-r="permitir">Permitir</button><button data-r="bloquear">Bloquear</button><button data-r="liberar">Liberar no cadeado</button>'
  painel.addEventListener('click', (e) => {
    const r = (e.target as HTMLElement).dataset.r
    if (r === 'liberar') mudarPermissao('granted')
    else if (r === 'permitir' || r === 'bloquear') responder(r)
  })
  addEventListener('DOMContentLoaded', () => document.body.appendChild(painel))
  if (document.body) document.body.appendChild(painel)
}
const erroDe = (nome: string, msg: string) => new DOMException(msg, nome)

const md = navigator.mediaDevices
if (md) {
  md.getUserMedia = async (c?: MediaStreamConstraints) => {
    if (modo === 'pergunta' && permissao.microphone !== 'granted') {
      if (permissao.microphone === 'denied') throw erroPermissao()
      const r = await new Promise<'permitir' | 'bloquear'>((ok) => esperando.push(ok))
      if (r === 'bloquear') throw erroPermissao()
    }
    if (modo === 'windows' || modo === 'sistema') throw erroDe('NotAllowedError', 'Permission denied by system')
    if (modo === 'sem_aparelho') throw erroDe('NotFoundError', 'Requested device not found')
    if (c?.video && modo === 'sem_camera') throw erroDe('NotFoundError', 'Requested device not found')
    if (c?.video && modo === 'ocupado') throw erroDe('NotReadableError', 'Could not start video source')
    if (c?.video && modo === 'outro') throw erroDe('AbortError', 'Starting videoinput failed')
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
    // SESSAO-72b: ?tela=sistema → o Mac sem "Gravação de Tela" (o Chrome recusa assim)
    if (params.get('tela') === 'sistema') throw erroDe('NotAllowedError', 'Permission denied by system')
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
