import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { bancoLocal } from './vitrine-s96/bancoLocal.mjs'

/**
 * A vitrine do corte no card (SESSAO-96): os cards da CNC e da SECC com a linha das
 * chapas, a tela "Chapas" (no computador e no tablet, com o PIN) e o bloco "Corte" da
 * janela do card, com o BANCO LOCAL — o PGlite com todas as migrations e os projetos
 * dos anexos (14218 e 14214) mandados pelo MESMO caminho da porta, mais um projeto de
 * Minimarcenaria de mentira (sem nome de cliente). O armário com a regra de leitura de
 * verdade. Nada sai do computador.
 *   npx vite --config vite.vitrine96.config.ts --port 5196
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s96', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s96/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/kanban/corte/PainelChapas.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
