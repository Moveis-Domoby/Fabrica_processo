/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'
import { apoiosDoPdf } from './vite-pdfjs.ts'
import { AVISO_JS_INICIAL_KB, NIVEL_GZIP, TETO_JS_INICIAL_KB, kb, medirInicial } from './vite-pacote-inicial.ts'

/**
 * A versão desta montagem (ajuste do dono, 14/10 noite): quem ficou com a
 * plataforma aberta desde antes de uma atualização continuava na versão velha
 * (as duas rotas no mesmo dia "não funcionavam" por isso). A montagem grava a
 * versão num arquivo pequeno (`versao.json`) que a tela confere quando a pessoa
 * troca de tela ou volta à aba.
 *
 * ↩️ SESSAO-48 (frente 5 — "a plataforma recarrega sozinha"): a versão era o
 * COMMIT, embutido no pedaço de entrada. Todo commit — até um só de
 * documentação — trocava o nome da entrada e, em cascata, o de 89 dos 215
 * arquivos (todo pedaço que importa a entrada): depois de cada publicação, a
 * tela aberta recebia "versão nova" e, ao abrir uma tela ou janela ainda não
 * carregada, o pedaço antigo já não existia (recarga na hora). Agora a versão
 * é o CÓDIGO MONTADO: um resumo dos nomes de todos os arquivos (os nomes já
 * trazem o resumo do conteúdo) e do index.html — o mesmo código dá a mesma
 * versão e os mesmos nomes; mudar qualquer pedaço, o CSS ou o index.html muda
 * a versão. A página sabe a própria versão pelo index.html que a carregou
 * (`<meta name="domoby-versao">`), nunca pelo pedaço de entrada (seria
 * circular: a entrada faz parte do resumo).
 */
const META_VERSAO = 'domoby-versao'

function versaoDaMontagem(nomes: string[], html: string): string {
  const resumo = createHash('sha256')
  for (const nome of [...nomes].sort()) resumo.update(`${nome}\n`)
  resumo.update(html)
  return resumo.digest('hex').slice(0, 12)
}

/**
 * O TETO do pacote inicial (SESSAO-32 · Lei de Desempenho §9): o JS que o
 * navegador baixa para abrir a plataforma não passa de 250 KB comprimidos.
 * Passou, a montagem FALHA (e o site não sobe): a tela nova vira pedaço
 * próprio antes de publicar.
 *
 * ↪️ SESSAO-90: UM método só de medir — o do navegador: o script de entrada e
 * os `modulepreload` do `index.html` montado, com o mesmo gzip do roteiro
 * `npm run medir:inicial` (os dois usam `vite-pacote-inicial.ts`). Acima de
 * 225 KB a montagem passa com um aviso amarelo (a folga acabando).
 */

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // SESSAO-62: os dados dos emojis em português, servidos pelo próprio site
    dadosEmojis(),
    // SESSAO-73: os decodificadores e as fontes do pdf.js, servidos pelo próprio site
    apoiosDoPdf(),
    {
      name: 'versao-do-app',
      apply: 'build',
      generateBundle: {
        // depois de todos: o index.html e o CSS já estão no pacote
        order: 'post',
        handler(_opcoes, pacote) {
          const pagina = pacote['index.html']
          if (!pagina || pagina.type !== 'asset') {
            this.error('versao-do-app: o index.html não está no pacote')
          }
          const html =
            typeof pagina.source === 'string'
              ? pagina.source
              : new TextDecoder().decode(pagina.source)
          const nomes = Object.keys(pacote).filter((n) => n !== 'index.html' && n !== 'versao.json')
          const versao = versaoDaMontagem(nomes, html)
          if (html.split('</head>').length !== 2) {
            this.error('versao-do-app: o index.html precisa de exatamente um </head>')
          }
          pagina.source = html.replace(
            '</head>',
            `  <meta name="${META_VERSAO}" content="${versao}" />\n  </head>`,
          )
          this.emitFile({
            type: 'asset',
            fileName: 'versao.json',
            source: JSON.stringify({ versao }),
          })
        },
      },
    },
    {
      name: 'teto-do-pacote-inicial',
      apply: 'build',
      generateBundle: {
        // depois de todos: o index.html já está no pacote, com os modulepreload
        order: 'post',
        handler(_opcoes, pacote) {
          const pagina = pacote['index.html']
          if (!pagina || pagina.type !== 'asset') {
            this.error('teto-do-pacote-inicial: o index.html não está no pacote')
          }
          const html =
            typeof pagina.source === 'string' ? pagina.source : new TextDecoder().decode(pagina.source)
          const medida = medirInicial(html, (nome) => {
            const arquivo = pacote[nome]
            return arquivo?.type === 'chunk' ? arquivo.code : undefined
          })
          if (medida.faltando.length) {
            this.error(`teto-do-pacote-inicial: o index.html cita arquivos que não estão no pacote: ${medida.faltando.join(', ')}`)
          }
          const total = medida.comprimido / 1024
          const resumo = `JS inicial: ${kb(medida.comprimido)} KB comprimidos (gzip ${NIVEL_GZIP}, pelo index.html) em ${medida.arquivos.length} arquivos — teto ${TETO_JS_INICIAL_KB} KB, aviso ${AVISO_JS_INICIAL_KB} KB`
          if (total > TETO_JS_INICIAL_KB) {
            this.error(`${resumo} — divida a tela nova em pedaço próprio (Lei de Desempenho §9). Detalhe: npm run medir:inicial`)
          }
          if (total > AVISO_JS_INICIAL_KB) {
            // amarelo: a montagem passa, mas a folga está acabando
            console.warn(`
[33m⚠️  ${resumo} — acima do aviso: a próxima mudança na casca pode reprovar. Detalhe: npm run medir:inicial[0m`)
          } else {
            console.log(`
${resumo}`)
          }
        },
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // acessível de tablet/celular na rede do galpão (D-06)
    host: true,
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/teste/setup.ts'],
    css: true,
    // SESSAO-65 (revisão r1): a suíte inteira em paralelo numa máquina carregada
    // estourava os 5 s padrão em testes que sozinhos levam 1–4 s
    testTimeout: 15_000,
  },
})
