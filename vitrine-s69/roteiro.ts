/**
 * SESSAO-68 (portão de qualidade, item 5): o roteiro do navegador em fases, para
 * repetir IGUAL em 375, 768 e 1280. Só na vitrine (dados de mentira na memória
 * da aba); a mesa chama `window.roteiro68.fase(n)` e tira o print entre as fases.
 * Cada fase devolve o que aconteceu e as idas ao "banco" (window.__idas).
 */
type Rel = Record<string, unknown>
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const idas = () => (window as unknown as { __idas: string[] }).__idas
const zerar = () => ((window as unknown as { __idas: string[] }).__idas = [])
const botoes = (raiz: ParentNode = document) => [...raiz.querySelectorAll<HTMLButtonElement>('button')]
const rotulo = (b: Element) => (b.getAttribute('aria-label') || b.textContent || '').trim()
const achar = (re: RegExp, raiz: ParentNode = document) => botoes(raiz).find((b) => re.test(rotulo(b)) && !b.disabled)
const ultimoDialogo = () => [...document.querySelectorAll<HTMLElement>('[role=dialog]')].at(-1)!
const mensagens = () => [...document.querySelectorAll<HTMLElement>('[data-mensagem]')]
function digitar(el: HTMLInputElement | HTMLTextAreaElement, v: string) {
  const p = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(p, 'value')!.set!.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
async function png(cor: string, nome: string): Promise<File> {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 420
  const g = c.getContext('2d')!
  g.fillStyle = cor
  g.fillRect(0, 0, 640, 420)
  g.fillStyle = '#fff'
  g.font = '48px sans-serif'
  g.fillText('TESTE AGENTE', 120, 220)
  const b = await new Promise<Blob>((r) => c.toBlob((x) => r(x!), 'image/png'))
  return new File([b], nome, { type: 'image/png' })
}
function porArquivo(input: HTMLInputElement, f: File) {
  const dt = new DataTransfer()
  dt.items.add(f)
  input.files = dt.files
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
async function enviarDialogo() {
  achar(/^Enviar \d+ arquivo/, ultimoDialogo())?.click()
  await espera(1500)
}
async function abrirConversa(nome: RegExp) {
  const b = [...document.querySelectorAll<HTMLElement>('li button')].find((x) => nome.test(x.textContent ?? ''))
  b?.click()
  await espera(1200)
}
async function menuDa(m: HTMLElement) {
  m.querySelector<HTMLButtonElement>('button[aria-label="Ações da mensagem"]')!.click()
  await espera(350)
}
async function itemDoMenu(re: RegExp) {
  const i = [...document.querySelectorAll<HTMLElement>('[role=menuitem]')].find((e) => re.test(e.textContent ?? ''))
  i?.click()
  await espera(500)
  return Boolean(i)
}

const fases: Record<number, () => Promise<Rel>> = {
  /** 1 · abrir a conversa (1 ida) e rolar ao topo: +10 (1 ida) */
  async 1() {
    zerar()
    await abrirConversa(/Montagem/)
    const abrir = [...idas()]
    const antes = mensagens().length
    zerar()
    const rol = document.querySelector<HTMLElement>('[role=log][aria-label="Mensagens"]')!
    rol.scrollTop = 0
    await espera(1500)
    return { abrir, mensagensAoAbrir: antes, aoChegarNoTopo: [...idas()], depois: mensagens().length }
  },
  /** 2 · foto, print colado e documento */
  async 2() {
    const rel: Rel = {}
    porArquivo(document.querySelector<HTMLInputElement>('input[type=file][accept="image/*,video/*"]')!, await png('#2b6cb0', 'foto.png'))
    await espera(1000)
    zerar()
    await enviarDialogo()
    rel.foto = [...idas()]
    const ta = document.querySelector('textarea')!
    ta.focus()
    const dt = new DataTransfer()
    dt.items.add(await png('#2f855a', 'print.png'))
    ta.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    await espera(1000)
    zerar()
    await enviarDialogo()
    rel.print = [...idas()]
    const doc = new File([new Blob(['%PDF-1.4 TESTE AGENTE'], { type: 'application/pdf' })], 'relatorio-teste.pdf', { type: 'application/pdf' })
    porArquivo([...document.querySelectorAll<HTMLInputElement>('input[type=file]')].find((i) => !i.accept)!, doc)
    await espera(1000)
    zerar()
    await enviarDialogo()
    rel.documento = [...idas()]
    rel.ultimas = mensagens().slice(-3).map((m) => (m.querySelector('img') ? '[imagem] ' : '') + (m.innerText || '').slice(0, 40))
    return rel
  },
  /** 3 · áudio: gravar, pausar, ouvir, enviar (o microfone é um tom de mentira) */
  async 3() {
    navigator.mediaDevices.getUserMedia = async () => {
      const ac = new AudioContext()
      const o = ac.createOscillator()
      const d = ac.createMediaStreamDestination()
      o.connect(d)
      o.start()
      return d.stream
    }
    achar(/^Gravar áudio$/)!.click()
    await espera(2000)
    const gravando = botoes().map(rotulo).filter((t) => /Pausar|Descartar|Enviar o áudio/.test(t))
    achar(/Pausar a gravação/)?.click()
    await espera(700)
    const pausado = botoes().map(rotulo).filter((t) => /Ouvir|Continuar|Enviar o áudio|Descartar/.test(t))
    achar(/Ouvir o que foi gravado/)?.click()
    await espera(1000)
    zerar()
    achar(/Enviar o áudio/)?.click()
    await espera(2000)
    return { gravando, pausado, envio: [...idas()], ultima: (mensagens().at(-1)?.innerText ?? '').slice(0, 30) }
  },
  /** 4 · emoji (Enter envia no computador; no toque, o botão) e figurinha */
  async 4() {
    achar(/^Emojis e figurinhas$/)!.click()
    await espera(1500)
    const emoji = botoes().find((b) => /😀/.test(b.textContent ?? '') && (b.textContent ?? '').length < 4)
    emoji?.click()
    await espera(400)
    zerar()
    const enviar = achar(/^Enviar( a mensagem)?$/)
    if (enviar) enviar.click()
    else document.querySelector('textarea')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await espera(1000)
    const emojiIdas = [...idas()]
    if (!achar(/^Figurinhas$/)) {
      achar(/^Emojis e figurinhas$/)!.click()
      await espera(1000)
    }
    zerar()
    achar(/^Figurinhas$/)?.click()
    await espera(1500)
    const abrirAba = [...idas()]
    zerar()
    botoes().find((b) => /figurinha/i.test(b.getAttribute('aria-label') ?? '') && b.querySelector('img'))?.click()
    await espera(1500)
    return { emoji: emoji?.textContent, emojiIdas, abrirAba, figurinha: [...idas()], ultimaTemImagem: Boolean(mensagens().at(-1)?.querySelector('img')) }
  },
  /** 5 · reagir, favoritar, fixar, responder, encaminhar */
  async 5() {
    const alvo = () => mensagens().find((m) => (m.innerText ?? '').includes('😀'))!
    zerar()
    await menuDa(alvo())
    botoes().find((b) => /^Reagir com/.test(b.getAttribute('aria-label') ?? ''))?.click()
    await espera(500)
    await menuDa(alvo())
    const fav = await itemDoMenu(/^Favoritar/)
    await menuDa(alvo())
    const fix = await itemDoMenu(/Fixar na conversa/)
    await menuDa(alvo())
    const resp = await itemDoMenu(/^Responder/)
    const ta = document.querySelector('textarea')!
    digitar(ta, 'TESTE AGENTE: respondendo')
    await espera(200)
    const enviar = achar(/^Enviar( a mensagem)?$/)
    if (enviar) enviar.click()
    else ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await espera(1200)
    const r = mensagens().find((m) => (m.innerText ?? '').includes('TESTE AGENTE: respondendo'))!
    await menuDa(r)
    await itemDoMenu(/Encaminhar/)
    await espera(500)
    const d = ultimoDialogo()
    ;[...d.querySelectorAll<HTMLElement>('button,label,[role=checkbox]')].find((e) => /Bruno Lima/.test(e.textContent ?? ''))?.click()
    await espera(300)
    achar(/^Encaminhar \(/, d)?.click()
    await espera(1000)
    return { favoritou: fav, fixou: fix, respondeu: resp, idas: [...idas()] }
  },
  /** 6 · enquete (pelo clipe) e votar */
  async 6() {
    achar(/^Anexar arquivo$/)!.click()
    await espera(350)
    await itemDoMenu(/Enquete/)
    await espera(500)
    const d = ultimoDialogo()
    const campos = [...d.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type=text], input:not([type]), textarea')]
    digitar(campos[0], 'TESTE AGENTE: qual turno?')
    digitar(campos[1], 'Manhã')
    digitar(campos[2], 'Tarde')
    await espera(300)
    zerar()
    achar(/^(Enviar|Criar|Publicar)/, d)?.click()
    await espera(1300)
    const ult = mensagens().at(-1)!
    ;[...ult.querySelectorAll<HTMLElement>('button,[role=radio],label')].find((b) => /Manhã/.test(b.textContent ?? ''))?.click()
    await espera(900)
    return { idas: [...idas()], enquete: (mensagens().at(-1)?.innerText ?? '').slice(0, 90) }
  },
  /** 7 · dados do grupo: promover, rebaixar, o criador e "Desligadas" (os botões somem) */
  async 7() {
    achar(/^Dados do grupo$/)!.click()
    await espera(900)
    const painel = document.querySelector<HTMLElement>('aside[aria-label="Dados do grupo"]')!
    const linha = (n: string) => [...painel.querySelectorAll<HTMLElement>('li')].find((l) => (l.textContent ?? '').includes(n))!
    zerar()
    linha('Bruno Lima').querySelector('button')!.click()
    await espera(350)
    await itemDoMenu(/Tornar administrador/)
    await espera(600)
    const promovido = linha('Bruno Lima').innerText
    linha('Bruno Lima').querySelector('button')!.click()
    await espera(350)
    await itemDoMenu(/Deixar de ser administrador/)
    await espera(600)
    const rebaixado = linha('Bruno Lima').innerText
    linha('Criador').querySelector('button')?.click()
    await espera(350)
    const menuDoCriador = [...document.querySelectorAll('[role=menuitem]')].map((e) => e.textContent)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await espera(300)
    ;[...painel.querySelectorAll<HTMLElement>('label,button,[role=radio]')].find((e) => /^Desligadas/.test((e.textContent ?? '').trim()))?.click()
    await espera(900)
    achar(/^Fechar/, painel)?.click()
    await espera(500)
    const ligar = botoes().map(rotulo).filter((x) => /^Ligar \(|^Chamada de vídeo|^Entrar$|Ligar de volta/.test(x))
    return { idas: [...idas()], promovido, rebaixado, menuDoCriador, botoesDeLigarDepoisDeDesligar: ligar }
  },
  /** 8 · canal de avisos: "Li e estou ciente" (e nenhum botão de ligar) */
  async 8() {
    await abrirConversa(/Avisos gerais/)
    zerar()
    achar(/Li e estou ciente/)?.click()
    await espera(900)
    const ligar = botoes().map(rotulo).filter((x) => /^Ligar \(|^Chamada de vídeo/.test(x))
    return { idas: [...idas()], botoesDeLigarNoCanal: ligar }
  },
  /** 9 · um funcionário cria um grupo (a configuração "todos") */
  async 9() {
    achar(/^Novo grupo, explorar e canais$/)!.click()
    await espera(350)
    await itemDoMenu(/^Novo grupo/)
    await espera(600)
    let d = ultimoDialogo()
    for (const n of ['Ana Souza', 'Bruno Lima']) {
      ;[...d.querySelectorAll<HTMLElement>('button,label,[role=checkbox],[role=option]')].find((e) => (e.textContent ?? '').includes(n))?.click()
      await espera(150)
    }
    achar(/^Seguir/, d)?.click()
    await espera(600)
    d = ultimoDialogo()
    digitar(d.querySelector<HTMLInputElement>('input[type=text], input:not([type])')!, 'TESTE AGENTE — grupo do funcionário')
    await espera(300)
    zerar()
    achar(/^Criar/, d)?.click()
    await espera(1500)
    return { idas: [...idas()], aberto: (document.querySelector('[role=log]')?.parentElement?.innerText ?? '').slice(0, 80) }
  },
}

;(window as unknown as { roteiro68: unknown }).roteiro68 = {
  fase: async (n: number) => {
    try {
      return await fases[n]()
    } catch (e) {
      return { erro: e instanceof Error ? e.message : String(e) }
    }
  },
}
