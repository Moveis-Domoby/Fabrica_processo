import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'
import { apoiosDoPdf } from './vite-pdfjs.ts'
import { bancoLocal } from './vitrine-s86/bancoLocal.mjs'

/**
 * A vitrine do aviso urgente (SESSAO-86): as telas de verdade com o BANCO LOCAL (PGlite com
 * todas as migrations, inclusive as desta sessão) — nada sai do computador.
 *   npx vite --config vite.vitrine86.config.ts --port 5186
 *   /?eu=joao · /?eu=dono · /programacao?eu=rem · /avisos?eu=joao · /cargos?eu=dono
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s86', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis(), apoiosDoPdf(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s86/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/rotas/*.tsx', '../src/paginas/Cargos.tsx', '../src/paginas/ConfigAvisos.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
