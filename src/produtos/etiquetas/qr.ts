import qrcode from 'qrcode-generator'

/**
 * SESSAO-94 · O QR da etiqueta, gerado no próprio navegador (sem serviço de fora).
 * A biblioteca é a `qrcode-generator` (MIT, ~11 KB comprimida), que só baixa no
 * pedaço da impressão. Correção de erro "M" (aguenta ~15% da etiqueta riscada)
 * e uma margem de 1 módulo dentro do quadrado (o resto da etiqueta é branco).
 *
 * O mesmo texto vira o mesmo desenho: guardado, para 30 cards do mesmo móvel
 * não calcularem o mesmo QR 30 vezes.
 */
const guardados = new Map<string, string>()

export function qrSvg(texto: string): string {
  const pronto = guardados.get(texto)
  if (pronto) return pronto
  const q = qrcode(0, 'M')
  q.addData(texto, 'Byte')
  q.make()
  const n = q.getModuleCount()
  const margem = 1
  let caminho = ''
  for (let r = 0; r < n; r++) {
    // os módulos escuros seguidos da mesma linha viram um retângulo só
    let c = 0
    while (c < n) {
      if (!q.isDark(r, c)) {
        c++
        continue
      }
      const inicio = c
      while (c < n && q.isDark(r, c)) c++
      caminho += `M${inicio + margem} ${r + margem}h${c - inicio}v1h${inicio - c}z`
    }
  }
  const lado = n + 2 * margem
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges">` +
    `<rect width="${lado}" height="${lado}" fill="#fff"/><path d="${caminho}" fill="#111"/></svg>`
  if (guardados.size > 5000) guardados.clear()
  guardados.set(texto, svg)
  return svg
}
