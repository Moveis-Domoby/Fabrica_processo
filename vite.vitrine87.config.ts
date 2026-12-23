import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * A vitrine de Integrações (SESSAO-87): as telas de verdade com um SERVIDOR DE MENTIRA
 * (vitrine-s87/supabaseFalso.ts) — os estados do Admin, do João Lucas e do dono, e as
 * chaves que "ligam" só na memória da aba. Nada sai do computador; nenhuma chave real muda.
 *   npx vite --config vite.vitrine87.config.ts --port 5187
 *   /integracoes?eu=adm · /integracoes?eu=dono · /integracoes?eu=joao · /minimos?eu=adm
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s87', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s87/supabaseFalso.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
