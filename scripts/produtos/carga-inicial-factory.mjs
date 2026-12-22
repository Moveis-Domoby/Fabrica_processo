/**
 * SESSAO-88 · A CARGA INICIAL DOS 69 MODELOS DA PASTA DOMOBY (rascunhos).
 *
 * Lê o catálogo leve da Carga do FACTORY (catalogo-domoby.json + as fotos) e monta
 * 69 pacotes PARCIAIS — sem peças: código (as 8 letras), nome, linha, medidas,
 * peso e a foto. Grava pelo MESMO validador e pelo MESMO caminho da porta da API
 * (supabase/functions/_shared/pacote-do-movel.ts), com a situação "rascunho", a
 * origem "carga inicial" e a versão 0 (o retrato de antes da 1ª exportação do
 * FACTORY, que pode então mandar a versão 1 — D-702). Rodar duas vezes não
 * duplica: o mesmo pacote tem a mesma impressão digital e volta "repetido".
 *
 * NÃO liga nenhum produto e NÃO aprova nada (ligar é com as pessoas — D-707).
 *
 * Uso (em produção, SÓ pelo publicador, depois do banco e da função no ar):
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/produtos/carga-inicial-factory.mjs [--anexos <pasta>]
 *   (as duas variáveis vêm do ambiente; o roteiro nunca as imprime)
 * Só conferir, sem gravar nada:
 *   node scripts/produtos/carga-inicial-factory.mjs --seco [--anexos <pasta>]
 * No ensaio local a bateria do banco chama `rodarCarga` com a porta do banco de
 * teste (supabase/testes/blocos/sessao-88-modelos.mjs).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PACOTE = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)

/** A pasta padrão dos anexos (na pasta principal do projeto). */
export const ANEXOS_PADRAO = path.join(RAIZ, '_escritorio/handoffs/sessao-88-anexos')

/** Os 69 pacotes parciais, prontos para o caminho da porta. */
export async function montarPacotesDaCarga(pastaAnexos = ANEXOS_PADRAO) {
  const catalogo = JSON.parse(await readFile(path.join(pastaAnexos, 'catalogo-domoby.json'), 'utf8'))
  const pacotes = []
  for (const m of catalogo.modelos) {
    const foto = m.foto ? (await readFile(path.join(pastaAnexos, m.foto))).toString('base64') : null
    pacotes.push({
      formato: 'domoby-movel',
      versao_formato: 1,
      origem: { programa: 'CARGA INICIAL', versao_programa: '2026.12.16', instalacao: 'carga-inicial' },
      modelo: {
        codigo: m.codigo,
        nome: m.nome,
        linha: m.linha ?? null,
        versao: 0,
        alterado_em: '2026-12-16T00:00:00-03:00',
      },
      medidas_mm: { largura: m.largura_mm, altura: m.altura_mm, profundidade: m.profundidade_mm },
      peso_kg: m.peso_kg,
      pecas: [],
      ferragens: [],
      forma3d: null,
      ficha_transporte: null,
      foto_png_base64: foto,
    })
  }
  return pacotes
}

/** Grava cada pacote pelo caminho da porta. Devolve a contagem por resultado. */
export async function rodarCarga(porta, pacotes, { aoGravar } = {}) {
  const contas = { novos: 0, repetidos: 0, pulados: [], recusados: [] }
  for (const p of pacotes) {
    const texto = JSON.stringify(p)
    const r = await PACOTE.receberPacote(porta, p, new TextEncoder().encode(texto).length, {
      origem: 'carga_inicial',
      chaveId: null,
      cargaInicial: true,
    })
    if (r.status === 201) contas.novos += 1
    else if (r.status === 200) contas.repetidos += 1
    // o FACTORY já mandou uma versão deste código: o rascunho não tem mais o que fazer
    else if (r.status === 409) contas.pulados.push(p.modelo.codigo)
    else contas.recusados.push({ codigo: p.modelo.codigo, status: r.status, ...r.corpo })
    aoGravar?.(p, r)
  }
  return contas
}

// ----------------------------------------------------------------------------- a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  const i = process.argv.indexOf('--anexos')
  const pasta = i > 0 ? path.resolve(process.argv[i + 1]) : ANEXOS_PADRAO
  const pacotes = await montarPacotesDaCarga(pasta)
  const falhas = pacotes
    .map((p) => [p.modelo.codigo, PACOTE.validarPacote(p, { cargaInicial: true })])
    .filter(([, f]) => f)
  console.log(`${pacotes.length} pacotes montados; ${pacotes.length - falhas.length} passam no validador.`)
  for (const [codigo, f] of falhas) console.log(`  ✘ ${codigo} — ${f.campo}: ${f.erro}`)
  if (falhas.length) process.exit(1)
  if (process.argv.includes('--seco')) process.exit(0)

  const url = process.env.SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) {
    console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (nunca no código nem na linha de comando à vista).')
    process.exit(1)
  }
  const { createClient } = await import('@supabase/supabase-js')
  const cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
  const contas = await rodarCarga(PACOTE.portaDoSupabase(cliente), pacotes, {
    aoGravar: (p, r) => console.log(`  ${r.status} ${p.modelo.codigo} ${p.modelo.nome}`),
  })
  console.log(`Novos: ${contas.novos} · já existiam: ${contas.repetidos} · pulados (o FACTORY já mandou): ${contas.pulados.length} · recusados: ${contas.recusados.length}`)
  if (contas.recusados.length) {
    console.log(JSON.stringify(contas.recusados, null, 1))
    process.exit(1)
  }
}
