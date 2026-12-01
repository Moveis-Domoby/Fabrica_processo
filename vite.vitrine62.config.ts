import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'

/**
 * A vitrine do Chat 2.0 com emojis e figurinhas (SESSAO-62): as telas de
 * verdade com o banco e o armazenamento de mentira (`vitrine-s62/`). Só para
 * ver e fotografar; não entra no site (o `vite build` usa o vite.config.ts).
 *
 *   npx vite --config vite.vitrine62.config.ts --port 5162
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s62', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s62/supabaseFalso.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
