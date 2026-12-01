import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * A vitrine do Chat 2.0 — arquivos e áudio (SESSAO-61; a da fundação é a vite.vitrine.config.ts): as telas de verdade com o banco de
 * mentira — `@/lib/supabase` vira `vitrine-s61/supabaseFalso.ts`. Só para
 * ver e fotografar; não entra no site (o `vite build` usa o vite.config.ts).
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s61', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s61/supabaseFalso.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
