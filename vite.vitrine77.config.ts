import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * A vitrine do disparo pela Interleads (SESSAO-77): as telas de verdade com o
 * banco e o catálogo de MENTIRA — `@/lib/supabase` vira `vitrine-s77/supabaseFalso.ts`.
 * Nada sai daqui. Só para ver e fotografar; não entra no site.
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s77', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s77/supabaseFalso.ts', import.meta.url)) },
      { find: '@/chat/canais', replacement: fileURLToPath(new URL('./vitrine-s77/canaisFalsos.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
