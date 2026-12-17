import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'
import { apoiosDoPdf } from './vite-pdfjs.ts'

/**
 * A vitrine das decisões do dono (SESSAO-75 — o modo espião): as telas de verdade com o banco de
 * mentira — `@/lib/supabase` vira `vitrine-s75/supabaseFalso.ts`. Só para
 * ver e fotografar; não entra no site (o `vite build` usa o vite.config.ts).
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s75', import.meta.url)),
  // o service worker dos avisos e o som moram na pasta pública do site
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis(), apoiosDoPdf()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s75/supabaseFalso.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
