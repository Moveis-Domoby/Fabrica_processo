import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { dadosEmojis } from './vite-dados-emojis.ts'

/**
 * SESSAO-72: a vitrine dos recursos dentro da chamada (vitrine-s72/main.tsx) —
 * montagem de PRODUÇÃO (sem o modo estrito de desenvolvimento, que monta a sala
 * duas vezes), o chat com o banco de mentira da SESSAO-71 e a passagem /lk
 * para a API de administração do servidor de chamadas LOCAL (silenciar,
 * tirar). Só para a mesa: não entra no site.
 *
 *   npx vite build --config vite.vitrine72.config.ts
 *   npx vite preview --config vite.vitrine72.config.ts --port 5172 --strictPort
 */
const passagem = {
  '/lk': {
    target: 'http://127.0.0.1:7880',
    changeOrigin: true,
    rewrite: (p: string) => p.replace(/^\/lk/, ''),
  },
}

export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s72', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), dadosEmojis()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s71/supabaseFalso.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] }, proxy: passagem },
  preview: { proxy: passagem },
  build: {
    outDir: fileURLToPath(new URL('../tmp-s72/dist-vitrine72', import.meta.url)),
    emptyOutDir: true,
  },
})
