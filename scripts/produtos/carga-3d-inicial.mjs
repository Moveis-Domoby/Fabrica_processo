/**
 * SESSAO-89 · A CARGA DO 3D DOS 5 MÓVEIS QUE JÁ TÊM FORMA PRONTA (autorizada
 * pelo dono em 23/12/2026, 10:50: "Carregar os 5 já").
 *
 * Lê `<anexos>/formas3d/<código>.json` (o nome do arquivo é o código do modelo) e,
 * para cada um: confere se o modelo existe e se a versão 0 é da carga inicial;
 * passa a forma pelo MESMO validador da porta (supabase/functions/_shared/forma3d.ts);
 * confere as medidas da forma com as do modelo (folga de 15 mm — recusa e diz
 * qual não bateu); grava o arquivo da forma no armário privado e põe o caminho na
 * versão 0, pelo mesmo caminho da porta (`carregarForma3d`).
 *
 * Rodar duas vezes não duplica nem muda nada (o caminho é a impressão da forma).
 * NÃO aprova nada, NÃO liga nada, NÃO toca outra versão.
 *
 * Uso (em produção, SÓ pelo publicador, depois do banco no ar):
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/produtos/carga-3d-inicial.mjs [--anexos <pasta>]
 *   (as duas variáveis vêm do ambiente; o roteiro nunca as imprime)
 * Só conferir, sem gravar nada (com as variáveis, confere também contra o banco):
 *   node scripts/produtos/carga-3d-inicial.mjs --seco [--anexos <pasta>]
 * No ensaio local a bateria do banco chama `rodarCarga3d` com a porta do banco de
 * teste (supabase/testes/blocos/sessao-89-forma3d.mjs).
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PACOTE = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
const FORMA = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/forma3d.ts')).href)

/** A pasta padrão dos anexos (na pasta principal do projeto). */
export const ANEXOS_PADRAO = path.join(RAIZ, '_escritorio/handoffs/sessao-89-anexos')

/** As formas dos anexos: [{ codigo, forma }]. */
export async function lerFormas(pastaAnexos = ANEXOS_PADRAO) {
  const pasta = path.join(pastaAnexos, 'formas3d')
  const arquivos = (await readdir(pasta)).filter((f) => /^[a-z0-9-]{4,40}\.json$/.test(f)).sort()
  const formas = []
  for (const f of arquivos) formas.push({ codigo: f.replace(/\.json$/, ''), forma: JSON.parse(await readFile(path.join(pasta, f), 'utf8')) })
  return formas
}

/** Grava cada forma. Devolve os resultados e a contagem. */
export async function rodarCarga3d(porta, formas, { seco = false, aoGravar } = {}) {
  const resultados = []
  for (const { codigo, forma } of formas) {
    const r = await PACOTE.carregarForma3d(porta, codigo, forma, { seco })
    resultados.push(r)
    aoGravar?.(r)
  }
  const contar = (k) => resultados.filter((r) => r.resultado === k).length
  return {
    resultados,
    gravadas: contar('gravada'),
    ja_tinham: contar('ja_tinha'),
    conferidas: contar('conferida'),
    recusadas: resultados.filter((r) => r.resultado === 'recusada'),
  }
}

// ----------------------------------------------------------------------------- a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  const i = process.argv.indexOf('--anexos')
  const pasta = i > 0 ? path.resolve(process.argv[i + 1]) : ANEXOS_PADRAO
  const seco = process.argv.includes('--seco')
  const formas = await lerFormas(pasta)
  // a conferência que não depende do banco: o formato e as medidas lidas da forma
  for (const { codigo, forma } of formas) {
    const falha = FORMA.validarForma3d(forma)
    const m = falha ? null : FORMA.medidasDaForma(forma)
    console.log(`  ${falha ? '✘' : '✔'} ${codigo} ${forma.nome ?? ''} — ${falha ? `${falha.campo}: ${falha.erro}` : `${m.largura} × ${m.altura} × ${m.profundidade} mm`}`)
  }
  const url = process.env.SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) {
    if (seco) {
      console.log(`${formas.length} formas lidas (sem o banco: a conferência do modelo e das medidas fica para quando houver as variáveis).`)
      process.exit(0)
    }
    console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (nunca no código nem na linha de comando à vista).')
    process.exit(1)
  }
  const { createClient } = await import('@supabase/supabase-js')
  const cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
  const contas = await rodarCarga3d(PACOTE.portaDaCarga3dDoSupabase(cliente), formas, {
    seco,
    aoGravar: (r) => console.log(`  ${r.resultado} ${r.codigo} ${r.nome ?? ''}${r.motivo ? ` — ${r.motivo}` : ''}`),
  })
  console.log(
    `${seco ? '(seco) Conferidas' : 'Gravadas'}: ${seco ? contas.conferidas : contas.gravadas} · já tinham: ${contas.ja_tinham} · recusadas: ${contas.recusadas.length}`,
  )
  if (contas.recusadas.length) process.exit(1)
}
