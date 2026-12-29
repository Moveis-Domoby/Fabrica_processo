/**
 * SESSAO-96 · O ROTEIRO DO PC: LEVA OS PROJETOS DE CORTE DO FACTORY ATÉ A PORTA.
 *
 * Para a primeira carga e para quando o n8n estiver fora. Lê a pasta `Projetos` do
 * FACTORY (padrão: G:\Meu Drive\FACTORY\Projetos), pega o `.factorypcp` de cada
 * projeto e manda pelo MESMO caminho da porta (supabase/functions/_shared/projeto-factory.ts):
 * o leve vai para o banco, o pesado (o desenho das chapas) para o armário, e o que
 * não entra fica só com o código e o nome na lista "Fora do sistema".
 *
 * ⛔ A pasta do FACTORY é SÓ LEITURA: este roteiro só lê (readdir, stat, readFile).
 *    Não grava, não apaga, não renomeia nada lá.
 *
 * A pasta "Minimarcenaria" do FACTORY é uma pasta da TELA dele (não do disco): ela
 * mora no `factory_pcp_pastas.json`, ao lado dos projetos. O roteiro lê esse arquivo
 * e manda o nome da pasta junto de cada projeto (o mesmo que o n8n faz).
 *
 * Uso:
 *   node scripts/factory/cortes/enviar-projetos.mjs --seco [--pasta <Projetos>] [--so-dentro]
 *     só lê e confere: chapas, peças, a classificação — não grava nada em lugar nenhum
 *   node scripts/factory/cortes/enviar-projetos.mjs --so-dentro            (a carga pela porta)
 *     com DOMOBY_API_URL (…/functions/v1/api) e DOMOBY_CHAVE_CORTES no ambiente
 *   node scripts/factory/cortes/enviar-projetos.mjs --so-dentro --direto   (sem a chave da API)
 *     com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (o caminho seguro da 88 e da 89)
 *   --so-dentro: manda só o que tem jeito de entrar (número de pedido no nome, ou a
 *     pasta ou o nome da Minimarcenaria); o resto nem sai do PC.
 *   --so <código>: só um projeto (ex.: --so 0069).
 * As variáveis vêm do ambiente; o roteiro nunca as imprime.
 */
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const PF = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/projeto-factory.ts')).href)

export const PASTA_PADRAO = 'G:\\Meu Drive\\FACTORY\\Projetos'

/** As pastas da tela do FACTORY ("Minimarcenaria", "Acrivan › Moveis") de cada projeto, pelo código. */
export function pastasDoFactory(json) {
  const porId = new Map((json?.pastas ?? []).map((p) => [p.id, p]))
  const caminho = (id) => {
    const nomes = []
    let atual = porId.get(id)
    for (let i = 0; atual && i < 10; i += 1) {
      nomes.unshift(String(atual.nome ?? ''))
      atual = atual.pai ? porId.get(atual.pai) : null
    }
    return nomes.filter(Boolean).join('/')
  }
  const onde = new Map()
  for (const [chave, id] of Object.entries(json?.onde ?? {})) {
    const cod = String(chave).replace(/^proj\//, '')
    const c = caminho(id)
    if (c) onde.set(cod, c)
  }
  return onde
}

/** Os projetos da pasta (só leitura): um `.factorypcp` por subpasta. */
export async function lerPasta(pasta) {
  let pastas = new Map()
  try {
    pastas = pastasDoFactory(JSON.parse(await readFile(path.join(pasta, 'factory_pcp_pastas.json'), 'utf8')))
  } catch {
    // sem o arquivo das pastas: nenhum projeto está numa pasta da tela
  }
  const projetos = []
  const semArquivo = []
  for (const d of await readdir(pasta, { withFileTypes: true })) {
    if (!d.isDirectory()) continue
    let achou = false
    for (const f of await readdir(path.join(pasta, d.name))) {
      if (!f.toLowerCase().endsWith('.factorypcp')) continue
      achou = true
      const arquivo = path.join(pasta, d.name, f)
      const info = await stat(arquivo)
      projetos.push({ subpasta: d.name, arquivo, hora: info.mtime.toISOString(), tamanho: info.size })
    }
    // SESSAO-96 mais-1: a pasta do projeto sem o arquivo (só as saídas das máquinas, ou o Drive
    // ainda não baixou) — o seco mostra, pelo nome da pasta, o que ela seria; não há o que mandar
    if (!achou) semArquivo.push(d.name)
  }
  return { projetos: projetos.sort((a, b) => a.subpasta.localeCompare(b.subpasta)), pastas, semArquivo: semArquivo.sort() }
}

/** O que a pasta sem arquivo seria, pelo nome dela ("0055 Mini marcenaria 28 12 pt2"). */
export function classificarPelaPasta(subpasta, pastas) {
  const cod = (String(subpasta).match(/^[0-9A-Za-z-]{1,20}/) ?? [''])[0]
  return { cod, cls: PF.classificar(cod, String(subpasta), pastas?.get(cod) ?? null) }
}

/** Uma linha para a tela do PC: para onde o projeto vai (sem o nome, que pode ter nome de cliente). */
export const destino = (cls) =>
  cls.minimarcenaria ? 'Minimarcenaria'
    : cls.numeros.length ? `pedido ${cls.numeros.join(', ')} (o banco confere)`
      : cls.pareceMinimarcenaria ? 'fora (parece da Minimarcenaria)' : 'fora'

/** Lê cada projeto e diz o que é (sem rede). */
export async function conferirProjetos(pasta, { so } = {}) {
  const { projetos, pastas } = await lerPasta(pasta)
  const lidos = []
  for (const p of projetos) {
    const bytes = await readFile(p.arquivo)
    let json
    try {
      json = JSON.parse(bytes.toString('utf8'))
    } catch {
      lidos.push({ ...p, falha: { campo: '(arquivo)', erro: 'não é JSON (cortado?)' } })
      continue
    }
    const lido = PF.lerProjeto(json)
    if (PF.ehFalha(lido)) {
      lidos.push({ ...p, falha: lido })
      continue
    }
    if (so && lido.cod !== so) continue
    const pastaDaTela = pastas.get(lido.cod) ?? null
    const cls = PF.classificar(lido.cod, lido.nome, pastaDaTela)
    lidos.push({ ...p, bytes, json, lido, pasta: pastaDaTela, cls })
  }
  return lidos
}

/** Tem jeito de entrar? (o número no nome o banco confere; a Minimarcenaria já entra) */
export const temJeitoDeEntrar = (x) => !!x.lido && (x.cls.minimarcenaria || x.cls.numeros.length > 0)

/** Manda cada projeto pela porta do Supabase (o caminho direto, com a chave de serviço). */
export async function enviarDireto(porta, lidos, { aoEnviar } = {}) {
  const contas = { novas: 0, repetidos: 0, fora: 0, recusados: [] }
  for (const x of lidos) {
    const r = await PF.receberProjeto(porta, x.json, x.bytes.length, { pasta: x.pasta, arquivoHora: x.hora }, { chaveId: null, origem: 'carga' })
    if (r.status === 201) contas.novas += 1
    else if (r.corpo.situacao === 'repetido') contas.repetidos += 1
    else if (r.corpo.situacao === 'fora_do_sistema') contas.fora += 1
    else contas.recusados.push({ codigo: x.lido.cod, status: r.status, ...r.corpo })
    aoEnviar?.(x, r)
  }
  return contas
}

const minutos = (s) => (s == null ? '—' : `${Math.round(s / 60)} min`)

// ----------------------------------------------------------------------------- a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  const arg = (nome) => (process.argv.includes(nome) ? process.argv[process.argv.indexOf(nome) + 1] : null)
  const pasta = arg('--pasta') ? path.resolve(arg('--pasta')) : PASTA_PADRAO
  const seco = process.argv.includes('--seco')
  const soDentro = process.argv.includes('--so-dentro')
  const direto = process.argv.includes('--direto')
  const todos = await conferirProjetos(pasta, { so: arg('--so') })
  const falhas = todos.filter((x) => x.falha)
  const lidos = todos.filter((x) => x.lido && (!soDentro || temJeitoDeEntrar(x)))
  console.log(`${todos.length} projetos na pasta; ${falhas.length} não dão para ler; ${lidos.length} para mandar${soDentro ? ' (só os que têm jeito de entrar)' : ''}.`)
  for (const x of falhas) console.log(`  ✘ ${x.subpasta} — ${x.falha.campo}: ${x.falha.erro}`)
  for (const x of lidos) {
    const cnc = x.lido.chapas.filter((c) => c.maquina === 'cnc')
    const sec = x.lido.chapas.filter((c) => c.maquina === 'sec')
    const soma = (cs) => cs.reduce((s, c) => s + c.pecas, 0)
    const o = destino(x.cls)
    // o nome do projeto da Minimarcenaria pode ter nome de cliente: na tela do PC sai só o código
    console.log(`  ${x.lido.cod} · CNC ${cnc.length} chapas, ${soma(cnc)} peças, ${minutos(x.lido.tempo_total_s)} previstos · SEC ${sec.length} chapas, ${soma(sec)} peças · ${o}`)
  }
  if (seco) {
    const { semArquivo, pastas } = await lerPasta(pasta)
    if (semArquivo.length) console.log(`${semArquivo.length} pastas sem o arquivo do projeto (nada a mandar; pelo nome da pasta, seriam):`)
    for (const d of semArquivo) {
      const { cod, cls } = classificarPelaPasta(d, pastas)
      console.log(`  ⋯ ${cod} · sem o arquivo do projeto · ${destino(cls)}`)
    }
    process.exit(falhas.length ? 1 : 0)
  }

  if (direto) {
    const url = process.env.SUPABASE_URL
    const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !chave) {
      console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (nunca no código nem na linha de comando à vista).')
      process.exit(1)
    }
    const { createClient } = await import('@supabase/supabase-js')
    const cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
    const contas = await enviarDireto(PF.portaDoCorteDoSupabase(cliente), lidos, {
      aoEnviar: (x, r) => console.log(`  ${r.status} ${x.lido.cod} ${r.corpo.situacao ?? r.corpo.erro}${r.corpo.versao ? ` v${r.corpo.versao}` : ''}`),
    })
    console.log(`Versões novas: ${contas.novas} · iguais (nada mudou): ${contas.repetidos} · fora do sistema: ${contas.fora} · recusados: ${contas.recusados.length}`)
    if (contas.recusados.length) {
      console.log(JSON.stringify(contas.recusados, null, 1))
      process.exit(1)
    }
    process.exit(0)
  }

  const base = process.env.DOMOBY_API_URL
  const chaveApi = process.env.DOMOBY_CHAVE_CORTES
  if (!base || !chaveApi) {
    console.error('Faltam DOMOBY_API_URL e DOMOBY_CHAVE_CORTES no ambiente (a chave de cortes criada em Configurações; nunca no código).')
    process.exit(1)
  }
  let recusados = 0
  for (const x of lidos) {
    // manda o arquivo como está (o mesmo que o n8n manda), com espera crescente se a porta pedir
    for (let tentativa = 1; tentativa <= 4; tentativa += 1) {
      const r = await fetch(`${base.replace(/\/$/, '')}/cortes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Chave-API': chaveApi,
          'X-Factory-Pasta': encodeURIComponent(x.pasta ?? ''),
          'X-Factory-Hora': x.hora,
        },
        body: x.bytes,
        signal: AbortSignal.timeout(60_000),
      })
      const corpo = await r.json().catch(() => ({}))
      if (r.status === 429 && tentativa < 4) {
        await new Promise((ok) => setTimeout(ok, (Number(corpo.tente_em_segundos) || 10) * 1000))
        continue
      }
      console.log(`  ${r.status} ${x.lido.cod} ${corpo.situacao ?? corpo.erro ?? ''}${corpo.versao ? ` v${corpo.versao}` : ''}`)
      if (r.status >= 400) recusados += 1
      break
    }
  }
  process.exit(recusados ? 1 : 0)
}
