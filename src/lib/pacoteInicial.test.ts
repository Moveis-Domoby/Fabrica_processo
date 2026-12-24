import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { arquivosIniciais, medirInicial } from '../../vite-pacote-inicial'

/**
 * SESSAO-90 · a dieta do pacote inicial.
 *
 * 1. A poda depende do `sideEffects` do package.json: ele diz que os módulos
 *    do site NÃO têm efeito colateral, menos os listados. Sem isso, o barril
 *    `@/componentes/ui` levava para a casca todo componente usado por alguma
 *    tela (a lista de seleção, as janelas…). Quem importa um módulo SÓ pelo
 *    efeito (`import './x'`) precisa dele na lista — senão a montagem o apaga
 *    em silêncio. Este teste reprova o esquecimento.
 * 2. O método único de medir: o script e os modulepreload do index.html.
 */
const RAIZ = path.resolve(__dirname, '../..')
const SRC = path.join(RAIZ, 'src')

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = path.join(pasta, nome)
    if (statSync(caminho).isDirectory()) return arquivos(caminho)
    return /\.(ts|tsx)$/.test(nome) && !/\.test\.tsx?$/.test(nome) && !caminho.includes(`${path.sep}teste${path.sep}`)
      ? [caminho]
      : []
  })
}

function resolver(de: string, alvo: string): string {
  const base = alvo.startsWith('@/') ? path.join(SRC, alvo.slice(2)) : path.resolve(path.dirname(de), alvo)
  for (const fim of ['', '.ts', '.tsx', `${path.sep}index.ts`]) {
    try {
      if (statSync(base + fim).isFile()) return base + fim
    } catch {
      // tenta o próximo
    }
  }
  return base
}

describe('a poda do pacote (sideEffects)', () => {
  const pacote = JSON.parse(readFileSync(path.join(RAIZ, 'package.json'), 'utf8')) as { sideEffects?: string[] }
  const comEfeito = (pacote.sideEffects ?? []).filter((p) => !p.startsWith('*'))

  it('o package.json declara os módulos com efeito colateral (e o CSS)', () => {
    expect(Array.isArray(pacote.sideEffects)).toBe(true)
    expect(pacote.sideEffects).toContain('*.css')
    for (const p of comEfeito) expect(statSync(path.join(RAIZ, p)).isFile()).toBe(true)
  })

  it('todo import só pelo efeito (sem nome) aponta para um módulo da lista', () => {
    const faltando: string[] = []
    for (const arquivo of arquivos(SRC)) {
      const texto = readFileSync(arquivo, 'utf8')
      for (const m of texto.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) {
        const alvo = m[1]
        if (alvo.endsWith('.css') || !(alvo.startsWith('.') || alvo.startsWith('@/'))) continue
        const resolvido = path.relative(RAIZ, resolver(arquivo, alvo)).split(path.sep).join('/')
        if (!comEfeito.some((p) => p.replace(/^\.\//, '') === resolvido)) {
          faltando.push(`${path.relative(RAIZ, arquivo)} → ${resolvido}`)
        }
      }
    }
    expect(faltando).toEqual([])
  })
})

describe('o método único de medir o JS inicial', () => {
  const html = `<!doctype html><html><head>
    <script type="module" crossorigin src="/assets/index-A1.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/supabase-B2.js">
    <link rel="modulepreload" crossorigin href="/assets/react-C3.js">
    <link rel="stylesheet" crossorigin href="/assets/index-D4.css">
    <link rel="modulepreload" href="/assets/react-C3.js">
  </head></html>`

  it('conta o script de entrada e os modulepreload, sem repetir e sem o CSS', () => {
    expect(arquivosIniciais(html)).toEqual(['assets/index-A1.js', 'assets/supabase-B2.js', 'assets/react-C3.js'])
  })

  it('soma o comprimido de cada arquivo e avisa o que falta', () => {
    const codigo: Record<string, string> = {
      'assets/index-A1.js': 'console.log("a".repeat(100))\n//# sourceMappingURL=index-A1.js.map\n',
      'assets/react-C3.js': 'export const x = 1',
    }
    const medida = medirInicial(html, (nome) => codigo[nome])
    expect(medida.arquivos.map((a) => a.nome)).toEqual(['assets/index-A1.js', 'assets/react-C3.js'])
    expect(medida.faltando).toEqual(['assets/supabase-B2.js'])
    // a linha do mapa de fonte não entra na conta
    expect(medida.arquivos[0].bruto).toBe('console.log("a".repeat(100))'.length)
    expect(medida.comprimido).toBe(medida.arquivos[0].comprimido + medida.arquivos[1].comprimido)
  })
})
