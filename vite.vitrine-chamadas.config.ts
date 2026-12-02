import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * SESSAO-68 (portão de qualidade): as vitrines das chamadas (SESSAO-63) e da
 * gravação (SESSAO-64) numa MONTAGEM DE PRODUÇÃO — sem o modo estrito de
 * desenvolvimento do React (que monta e desmonta a sala duas vezes e faz o
 * serviço de chamadas avisar "Abort connection attempt…" no console).
 * Só para a mesa: não entra no site (o `vite build` do site usa vite.config.ts).
 *
 *   npx vite build --config vite.vitrine-chamadas.config.ts
 *   npx vite preview --config vite.vitrine-chamadas.config.ts --port 5179
 *   → /vitrine-s63/index.html?quem=ana · /vitrine-s64/index.html?quem=ana
 */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [react(), tailwindcss()],
  resolve: { alias: [{ find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) }] },
  build: {
    outDir: fileURLToPath(new URL('../../../tmp-s68/dist-vitrine-chamadas', import.meta.url)),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        s63: fileURLToPath(new URL('./vitrine-s63/index.html', import.meta.url)),
        s64: fileURLToPath(new URL('./vitrine-s64/index.html', import.meta.url)),
      },
    },
  },
})
