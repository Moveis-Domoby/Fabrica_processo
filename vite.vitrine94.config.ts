import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'
import { apoiosDoPdf } from './vite-pdfjs.ts'
import { bancoLocal } from './vitrine-s94/bancoLocal.mjs'

/**
 * A vitrine da etiqueta da peça (SESSAO-94): o quadro da SECC, a janela do card, Modelos
 * e o 3D de verdade com o BANCO LOCAL (PGlite com todas as migrations, a carga dos móveis
 * puxados do FACTORY e um pedido de mentira na SECC). Nada sai do computador.
 *   npx vite --config vite.vitrine94.config.ts --port 5194
 *   (ANEXOS_88=<pasta sessao-88-anexos> e SAIDA_93=<pasta sessao-93-saida>)
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s94', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis(), apoiosDoPdf(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s94/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: {
    entries: ['index.html', '../src/kanban/janela/*.tsx', '../src/paginas/ProdutosModelos.tsx', '../src/paginas/ProdutosModelo3D.tsx', '../src/produtos/etiquetas/*.tsx'],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
