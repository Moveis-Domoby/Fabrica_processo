/**
 * As regras da formatação estilo WhatsApp (SESSAO-60), sem desenho: os
 * blocos de um texto e o link seguro. O desenho é formatacao.tsx.
 */
/** Só http(s) vira link (www. ganha https://). */
export function enderecoSeguro(link: string): string | null {
  const url = link.startsWith('www.') ? `https://${link}` : link
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

export type Bloco =
  | { tipo: 'paragrafo'; linhas: string[] }
  | { tipo: 'lista'; ordenada: boolean; itens: string[]; inicio: number }
  | { tipo: 'citacao'; linhas: string[] }
  | { tipo: 'codigo'; texto: string }

/** As linhas viram blocos: parágrafo, lista, citação e bloco de código. */
export function blocosDoTexto(texto: string): Bloco[] {
  const linhas = texto.replace(/\r\n/g, '\n').split('\n')
  const blocos: Bloco[] = []
  let i = 0
  while (i < linhas.length) {
    const linha = linhas[i]
    // bloco de código: ``` sozinho numa linha abre e fecha
    if (/^```\s*$/.test(linha)) {
      const fim = linhas.findIndex((l, j) => j > i && /^```\s*$/.test(l))
      if (fim > i) {
        blocos.push({ tipo: 'codigo', texto: linhas.slice(i + 1, fim).join('\n') })
        i = fim + 1
        continue
      }
    }
    const item = /^\s*[-•*]\s+(.*)$/.exec(linha)
    const numero = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(linha)
    const citacao = /^>\s?(.*)$/.exec(linha)
    const anterior = blocos[blocos.length - 1]
    if (item && !/^\s*\*\S.*\*\s*$/.test(linha)) {
      if (anterior?.tipo === 'lista' && !anterior.ordenada) anterior.itens.push(item[1])
      else blocos.push({ tipo: 'lista', ordenada: false, itens: [item[1]], inicio: 1 })
    } else if (numero) {
      if (anterior?.tipo === 'lista' && anterior.ordenada) anterior.itens.push(numero[2])
      else blocos.push({ tipo: 'lista', ordenada: true, itens: [numero[2]], inicio: Number(numero[1]) })
    } else if (citacao) {
      if (anterior?.tipo === 'citacao') anterior.linhas.push(citacao[1])
      else blocos.push({ tipo: 'citacao', linhas: [citacao[1]] })
    } else if (anterior?.tipo === 'paragrafo') {
      anterior.linhas.push(linha)
    } else {
      blocos.push({ tipo: 'paragrafo', linhas: [linha] })
    }
    i++
  }
  return blocos
}

