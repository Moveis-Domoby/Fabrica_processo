import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'
import { apoiosDoPdf } from './vite-pdfjs.ts'
import { bancoLocal } from './vitrine-s80/bancoLocal.mjs'

/**
 * A vitrine da mensagem da véspera (SESSAO-80): as telas de verdade com o BANCO LOCAL
 * — o Postgres dentro do Node (PGlite) com todas as migrations, atrás de um
 * servidor de mentira (portas, armário e avisos ao vivo). Nada sai do computador.
 *   npx vite --config vite.vitrine80.config.ts --port 5187 → o banco já nasce semeado
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s80', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis(), apoiosDoPdf(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s80/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/kanban/janela/*.tsx', '../src/rotas/*.tsx', '../src/paginas/ConfigMensagensEntrega.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
