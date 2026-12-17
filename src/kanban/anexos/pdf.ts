import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import urlDoTrabalhador from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { miniaturaDe } from '@/chat/midia/imagem'
import type { MiniaturaPronta } from '@/chat/midia/imagem'
import { LADO_DA_MINIATURA } from './miniatura'

/**
 * SESSAO-73: o pdf.js — pedaço PRÓPRIO, só baixa ao abrir (ou anexar) um PDF.
 * O navegador do tablet Android não mostra PDF dentro da página, então a
 * plataforma desenha. A montagem "legacy" é a que roda nos navegadores mais
 * antigos dos tablets. O trabalho pesado fica num worker (a tela não trava).
 */
pdfjs.GlobalWorkerOptions.workerSrc = urlDoTrabalhador
const APOIOS = `/assets/pdfjs-${pdfjs.version}`

export type Pdf = PDFDocumentProxy
export type PaginaPdf = PDFPageProxy

/** Começa a abrir; `destroy()` larga tudo (a pessoa fechou ou passou adiante). */
export function abrirPdf(fonte: { url: string } | { data: ArrayBuffer }) {
  return pdfjs.getDocument({
    ...fonte,
    wasmUrl: `${APOIOS}/wasm/`,
    standardFontDataUrl: `${APOIOS}/standard_fonts/`,
  })
}

/** O canvas do tablet tem limite de memória: acima disto a página sai menos nítida, nunca em branco. */
const MAXIMO_DE_PIXELS = 12_000_000

/** Desenha a página com `largura` px de tela (já × a densidade) num canvas novo. */
export function desenharPagina(pagina: PaginaPdf, largura: number) {
  const natural = pagina.getViewport({ scale: 1 })
  const teto = Math.sqrt(MAXIMO_DE_PIXELS / (natural.width * natural.height))
  const viewport = pagina.getViewport({ scale: Math.min(largura / natural.width, teto) })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const tarefa = pagina.render({ canvas, viewport })
  return { canvas, pronto: tarefa.promise, cancelar: () => tarefa.cancel() }
}

/** A miniatura do PDF = a página 1 (desenhada no dobro e reduzida: o traço fino não some). */
export async function miniaturaDoPdf(pdf: Pdf): Promise<MiniaturaPronta> {
  const pagina = await pdf.getPage(1)
  const natural = pagina.getViewport({ scale: 1 })
  const { canvas, pronto } = desenharPagina(
    pagina,
    (2 * LADO_DA_MINIATURA * natural.width) / Math.max(natural.width, natural.height),
  )
  await pronto
  const m = await miniaturaDe(canvas, canvas.width, canvas.height, LADO_DA_MINIATURA)
  canvas.width = canvas.height = 0
  return { ...m, largura: Math.max(1, Math.round(natural.width)), altura: Math.max(1, Math.round(natural.height)) }
}
