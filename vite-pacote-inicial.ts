import { gzipSync } from 'node:zlib'

/**
 * SESSAO-90 · UM método só de medir o JS inicial — o do navegador.
 *
 * O que o navegador baixa para abrir a plataforma é o que o `index.html`
 * montado manda baixar: o script de entrada (`<script type="module">`) e os
 * `<link rel="modulepreload">`. Antes havia dois números: o portão somava a
 * entrada e o que ela importa direto (gzip padrão, nível 6) e as sessões
 * mediam pelo `index.html` (gzip 9) — 242,4 × 250,8 KB na mesma montagem
 * (A-372). Agora o portão da montagem (`vite.config.ts`) e o roteiro
 * `npm run medir:inicial` usam ESTE arquivo: a mesma lista e o mesmo gzip.
 *
 * Teto 250 KB comprimidos (Lei de Desempenho §9): passou, a montagem falha.
 * Acima de 225 KB, a montagem passa com um aviso amarelo (⏳ provisória da
 * SESSAO-90): é a folga para a próxima mudança na casca.
 */
export const TETO_JS_INICIAL_KB = 250
export const AVISO_JS_INICIAL_KB = 225
/** O gzip único de toda medida (o nível máximo, o mais perto do que a CDN entrega). */
export const NIVEL_GZIP = 9

/** Os arquivos JS que o `index.html` manda baixar na abertura, na ordem, sem a barra inicial. */
export function arquivosIniciais(html: string): string[] {
  const nomes: string[] = []
  const guardar = (endereco: string | undefined) => {
    if (!endereco || /^(https?:)?\/\//.test(endereco)) return
    const nome = endereco.replace(/^\.?\//, '')
    if (!nomes.includes(nome)) nomes.push(nome)
  }
  for (const marca of html.match(/<script\b[^>]*>/g) ?? []) {
    if (/type=["']?module/.test(marca)) guardar(/\bsrc=["']?([^"'\s>]+)/.exec(marca)?.[1])
  }
  for (const marca of html.match(/<link\b[^>]*>/g) ?? []) {
    if (/rel=["']?modulepreload/.test(marca)) guardar(/\bhref=["']?([^"'\s>]+)/.exec(marca)?.[1])
  }
  return nomes
}

/** Tira a linha do mapa de fonte (só existe na montagem de medida) para o número não mudar com ele. */
export function semLinhaDoMapa(codigo: string): string {
  return codigo.replace(/\n?\/\/# sourceMappingURL=[^\n]*\s*$/, '')
}

export function bytesComprimidos(codigo: string): number {
  return gzipSync(semLinhaDoMapa(codigo), { level: NIVEL_GZIP }).length
}

export interface PesoDoArquivo {
  nome: string
  bruto: number
  comprimido: number
}

export interface MedidaInicial {
  arquivos: PesoDoArquivo[]
  bruto: number
  comprimido: number
  faltando: string[]
}

/** Mede o JS inicial a partir do `index.html` e de quem lê o código de cada arquivo. */
export function medirInicial(html: string, ler: (nome: string) => string | undefined): MedidaInicial {
  const arquivos: PesoDoArquivo[] = []
  const faltando: string[] = []
  for (const nome of arquivosIniciais(html)) {
    const codigo = ler(nome)
    if (codigo === undefined) {
      faltando.push(nome)
      continue
    }
    const limpo = semLinhaDoMapa(codigo)
    arquivos.push({ nome, bruto: Buffer.byteLength(limpo), comprimido: bytesComprimidos(limpo) })
  }
  return {
    arquivos,
    bruto: arquivos.reduce((s, a) => s + a.bruto, 0),
    comprimido: arquivos.reduce((s, a) => s + a.comprimido, 0),
    faltando,
  }
}

export function kb(bytes: number): string {
  return (bytes / 1024).toFixed(1)
}
