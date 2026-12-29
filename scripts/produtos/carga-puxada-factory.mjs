/**
 * SESSAO-93 · A CARGA DOS MÓVEIS PUXADOS DO FACTORY (autorizada pelo dono em 23/12/2026,
 * 22:25 — "rodar as outras peças em 3D" — e 22:35 — "A fila roda o leitor no seu PC").
 *
 * Lê os pacotes que o puxador gravou (scripts/produtos/puxar-do-factory/puxar.mjs →
 * `<saida>/<código>.json`; o resumo.json fica de fora) e grava cada um pelo MESMO caminho
 * da porta (`receberPacote`, o mesmo validador): a versão nova, COMPLETA (peças, forma 3D
 * e resumo), na situação "Esperando aprovação", com a origem "puxada do FACTORY". As peças
 * viram linhas no banco junto com a versão.
 *
 * NÃO aprova nada, NÃO liga nada, NÃO toca a versão 0 nem outra versão. Rodar duas vezes
 * não duplica nada: o mesmo pacote tem a mesma impressão digital e volta "repetido".
 *
 * Uso (em produção, SÓ pelo publicador, depois do banco e da função no ar):
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/produtos/carga-puxada-factory.mjs [--seco] [--saida <pasta>]
 *   (as duas variáveis vêm do ambiente; o roteiro nunca as imprime)
 * `--seco`: confere tudo (o validador e, com as variáveis, o banco: novo, repetido ou
 * conflito) e não grava nada. No ensaio local a bateria do banco chama `rodarCargaPuxada`
 * com a porta do banco de teste (supabase/testes/blocos/sessao-93-pecas.mjs).
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PACOTE = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)

/** A pasta padrão da saída do puxador (na pasta principal do projeto). */
export const SAIDA_PADRAO = path.join(RAIZ, '_escritorio/handoffs/sessao-93-saida')

/** Os pacotes da saída do puxador, em ordem de código. */
export async function lerPacotes(pasta = SAIDA_PADRAO) {
  const arquivos = (await readdir(pasta)).filter((f) => /^[a-z0-9-]{4,40}\.json$/.test(f) && !f.startsWith('resumo')).sort()
  const pacotes = []
  for (const f of arquivos) {
    const texto = await readFile(path.join(pasta, f), 'utf8')
    pacotes.push({ arquivo: f, pacote: JSON.parse(texto), bytes: new TextEncoder().encode(texto).length })
  }
  return pacotes
}

/**
 * Grava (ou, com `seco`, só confere) cada pacote. Devolve as contas e o resultado de cada um.
 * `porta` = a porta do pacote (a de verdade ou a do ensaio); sem porta e `seco`, só o validador.
 */
export async function rodarCargaPuxada(porta, pacotes, { seco = false, aoGravar } = {}) {
  const contas = { novos: 0, repetidos: 0, conflitos: [], recusados: [], pecas: 0, resultados: [] }
  for (const { pacote: p, bytes } of pacotes) {
    const codigo = p?.modelo?.codigo ?? '(sem código)'
    let r
    const falha = PACOTE.validarPacote(p)
    if (falha) r = { codigo, resultado: 'recusado', motivo: `${falha.campo}: ${falha.erro}` }
    else if (seco) {
      if (!porta) r = { codigo, resultado: 'conferido' }
      else {
        const c = await porta.conferir(codigo, p.modelo.versao, await PACOTE.impressaoDoPacote(p))
        r = { codigo, resultado: c.acao === 'novo' ? 'novo' : c.acao === 'repetido' ? 'repetido' : 'conflito', ultima_versao: c.ultima_versao }
      }
    } else {
      const resp = await PACOTE.receberPacote(porta, p, bytes, { origem: 'puxada_factory', chaveId: null })
      if (resp.status === 201) r = { codigo, resultado: 'novo', situacao: resp.corpo.situacao }
      else if (resp.status === 200) r = { codigo, resultado: 'repetido', situacao: resp.corpo.situacao }
      else if (resp.status === 409) r = { codigo, resultado: 'conflito', ultima_versao: resp.corpo.ultima_versao, motivo: resp.corpo.erro }
      else r = { codigo, resultado: 'recusado', motivo: resp.corpo.erro }
    }
    r.nome = p?.modelo?.nome
    r.versao = p?.modelo?.versao
    r.pecas = falha ? 0 : PACOTE.pecasDaVersao(p).length
    if (r.resultado === 'novo' || r.resultado === 'conferido') {
      contas.novos += 1
      contas.pecas += r.pecas
    } else if (r.resultado === 'repetido') contas.repetidos += 1
    else if (r.resultado === 'conflito') contas.conflitos.push(r)
    else contas.recusados.push(r)
    contas.resultados.push(r)
    aoGravar?.(r)
  }
  return contas
}

// ----------------------------------------------------------------------------- a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  const i = process.argv.indexOf('--saida')
  const pasta = i > 0 ? path.resolve(process.argv[i + 1]) : SAIDA_PADRAO
  const seco = process.argv.includes('--seco')
  const pacotes = await lerPacotes(pasta)
  console.log(`${pacotes.length} pacotes em ${pasta}`)
  const url = process.env.SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  let porta = null
  if (url && chave) {
    const { createClient } = await import('@supabase/supabase-js')
    porta = PACOTE.portaDoSupabase(createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }))
  } else if (!seco) {
    console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (nunca no código nem na linha de comando à vista).')
    process.exit(1)
  }
  const contas = await rodarCargaPuxada(porta, pacotes, {
    seco,
    aoGravar: (r) => console.log(`  ${r.resultado} ${r.codigo} ${r.nome ?? ''} (versão ${r.versao}, ${r.pecas} peças)${r.motivo ? ` — ${r.motivo}` : ''}`),
  })
  console.log(
    `${seco ? '(seco) ' : ''}Novos: ${contas.novos} · já existiam: ${contas.repetidos} · conflitos: ${contas.conflitos.length} · recusados: ${contas.recusados.length} · peças ${seco ? 'a gravar' : 'gravadas'}: ${contas.pecas}`,
  )
  if (contas.recusados.length || contas.conflitos.length) process.exit(1)
}
