import { fileURLToPath, URL } from 'node:url'
import { mergeConfig } from 'vite'
import base from './vite.config.ts'

/**
 * SESSAO-76 · O app do AMBIENTE DE TESTE DAS PERMISSÕES (npm run teste:permissoes).
 * O mesmo código do site, apontado para o "Supabase de mentira" do próprio
 * computador. O endereço vem do comando (uma pasta de ambiente só dele): o
 * .env.local desta pasta NÃO é lido — o app nunca conhece a Supabase da fábrica.
 * Cada porta tem o próprio cache (duas mesas ao mesmo tempo não se atrapalham).
 */
const pastaEnv = process.env.TESTE_PERMISSOES_ENVDIR
if (!pastaEnv) throw new Error('Suba pelo comando: npm run teste:permissoes')
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.VITE_SUPABASE_URL ?? '')) throw new Error('O ambiente de teste só aponta para o próprio computador.')

export default mergeConfig(base, {
  envDir: pastaEnv,
  cacheDir: fileURLToPath(new URL(`./node_modules/.vite-teste-${process.env.TESTE_PERMISSOES_PORTA ?? 'x'}`, import.meta.url)),
  server: { host: '127.0.0.1' },
})
