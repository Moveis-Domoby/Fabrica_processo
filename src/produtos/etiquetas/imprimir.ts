import { CSS_DA_ETIQUETA, escapar, htmlDaEtiqueta, medidorDoNavegador, type Medidor } from './desenho'
import type { Etiqueta } from './montar'
import { qrSvg } from './qr'

/**
 * SESSAO-94 · A página de impressão das etiquetas: uma página só com elas, que
 * abre numa janela própria e chama a impressão sozinha.
 *  - rolo: `@page` de 100 × 50 mm, margem zero, uma etiqueta por página;
 *  - folha A4 (para quem não tem a impressora de rolo): 10 por folha, em grade
 *    de 2 × 5, com o tracejado de cortar.
 * Este arquivo (e o QR) só baixa no clique de imprimir — um pedaço próprio.
 */

export type Papel = 'rolo' | 'a4'

export const POR_FOLHA_A4 = 10

export function avisoDaPagina(quantas: number, papel: Papel): string {
  const n = quantas === 1 ? '1 etiqueta' : `${quantas} etiquetas`
  if (papel === 'a4') {
    const folhas = Math.ceil(quantas / POR_FOLHA_A4)
    return (
      `${n} de 100 × 50 mm em ${folhas === 1 ? '1 folha A4' : `${folhas} folhas A4`} (até ${POR_FOLHA_A4} por folha). ` +
      'Se a janela de impressão não abrir sozinha, aperte Ctrl+P. Na impressora: papel A4, retrato e escala 100%.'
    )
  }
  return (
    `${n} de 100 × 50 mm. Se a janela de impressão não abrir sozinha, aperte Ctrl+P. ` +
    'Na impressora: papel do tamanho da etiqueta, margens "nenhuma" e escala 100%.'
  )
}

/** A página inteira (HTML), pronta para a janela de impressão. */
export function paginaDeImpressao(etiquetas: Etiqueta[], papel: Papel, medir: Medidor = medidorDoNavegador()): string {
  const html = etiquetas.map((e) => htmlDaEtiqueta(e, { medir, qr: qrSvg }))
  const a4 = papel === 'a4'
  let corpo: string
  if (a4) {
    const folhas: string[] = []
    for (let i = 0; i < html.length; i += POR_FOLHA_A4) folhas.push(`<section class="folha">${html.slice(i, i + POR_FOLHA_A4).join('')}</section>`)
    corpo = folhas.join('')
  } else {
    corpo = `<div class="rolo">${html.join('')}</div>`
  }
  const css =
    (a4 ? '@page{size:A4 portrait;margin:4mm}' : '@page{size:100mm 50mm;margin:0}') +
    'html,body{margin:0;padding:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    CSS_DA_ETIQUETA +
    (a4
      ? '.folha{display:grid;grid-template-columns:100mm 100mm;gap:2mm;align-content:start;break-after:page;page-break-after:always}' +
        '.folha:last-child{break-after:auto;page-break-after:auto}.folha .etq{outline:.15mm dashed #999}'
      : '.rolo .etq{break-after:page;page-break-after:always}.rolo .etq:last-child{break-after:auto;page-break-after:auto}') +
    '@media screen{body{background:#D9DBE2;padding:14px}.rolo,.folha{display:flex;flex-wrap:wrap;gap:10px}' +
    '.folha{display:grid;margin-bottom:14px}.etq{box-shadow:0 1px 6px rgba(0,0,0,.25)}' +
    `.av{font:14px ${'"Segoe UI", Arial, sans-serif'};margin:0 0 12px;color:#252B35}}` +
    '@media print{.av{display:none}}'
  return (
    '<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><title>Etiquetas das peças</title>' +
    `<style>${css}</style></head><body><p class="av"><b>${escapar(avisoDaPagina(etiquetas.length, papel))}</b></p>${corpo}</body></html>`
  )
}

/**
 * Escreve a página na janela (aberta no clique, para o navegador não bloquear)
 * e chama a impressão quando a letra estiver pronta.
 */
export async function imprimirNaJanela(janela: Window, etiquetas: Etiqueta[], papel: Papel): Promise<void> {
  const html = paginaDeImpressao(etiquetas, papel)
  janela.document.open()
  janela.document.write(html)
  janela.document.close()
  try {
    await janela.document.fonts?.ready
  } catch {
    // sem a lista de letras: imprime assim mesmo
  }
  janela.focus()
  janela.setTimeout(() => janela.print(), 300)
}
