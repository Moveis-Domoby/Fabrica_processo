import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { bancoLocal } from './vitrine-s88/bancoLocal.mjs'

/**
 * A vitrine dos modelos do FACTORY (SESSAO-88): a tela Fábrica › Produtos › Modelos de
 * verdade com o BANCO LOCAL — o Postgres dentro do Node (PGlite) com todas as migrations,
 * a carga inicial dos 69 rascunhos (os anexos), o exemplo do pacote e móveis do Tiny de
 * mentira, atrás de um servidor de mentira. Nada sai do computador.
 *   npx vite --config vite.vitrine88.config.ts --port 5188
 *   (os anexos: ANEXOS_88=<pasta sessao-88-anexos>; sem eles, rascunhos sintéticos)
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s88', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s88/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/paginas/ProdutosModelos.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
