import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { bancoLocal } from './vitrine-s83/bancoLocal.mjs'

/**
 * A vitrine do Painel do vendedor (SESSAO-83): Comercial › Painel do vendedor de verdade
 * (Meus clientes e Meus resultados) com o BANCO LOCAL — o Postgres dentro do Node (PGlite)
 * com todas as migrations e clientes, pedidos e entregas INVENTADOS, atrás de um servidor
 * de mentira. Nada sai do computador.
 *   npx vite --config vite.vitrine83.config.ts --port 5183
 *   ?eu=adm (o Admin, vê todos) · ?eu=ven (a vendedora Ana) · ?eu=ven2 (o vendedor Bruno)
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s83', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s83/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/comercial/paginas/PainelVendedor.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
