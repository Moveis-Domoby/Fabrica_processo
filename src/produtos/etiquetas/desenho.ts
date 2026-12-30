import type { Etiqueta, FitaDaEtiqueta } from './montar'

/**
 * SESSAO-94 · O desenho da etiqueta de 100 × 50 mm (o modelo "Completa" do
 * FACTORY, reescrito): as posições em milímetros, como o Parizot arrumou — topo
 * com o projeto à esquerda e o móvel à direita sobre um traço; o número numa
 * caixa preta e o código de colagem numa caixa vazada ao lado (só na peça
 * colada); o nome e as medidas; o material; a fita (o desenho dos lados e o
 * texto); o QR à direita; o rodapé embaixo. A faixa do código de barras só
 * ocupa lugar quando a etiqueta traz um (a SESSAO-96).
 *
 * O texto que não cabe encolhe (a largura é medida com a mesma letra da
 * impressão). Sai HTML puro, para a página de impressão (`pagina.ts`).
 */

/** A largura de um texto, em vezes o tamanho da letra. */
export type Medidor = (texto: string, negrito: boolean) => number

export const FONTE_DA_ETIQUETA = '"Segoe UI", Arial, Helvetica, sans-serif'
export const LARGURA_MM = 100
export const ALTURA_MM = 50

/** Sem tela para medir (testes): a conta pelo número de letras. */
export const medidorAproximado: Medidor = (texto, negrito) => texto.length * (negrito ? 0.6 : 0.54)

/** O medidor de verdade: a mesma letra da impressão, num quadro de desenho fora da tela. */
export function medidorDoNavegador(): Medidor {
  if (typeof document === 'undefined') return medidorAproximado
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return medidorAproximado
  const memo = new Map<string, number>()
  return (texto, negrito) => {
    const k = (negrito ? 'b' : 'n') + texto
    let v = memo.get(k)
    if (v === undefined) {
      ctx.font = `${negrito ? '700 ' : ''}100px ${FONTE_DA_ETIQUETA}`
      v = ctx.measureText(texto).width / 100
      memo.set(k, v)
    }
    return v
  }
}

const n1 = (v: number) => Math.round(v * 100) / 100

export function escapar(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
}

/** O tamanho da letra para o texto caber na largura (encolhe até 45%). */
function cabe(medir: Medidor, texto: string, tamanho: number, largura: number, negrito: boolean): number {
  const l = medir(texto, negrito) * tamanho
  return l > largura ? Math.max(tamanho * 0.45, (tamanho * largura) / l) : tamanho
}

interface Caixa {
  x: number
  y: number
  w: number
  h: number
}

const estilo = (c: Caixa, extra = '') =>
  `left:${n1(c.x)}mm;top:${n1(c.y)}mm;width:${n1(c.w)}mm;height:${n1(c.h)}mm;${extra}`

function texto(
  medir: Medidor,
  c: Caixa,
  conteudo: string,
  tamanho: number,
  o: { negrito?: boolean; direita?: boolean; cinza?: boolean; html?: string } = {},
): string {
  if (!conteudo) return ''
  const fs = n1(cabe(medir, conteudo, tamanho, c.w, Boolean(o.negrito)))
  return (
    `<div class="e" style="${estilo(c, o.direita ? 'text-align:right;' : '')}">` +
    `<span style="font-size:${fs}mm;${o.negrito ? 'font-weight:700;' : ''}${o.cinza ? 'color:#555;' : ''}">` +
    `${o.html ?? escapar(conteudo)}</span></div>`
  )
}

function desenhoDaFita(f: FitaDaEtiqueta, c: Caixa, medir: Medidor): string {
  const h = c.h
  const r = Math.max(1.3, Math.min(3, f.proporcao || 2))
  const dw = n1(Math.min(h * r, c.w * 0.42))
  const g = 0.6
  const linha = (ligado: boolean, x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${ligado ? '#111' : '#9AA1AF'}" stroke-width="${ligado ? 1.2 : 0.25}"/>`
  // C1 embaixo, C2 em cima (os lados do comprimento); L1 à esquerda, L2 à direita
  const svg =
    `<svg viewBox="0 0 ${dw} ${n1(h)}" style="width:${dw}mm;height:${n1(h)}mm;flex:none">` +
    `<rect x="${g}" y="${g}" width="${n1(dw - 2 * g)}" height="${n1(h - 2 * g)}" fill="#F3F4F7"/>` +
    linha(f.lados.c2, 0, g, dw, g) +
    linha(f.lados.c1, 0, h - g, dw, h - g) +
    linha(f.lados.l1, g, 0, g, h) +
    linha(f.lados.l2, dw - g, 0, dw - g, h) +
    '</svg>'
  const larguraTexto = c.w - dw - 2
  const fs = Math.min(2.8, h * 0.3)
  const linhas = f.tem
    ? `<span style="display:block;font-weight:700;font-size:${n1(cabe(medir, f.cor, Math.min(3.6, h * 0.42), larguraTexto, true))}mm">${escapar(f.cor)}</span>` +
      `<span style="display:block;font-size:${n1(cabe(medir, f.resumo, fs * 0.9, larguraTexto, false))}mm">${escapar(f.resumo)}</span>`
    : `<span style="display:block;font-weight:700;font-size:${n1(cabe(medir, f.cor, fs, larguraTexto, true))}mm">${escapar(f.cor)}</span>`
  return (
    `<div class="e" style="${estilo(c)}"><div style="display:flex;gap:2mm;align-items:center;height:100%">` +
    `${svg}<div style="min-width:0">${linhas}</div></div></div>`
  )
}

export interface OpcoesDoDesenho {
  medir: Medidor
  /** O QR já desenhado (SVG) do texto pedido. */
  qr: (texto: string) => string
}

/** Uma etiqueta de 100 × 50 mm, em HTML (as posições em mm). */
export function htmlDaEtiqueta(e: Etiqueta, { medir, qr }: OpcoesDoDesenho): string {
  const W = LARGURA_MM
  const H = ALTURA_MM
  const M = 3
  let y0 = M * 0.8
  let y1 = H - M * 0.8
  const partes: string[] = []

  // topo: o projeto (pedido) à esquerda, o móvel à direita, e o traço
  const fh = 2.7
  const lw = W - 2 * M
  partes.push(texto(medir, { x: M, y: y0, w: lw * 0.6, h: fh * 1.25 }, e.topo, fh, { negrito: true }))
  partes.push(
    texto(medir, { x: M + lw * 0.6, y: y0, w: lw * 0.4, h: fh * 1.25 }, e.movel, fh, { direita: true, cinza: true }),
  )
  y0 += fh * 1.45
  partes.push(`<div class="e" style="${estilo({ x: M, y: y0, w: lw, h: 0.4 })}"><div style="border-top:.3mm solid #111"></div></div>`)
  y0 += 1.3

  // rodapé: [máquina · chapa ·] Pedido 14217 · **peça 12** de 31 [· cód.] · fita 19x045
  const ff = 2.5
  y1 -= ff * 1.25
  const antes = [e.maquina ?? '', e.chapa != null ? `chapa ${e.chapa}` : '', e.rodape.referencia].filter(Boolean)
  const depois = [e.codigo ? `cód. ${e.codigo}` : '', e.rodape.fita].filter(Boolean)
  const rodapeTexto = [...antes, `${e.rodape.peca} ${e.rodape.de}`, ...depois].join(' · ')
  const rodapeHtml = [
    ...antes.map(escapar),
    `<b>${escapar(e.rodape.peca)}</b> ${escapar(e.rodape.de)}`,
    ...depois.map(escapar),
  ].join(' · ')
  partes.push(texto(medir, { x: M, y: y1, w: lw, h: ff * 1.25 }, rodapeTexto, ff, { html: rodapeHtml }))
  y1 -= 0.8

  // a faixa do código de barras (só quando a etiqueta traz um — a SESSAO-96 desenha as barras)
  if (e.codigoDeBarras) {
    const hb = 8.5
    y1 -= hb
    partes.push(
      `<div class="e barras" data-codigo="${escapar(e.codigoDeBarras)}" style="${estilo({ x: M, y: y1, w: lw, h: hb }, 'display:flex;align-items:flex-end;justify-content:center;')}">` +
        `<span style="font-size:2mm">${escapar(e.codigoDeBarras)}</span></div>`,
    )
    y1 -= 1.2
  }

  const altura = Math.max(4, y1 - y0)
  const x0 = M
  let x1 = W - M

  // o QR, à direita, grande
  const q = Math.min(altura, 0.27 * W, 26)
  partes.push(`<div class="e qr" style="${estilo({ x: x1 - q, y: y0, w: q, h: q })}">${qr(e.qr)}</div>`)
  x1 -= q + 2

  // a coluna do meio: nome, medidas, material e fita (encolhe junto se não couber)
  type Item = { tipo: 'nome' | 'medidas' | 'material' | 'fita'; tamanho: number }
  const itens: Item[] = [
    { tipo: 'nome', tamanho: 6.2 },
    { tipo: 'medidas', tamanho: 4.4 },
    { tipo: 'material', tamanho: 3 },
  ]
  if (e.fita) itens.push({ tipo: 'fita', tamanho: 9.5 })
  const alt = (i: Item) => (i.tipo === 'fita' ? i.tamanho : i.tamanho * 1.25)
  const vao = 1.1
  const total = itens.reduce((t, i) => t + alt(i) + vao, 0)
  const f = total > altura ? Math.max(0.5, altura / total) : 1

  // o número na caixa preta (da altura do nome + medidas) e a colagem na caixa vazada ao lado
  const hb = (alt(itens[0]) + vao + alt(itens[1])) * f
  let bw = Math.min(hb * 1.3, (x1 - x0) * 0.32)
  let cw = e.colagem
    ? Math.min(Math.max(hb * 1.05, medir(e.colagem, true) * hb * 0.5 + hb * 0.4), (x1 - x0) * 0.24)
    : 0
  if (e.colagem && x1 - x0 - bw - cw < 26) {
    bw = Math.min(bw, hb * 0.95)
    cw = Math.min(cw, hb * 0.9)
  }
  const raioNum = n1(Math.min(bw, hb) * 0.14)
  const fsNum = n1(Math.min(hb * 0.72, (bw - 1.6) / Math.max(0.1, medir(e.numero, true))))
  partes.push(
    `<div class="e" style="${estilo({ x: x0, y: y0, w: bw, h: hb })}"><div class="num" style="border-radius:${raioNum}mm">` +
      `<b style="font-size:${fsNum}mm">${escapar(e.numero)}</b></div></div>`,
  )
  let recuo = bw
  if (e.colagem) {
    const borda = Math.min(cw, hb) * 0.075
    const fsCol = n1(Math.min(hb * 0.56, ((cw - borda * 2 - hb * 0.16) / Math.max(0.1, medir(e.colagem, true))) * 0.97))
    partes.push(
      `<div class="e" style="${estilo({ x: x0 + bw + 1.2, y: y0, w: cw, h: hb })}"><div class="col" style="border:${n1(borda)}mm solid #111;border-radius:${n1(Math.min(cw, hb) * 0.14)}mm">` +
        `<b style="font-size:${fsCol}mm">${escapar(e.colagem)}</b></div></div>`,
    )
    recuo += 1.2 + cw
  }
  recuo += 1.6

  let y = y0
  itens.forEach((i, j) => {
    const xa = j < 2 ? x0 + recuo : x0
    const h = alt(i) * f
    const c = { x: xa, y, w: x1 - xa, h }
    if (i.tipo === 'fita' && e.fita) partes.push(desenhoDaFita(e.fita, { x: x0, y, w: x1 - x0, h }, medir))
    else if (i.tipo === 'nome') partes.push(texto(medir, c, e.nome, i.tamanho * f, { negrito: true }))
    else if (i.tipo === 'medidas') partes.push(texto(medir, c, e.medidas, i.tamanho * f))
    else if (i.tipo === 'material') partes.push(texto(medir, c, e.material, i.tamanho * f))
    y += (alt(i) + vao) * f
  })

  return `<div class="etq">${partes.join('')}</div>`
}

/** O estilo das etiquetas (vale na tela e na impressão). */
export const CSS_DA_ETIQUETA =
  `.etq{position:relative;overflow:hidden;background:#fff;color:#111;flex:none;width:${LARGURA_MM}mm;height:${ALTURA_MM}mm;` +
  `font-family:${FONTE_DA_ETIQUETA};box-sizing:border-box}` +
  '.etq .e{position:absolute;white-space:nowrap;overflow:hidden;line-height:1.25}' +
  '.etq .e>span{display:block;line-height:1.25}.etq .qr svg{display:block;width:100%;height:100%}' +
  '.etq .num{height:100%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center}' +
  '.etq .col{height:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center}' +
  '.etq .num b,.etq .col b{line-height:1;font-weight:700}'
