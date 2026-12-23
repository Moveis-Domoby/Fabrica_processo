import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { bancoLocal } from './vitrine-s89/bancoLocal.mjs'

/**
 * A vitrine do 3D dos modelos (SESSAO-89): Fábrica › Produtos › Modelos e o endereço do 3D
 * de verdade com o BANCO LOCAL — o PGlite com todas as migrations, a carga inicial dos 69
 * rascunhos (os anexos da 88), a carga do 3D dos 5 (os anexos da 89) e o exemplo do pacote,
 * atrás de um servidor de mentira; o armário com a REGRA de leitura de verdade (cada
 * download pergunta ao banco como quem está logado). Nada sai do computador.
 *   npx vite --config vite.vitrine89.config.ts --port 5189
 *   (ANEXOS_88=<pasta sessao-88-anexos> e ANEXOS_89=<pasta sessao-89-anexos>)
 */
export default defineConfig({
  root: fileURLToPath(new URL('./vitrine-s89', import.meta.url)),
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [react(), tailwindcss(), bancoLocal()],
  resolve: {
    alias: [
      { find: '@/lib/supabase', replacement: fileURLToPath(new URL('./vitrine-s89/supabaseLocal.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: { entries: ['index.html', '../src/paginas/ProdutosModelos.tsx', '../src/paginas/ProdutosModelo3D.tsx'] },
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
