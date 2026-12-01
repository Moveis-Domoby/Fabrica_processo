/**
 * O ARMÁRIO de mentira da vitrine (SESSAO-61): o que a tela enviou fica na
 * memória da aba; os arquivos das mensagens de exemplo são DESENHADOS no
 * navegador pelo caminho — fotos (canvas), áudio (um WAV com tom e pausa) e
 * um vídeo curto (canvas gravado). Nada sai do navegador.
 */
const enviados = new Map<string, string>()
const prontos = new Map<string, Promise<string>>()

export function guardarArquivo(caminho: string, arquivo: Blob) {
  enviados.set(caminho, URL.createObjectURL(arquivo))
}

function numero(texto: string): number {
  let h = 0
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

function desenharFoto(caminho: string): string {
  const h = numero(caminho)
  const c = document.createElement('canvas')
  const largura = 640
  const altura = h % 3 === 0 ? 900 : 480
  c.width = largura
  c.height = altura
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, largura, altura)
  g.addColorStop(0, `hsl(${h % 360} 55% 55%)`)
  g.addColorStop(1, `hsl(${(h + 70) % 360} 60% 35%)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, largura, altura)
  // um "móvel": tampo e laterais
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillRect(largura * 0.15, altura * 0.35, largura * 0.7, altura * 0.06)
  ctx.fillRect(largura * 0.18, altura * 0.41, largura * 0.05, altura * 0.35)
  ctx.fillRect(largura * 0.77, altura * 0.41, largura * 0.05, altura * 0.35)
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(`Foto ${h % 97}`, 24, 52)
  return c.toDataURL('image/png')
}

function wav(segundos: number): string {
  const taxa = 8000
  const n = taxa * segundos
  const dados = new DataView(new ArrayBuffer(44 + n * 2))
  const escrever = (o: number, t: string) => [...t].forEach((ch, i) => dados.setUint8(o + i, ch.charCodeAt(0)))
  escrever(0, 'RIFF')
  dados.setUint32(4, 36 + n * 2, true)
  escrever(8, 'WAVEfmt ')
  dados.setUint32(16, 16, true)
  dados.setUint16(20, 1, true)
  dados.setUint16(22, 1, true)
  dados.setUint32(24, taxa, true)
  dados.setUint32(28, taxa * 2, true)
  dados.setUint16(32, 2, true)
  dados.setUint16(34, 16, true)
  escrever(36, 'data')
  dados.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) {
    const t = i / taxa
    const fala = Math.sin(t * 3) > -0.2 ? 1 : 0 // "frases" com pausas
    const v = fala * 0.25 * Math.sin(2 * Math.PI * (180 + 60 * Math.sin(t * 5)) * t)
    dados.setInt16(44 + i * 2, Math.round(v * 32767), true)
  }
  return URL.createObjectURL(new Blob([dados.buffer], { type: 'audio/wav' }))
}

async function videoFalso(): Promise<string> {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 360
  const ctx = c.getContext('2d')!
  const fluxo = c.captureStream(24)
  const gravador = new MediaRecorder(fluxo, { mimeType: 'video/webm' })
  const pedacos: Blob[] = []
  gravador.ondataavailable = (e) => pedacos.push(e.data)
  gravador.start(200)
  const inicio = performance.now()
  await new Promise<void>((pronto) => {
    const quadro = () => {
      const t = (performance.now() - inicio) / 1000
      ctx.fillStyle = `hsl(${(t * 60) % 360} 50% 40%)`
      ctx.fillRect(0, 0, 640, 360)
      ctx.fillStyle = '#fff'
      ctx.fillRect(80 + t * 120, 150, 200, 40)
      ctx.font = 'bold 32px sans-serif'
      ctx.fillText('Montagem do tampo', 20, 50)
      if (t < 2.5) requestAnimationFrame(quadro)
      else pronto()
    }
    quadro()
  })
  await new Promise<void>((pronto) => {
    gravador.onstop = () => pronto()
    gravador.stop()
  })
  for (const t of fluxo.getTracks()) t.stop()
  return URL.createObjectURL(new Blob(pedacos, { type: 'video/webm' }))
}

/** O "link assinado" de mentira de um caminho. */
export function arquivoFalso(caminho: string): Promise<string> {
  const enviado = enviados.get(caminho)
  if (enviado) return Promise.resolve(enviado)
  let p = prontos.get(caminho)
  if (!p) {
    if (caminho.includes('/00003001-')) p = videoFalso()
    else if (/\.(webm|ogg|m4a)$/.test(caminho)) p = Promise.resolve(wav(20))
    else if (/\.(webp|png|jpg|jpeg|gif)$/.test(caminho)) p = Promise.resolve(desenharFoto(caminho))
    else p = Promise.resolve(URL.createObjectURL(new Blob(['Arquivo de exemplo da vitrine'], { type: 'text/plain' })))
    prontos.set(caminho, p)
  }
  return p
}
