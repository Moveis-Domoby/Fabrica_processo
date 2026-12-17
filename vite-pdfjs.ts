import { createReadStream, existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { Plugin } from 'vite'

/**
 * SESSAO-73 · os apoios do pdf.js servidos pelo próprio site (nunca de CDN): os
 * decodificadores de imagem (PDF escaneado em JBIG2/JPEG 2000) e as fontes
 * padrão (PDF sem a fonte dentro). Só baixam quando um PDF precisa. Moram em
 * `assets/pdfjs-<versão>/` — o nome muda com a versão, então o cache de um ano
 * do `vercel.json` vale. O site monta o endereço em src/kanban/anexos/pdf.ts.
 */
const raiz = path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'))
const versao = (JSON.parse(readFileSync(path.join(raiz, 'package.json'), 'utf8')) as { version: string }).version
const BASE = `assets/pdfjs-${versao}`
const NECESSARIO = /^(jbig2\.wasm|openjpeg\.wasm|qcms_bg\.wasm|.+\.(pfb|ttf))$/

const arquivos = ['wasm', 'standard_fonts'].flatMap((pasta) =>
  readdirSync(path.join(raiz, pasta))
    .filter((n) => NECESSARIO.test(n))
    .map((n) => `${pasta}/${n}`),
)

export function apoiosDoPdf(): Plugin {
  return {
    name: 'apoios-do-pdf',
    configureServer(servidor) {
      servidor.middlewares.use(`/${BASE}`, (req, res, proximo) => {
        const nome = (req.url ?? '').split('?')[0].slice(1)
        const caminho = path.join(raiz, nome)
        if (!arquivos.includes(nome) || !existsSync(caminho)) return proximo()
        res.setHeader('Content-Type', nome.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream')
        createReadStream(caminho).pipe(res)
      })
    },
    generateBundle() {
      for (const nome of arquivos) {
        this.emitFile({ type: 'asset', fileName: `${BASE}/${nome}`, source: readFileSync(path.join(raiz, nome)) })
      }
    },
  }
}
