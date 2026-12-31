/**
 * SESSAO-102 · O ajudante ÚNICO dos testes de velocidade da bateria do banco.
 *
 * O PC é dividido (outras mesas, o navegador, o build): uma medida acima do teto nem
 * sempre é lentidão do código. O ajudante mede; se passar do teto, mede de novo ALI
 * MESMO (no mesmo ponto do banco de teste, sem fechar transação nenhuma), até 3 vezes,
 * com pausas crescentes. Vale a melhor medida; todas saem na tela. Nenhum teto muda.
 *
 *   const ok = await velocidade('a lista responde no teto', async () => medirAlgo(), (ms) => ms < 50)
 *
 * - `medir(tentativa)` devolve a medida (número em ms ou um objeto com vários números).
 *   Erro dentro dele é FUNCIONAMENTO: sobe na hora, sem segunda chance.
 * - `passou(medida)` diz se a medida cabe no teto. Só velocidade: o funcionamento
 *   (índice usado, contagem certa) vai num `conferir` próprio, que não repete.
 * - `opcoes.texto(medida)` formata a medida na linha; `opcoes.tentativas` (padrão 3);
 *   `opcoes.antesDeRepetir(n)` roda antes da medida n (2 ou 3): desfaz a que gravou.
 * - Medição que GRAVA só pode repetir se a repetição não mudar as conferências seguintes:
 *   quem chama desfaz a tentativa (ponto de volta) ou prepara outra igual dentro do `medir`.
 *
 * Reprovou nas 3: conta como VELOCIDADE no placar (o condutor soma e mostra em separado).
 * `velocidade.agora()` e `velocidade.tempoDoPlano(plano)` são os únicos relógios da
 * bateria: a varredura do fim acusa teste que mede tempo por fora do ajudante.
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const PAUSAS_MS = [0, 1000, 3000] // antes da 1ª, da 2ª e da 3ª medida
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

export const agora = () => performance.now()

/** O "Execution Time" de um EXPLAIN ANALYZE: linhas (texto ou { 'QUERY PLAN' }), texto inteiro ou o JSON. */
export function tempoDoPlano(plano) {
  if (plano && !Array.isArray(plano) && typeof plano === 'object' && 'Execution Time' in plano) return Number(plano['Execution Time'])
  const linhas = Array.isArray(plano) ? plano.map((l) => (typeof l === 'string' ? l : l['QUERY PLAN'])) : String(plano).split('\n')
  const m = /Execution Time: ([\d.]+) ms/.exec(linhas.find((l) => /Execution Time/.test(String(l))) ?? '')
  return m ? Number(m[1]) : NaN
}

const umaCasa = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)
const textoPadrao = (m) => {
  if (typeof m === 'number') return `${m.toFixed(1)} ms`
  if (m && typeof m === 'object') return JSON.stringify(m, (k, v) => umaCasa(v))
  return String(m)
}

/** O placar do processo (cada programa da bateria tem o seu). */
export const placar = { medidas: 0, reprovadas: 0, salvasNaRepeticao: 0 }

export function criarVelocidade(conferir) {
  async function velocidade(descricao, medir, passou, opcoes = {}) {
    const { texto = textoPadrao, tentativas = 3, antesDeRepetir } = opcoes
    const medidas = []
    let ok = false
    for (let i = 0; i < tentativas && !ok; i += 1) {
      if (i && antesDeRepetir) await antesDeRepetir(i + 1) // desfaz a tentativa que gravou
      if (PAUSAS_MS[i]) await pausa(PAUSAS_MS[i])
      const m = await medir(i + 1)
      medidas.push(m)
      ok = Boolean(passou(m))
    }
    placar.medidas += 1
    if (ok && medidas.length > 1) placar.salvasNaRepeticao += 1
    if (!ok) placar.reprovadas += 1
    const linha = medidas.map(texto).join(' → ')
    const nota = ok ? (medidas.length > 1 ? ` (passou na ${medidas.length}ª medida)` : '') : ` — VELOCIDADE: acima do teto nas ${medidas.length} medidas`
    conferir(ok, `⏱ ${descricao} · ${linha}${ok ? nota : ''}`, ok ? '' : nota.slice(3))
    return ok
  }
  velocidade.agora = agora
  velocidade.tempoDoPlano = tempoDoPlano
  return velocidade
}

/**
 * A linha que o condutor lê no fim de cada programa (e a de gente, logo acima).
 * `falhas` é o total do programa: o que não é velocidade é funcionamento.
 */
export function imprimirPlacar(falhas) {
  const funcionamento = Math.max(0, falhas - placar.reprovadas)
  console.log(`\n  ⏱ testes de velocidade: ${placar.medidas} · reprovados por velocidade: ${placar.reprovadas} · salvos na repetição: ${placar.salvasNaRepeticao}`)
  console.log(`@@placar ${JSON.stringify({ velocidade: placar.reprovadas, funcionamento, medidas: placar.medidas, salvas: placar.salvasNaRepeticao })}`)
}

/**
 * A trava para o futuro: teste da bateria que mede tempo por fora do ajudante.
 * Devolve a lista "arquivo:linha" (vazia = tudo certo).
 */
export async function medidasPorFora(raiz) {
  const pasta = path.join(raiz, 'supabase/testes')
  const arquivos = ['testar-migrations.mjs', 'bloco-s61.mjs', 'bloco-s62-figurinhas.mjs', 'so-bloco.mjs',
    ...(await readdir(path.join(pasta, 'blocos'))).filter((a) => a.endsWith('.mjs')).map((a) => `blocos/${a}`),
    'permissoes/provas.mjs', 'permissoes/espiao.mjs', 'permissoes/espiao-escrita.mjs', 'permissoes/cenarios.mjs',
    'permissoes/excecoes.mjs', 'permissoes/montar-banco.mjs', 'permissoes/ponte.mjs', 'permissoes/retrato.mjs']
  const RELOGIO = new RegExp(['performance' + '\\.now', 'process\\.' + 'hrtime', 'Execution' + ' Time', 'console\\.' + 'time\\('].join('|'))
  const achados = []
  for (const a of arquivos) {
    let texto
    try { texto = await readFile(path.join(pasta, a), 'utf8') } catch { continue }
    texto.split('\n').forEach((l, i) => { if (RELOGIO.test(l)) achados.push(`${a}:${i + 1}`) })
  }
  return achados
}
