/**
 * SESSAO-93 · O PUXADOR DO FACTORY — o sistema puxa os móveis DOMOBY do código do
 * FACTORY que o dono mantém no PC dele (decisão do dono, 23/12/2026: "de lá nós apenas
 * vamos sugando os dados com o que eu for atualizando aqui no pc com o código dele").
 *
 * Ninguém faz nada dentro do FACTORY e o FACTORY nunca é tocado:
 *   - a pasta de dados (Dados\GreenCAM) e o plugin (Plugins) são COPIADOS para uma pasta
 *     provisória do sistema operacional; o leitor roda sobre a cópia, com um APPDATA só
 *     dele apontando para ela (o APPDATA de verdade do dono nunca é usado); a cópia é
 *     apagada no fim;
 *   - o leitor é o do próprio FACTORY (Plugins\greencam\leitor_cli.rb), SEMPRE com a
 *     trava de só leitura dele ligada (ler_movel.rb), um processo por móvel;
 *   - o Ruby é o do FACTORY (GreenCAM_motor\ruby32\…\bin\ruby.exe), só executado.
 *
 * Para cada .skp de Dados\GreenCAM\moveis\DOMOBY\ (com as subpastas): lê a lista de peças,
 * a forma 3D, as medidas e o peso; casa o número de cada peça com o da forma 3D; monta o
 * pacote do contrato (1.1) com o código de 8 letras do móvel (o mesmo da ficha da Carga
 * do FACTORY: as 8 primeiras letras do MD5 do caminho dentro de "moveis", em minúsculas)
 * e passa pelo MESMO validador da porta. Grava um arquivo por móvel e o resumo.json.
 *
 * Rodar de novo não estraga nada: o móvel cujo conteúdo não mudou fica com o arquivo de
 * antes (mesma versão, mesma impressão digital); o que mudou vira a próxima versão.
 * O móvel que falhar fica de fora com o motivo no resumo; os outros seguem.
 *
 * Uso (na pasta do sistema):
 *   node scripts/produtos/puxar-do-factory/puxar.mjs [--factory C:\FACTORY-dev] [--saida <pasta>]
 *        [--catalogo <catalogo-domoby.json>] [--so "<parte do nome>"] [--paralelo 3]
 * Padrões: --factory C:\FACTORY-dev · --saida _escritorio/handoffs/sessao-93-saida ·
 *          --catalogo _escritorio/handoffs/sessao-88-anexos/catalogo-domoby.json
 */
import { spawn } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  agoraComFuso,
  codigoDoArquivo,
  conteudoDoPacote,
  montarPacote,
} from './montar-pacote.mjs'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const RAIZ = path.resolve(AQUI, '../../..')
const PACOTE = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
const FORMA = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/forma3d.ts')).href)

export const FACTORY_PADRAO = 'C:\\FACTORY-dev'
export const SAIDA_PADRAO = path.join(RAIZ, '_escritorio/handoffs/sessao-93-saida')
export const CATALOGO_PADRAO = path.join(RAIZ, '_escritorio/handoffs/sessao-88-anexos/catalogo-domoby.json')
const FOLGA_MM = FORMA.FOLGA_MEDIDAS_MM
const TEMPO_POR_MOVEL_MS = 180_000

/**
 * SESSAO-93 (r2) · "MEDIDA A CONFERIR": o móvel cuja forma 3D passa da altura do modelo só por causa do
 * tampo engrossado entra com o aviso, em vez de ficar de fora — por código, um a um, conferido aqui
 * (a folga de 15 mm dos outros não muda). A regra confere a explicação antes de aceitar: só a altura
 * passa; a ficha da Carga bate com o modelo; o tampo da lista é engrossado (colagem E) e a sobra não
 * passa da altura do engrossado (duas espessuras do tampo + 1 mm). Qualquer outra diferença: de fora.
 *   b0a9bb2c · Mesa de reunião com central de carregamento: a estrutura vai até 717 mm; as réguas do
 *   engrossado (717–732,5) e o tampo (732,5–748) levam a mesa a 748 mm; o cadastro diz 718 (a central
 *   de carregamento fica embaixo do tampo, 653–732,5 mm: não é ela).
 */
// A mesa só entra quando o dono disser (perguntado no chat em 24/12, 00:49, sem resposta; o pedido manda deixar
// entrar só se a sobra fosse a central — não é). Para ela entrar: pôr 'b0a9bb2c' aqui e puxar de novo.
export const MEDIDA_A_CONFERIR = new Set([])

function explicaPeloEngrossado(lido, forma, doModelo, ficha) {
  const daForma = FORMA.medidasDaForma(forma)
  const sobra = daForma.altura - doModelo.altura
  const soAltura = ['largura', 'profundidade'].every((k) => Math.abs(daForma[k] - doModelo[k]) <= FOLGA_MM)
  const fichaBate = ficha && Math.abs(ficha.altura - doModelo.altura) <= FOLGA_MM
  const tampo = (lido.pecas ?? []).find((p) => /tampo/i.test(p.nome) && p.colagem?.tipo === 'E')
  if (!soAltura || !fichaBate || !tampo || sobra <= 0 || sobra > 2 * tampo.esp + 1) return null
  return `medida a conferir: a forma 3D tem ${Math.round(daForma.altura)} mm de altura e o modelo ${doModelo.altura} — a diferença (${Math.round(sobra)} mm) é o tampo engrossado (as réguas coladas por baixo + o tampo), não a central`
}

function argumento(nome, padrao) {
  const i = process.argv.indexOf(nome)
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao
}

/** Acha o Ruby do FACTORY (GreenCAM_motor\ruby32\<qualquer>\bin\ruby.exe). */
async function acharRuby(factory) {
  const base = path.join(factory, 'GreenCAM_motor', 'ruby32')
  if (!existsSync(base)) throw new Error(`Não achei o Ruby do FACTORY em ${base}.`)
  for (const d of (await readdir(base, { withFileTypes: true })).filter((x) => x.isDirectory())) {
    const r = path.join(base, d.name, 'bin', 'ruby.exe')
    if (existsSync(r)) return r
  }
  throw new Error(`Não achei o ruby.exe dentro de ${base}.`)
}

async function listarSkp(pasta) {
  const fora = /^(fichas|thumbs|lixeira)$/i
  const saida = []
  for (const e of await readdir(pasta, { withFileTypes: true })) {
    const p = path.join(pasta, e.name)
    if (e.isDirectory()) {
      if (!fora.test(e.name)) saida.push(...(await listarSkp(p)))
    } else if (/\.skp$/i.test(e.name)) saida.push(p)
  }
  return saida.sort()
}

/**
 * A versão do FACTORY: o texto do `Plugins/greencam/versao.txt` (ex.: "versão 0.1.0 · montado em
 * 23/12/2026 20:09 · 10e86b2" — distingue uma montagem da outra). Sem ele: a do carregador
 * (greencam.rb) e a data do plugin mais novo. Não entra na impressão do conteúdo
 * (`conteudoDoPacote` tira a versão do programa): trocar só o programa não cria versão nova.
 */
async function versaoDoFactory(pluginDir) {
  try {
    const txt = (await readFile(path.join(pluginDir, 'versao.txt'), 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/)[0].trim()
    if (txt) return txt
  } catch {
    /* sem o versao.txt: o jeito antigo */
  }
  let versao = '0.1.0'
  try {
    const txt = await readFile(path.join(path.dirname(pluginDir), 'greencam.rb'), 'utf8')
    versao = txt.match(/^\s*VERSION\s*=\s*'([^']+)'/m)?.[1] ?? versao
  } catch {
    /* sem o carregador: fica a padrão */
  }
  let mais = 0
  for (const f of await readdir(pluginDir)) {
    if (!f.endsWith('.rb')) continue
    mais = Math.max(mais, (await stat(path.join(pluginDir, f))).mtimeMs)
  }
  return `${versao} · ${agoraComFuso(new Date(mais)).slice(0, 10)}`
}

function rodar(ruby, args, env, tempo) {
  return new Promise((resolve) => {
    const filho = spawn(ruby, args, { env, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
    let erro = ''
    filho.stderr.on('data', (b) => {
      if (erro.length < 4000) erro += b.toString()
    })
    const relogio = setTimeout(() => filho.kill('SIGKILL'), tempo)
    filho.on('close', (codigo, sinal) => {
      clearTimeout(relogio)
      resolve({ codigo, sinal, erro })
    })
    filho.on('error', (e) => {
      clearTimeout(relogio)
      resolve({ codigo: -1, sinal: null, erro: e.message })
    })
  })
}

async function lerJson(arq) {
  try {
    return JSON.parse(await readFile(arq, 'utf8'))
  } catch {
    return null
  }
}

const medidasBatem = (a, b) => ['largura', 'altura', 'profundidade'].filter((k) => Math.abs(Number(a[k]) - Number(b[k])) > FOLGA_MM)

export async function puxar({ factory = FACTORY_PADRAO, saida = SAIDA_PADRAO, catalogo = CATALOGO_PADRAO, so = null, paralelo = 3, log = console.log } = {}) {
  const t0 = Date.now()
  const dados = path.join(factory, 'Dados', 'GreenCAM')
  const plugins = path.join(factory, 'Plugins')
  if (!existsSync(path.join(dados, 'moveis', 'DOMOBY'))) throw new Error(`Não achei a biblioteca DOMOBY em ${path.join(dados, 'moveis', 'DOMOBY')}.`)
  if (!existsSync(path.join(plugins, 'greencam', 'leitor_cli.rb'))) throw new Error(`Não achei o leitor do FACTORY em ${path.join(plugins, 'greencam', 'leitor_cli.rb')}.`)
  if (!existsSync(path.join(plugins, 'greencam', 'fora', 'so_leitura.rb'))) throw new Error('O FACTORY desta pasta não tem a trava de só leitura do leitor: não rodo sem ela.')
  const ruby = await acharRuby(factory)
  const cat = (await lerJson(catalogo))?.modelos ?? []
  const doCatalogo = new Map(cat.map((m) => [m.codigo, m]))
  await mkdir(saida, { recursive: true })

  // a cópia provisória (o FACTORY nunca é tocado): os dados sem as outras bibliotecas e o plugin
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'domoby-puxar-'))
  const appdata = path.join(tmp, 'appdata')
  const copiaDados = path.join(appdata, 'GreenCAM')
  const copiaPlugins = path.join(tmp, 'plugins')
  const pasta3d = path.join(tmp, 'formas3d')
  const respostas = path.join(tmp, 'respostas')
  log(`Copiando a pasta de dados e o plugin do FACTORY para ${tmp} (o FACTORY não é tocado)…`)
  const moveis = path.join(dados, 'moveis')
  await cp(dados, copiaDados, {
    recursive: true,
    filter: (de) => {
      const rel = path.relative(moveis, de)
      if (rel.startsWith('..') || rel === '') return true
      const topo = rel.split(path.sep)[0]
      return topo.toUpperCase() === 'DOMOBY'
    },
  })
  await cp(plugins, copiaPlugins, { recursive: true })
  await mkdir(pasta3d, { recursive: true })
  await mkdir(respostas, { recursive: true })
  const pluginCopia = path.join(copiaPlugins, 'greencam')
  const versaoPrograma = await versaoDoFactory(path.join(plugins, 'greencam'))
  const ambiente = { ...process.env, APPDATA: appdata }

  const moveisCopia = path.join(copiaDados, 'moveis')
  let arquivos = await listarSkp(path.join(moveisCopia, 'DOMOBY'))
  if (so) arquivos = arquivos.filter((a) => path.basename(a).toLowerCase().includes(so.toLowerCase()))
  log(`${arquivos.length} móveis na pasta DOMOBY · leitor do FACTORY ${versaoPrograma} · ${paralelo} por vez`)

  const resultados = []
  const fila = arquivos.map((arq, i) => ({ arq, i }))
  async function trabalhador() {
    for (;;) {
      const item = fila.shift()
      if (!item) return
      const { arq, i } = item
      const rel = path.relative(moveisCopia, arq).split(path.sep).join('/')
      const codigo = codigoDoArquivo(rel)
      const c = doCatalogo.get(codigo)
      const nome = c?.nome ?? path.basename(arq, path.extname(arq))
      const linha = c?.linha ?? path.posix.dirname(rel)
      const r = { codigo, nome, linha, arquivo: rel }
      const tm = Date.now()
      try {
        const pedido = path.join(respostas, `${codigo}-pedido.json`)
        const resposta = path.join(respostas, `${codigo}.json`)
        const pasta3dDoMovel = path.join(pasta3d, codigo)
        await writeFile(pedido, JSON.stringify({
          plugin: pluginCopia.split(path.sep).join('/'),
          arq: arq.split(path.sep).join('/'),
          saida: resposta.split(path.sep).join('/'),
          pasta3d: pasta3dDoMovel.split(path.sep).join('/'),
          ficha: path.join(respostas, `${codigo}-ficha.js`).split(path.sep).join('/'),
        }))
        const proc = await rodar(ruby, ['--disable-gems', path.join(AQUI, 'ler_movel.rb'), pedido], ambiente, TEMPO_POR_MOVEL_MS)
        const lido = await lerJson(resposta)
        if (!lido) {
          throw new Error(proc.sinal ? `o leitor passou de ${TEMPO_POR_MOVEL_MS / 1000} s e foi parado` : `o leitor caiu sem responder (código ${proc.codigo})${proc.erro ? `: ${proc.erro.slice(0, 300)}` : ''}`)
        }
        r.ms_leitor = lido.ms
        r.avisos_factory = lido.avisos_factory ?? []
        if (!lido.ok) throw new Error(`o leitor não abriu: ${lido.erro}`)
        const forma = await lerJson(lido.forma3d_arquivo)
        if (!forma) throw new Error('o FACTORY não gravou a forma 3D')
        const falhaForma = FORMA.validarForma3d(forma)
        if (falhaForma) throw new Error(`a forma 3D não passa no validador: ${falhaForma.campo}: ${falhaForma.erro}`)

        // as medidas e o peso: a ficha da Carga do FACTORY; conferidas com as do modelo (15 mm)
        const f = lido.ficha
        if (!f && !c) throw new Error(`sem as medidas: a ficha da Carga do FACTORY falhou (${lido.erro_ficha ?? 'sem motivo'}) e o móvel não está no catálogo`)
        let medidas = f ? { largura: f.largura, altura: f.altura, profundidade: f.profundidade } : { largura: c.largura_mm, altura: c.altura_mm, profundidade: c.profundidade_mm }
        const peso = f ? f.kg : c.peso_kg
        if (c) {
          const doModelo = { largura: c.largura_mm, altura: c.altura_mm, profundidade: c.profundidade_mm }
          const fora = medidasBatem(medidas, doModelo)
          if (fora.length) throw new Error(`as medidas lidas (${medidas.largura} × ${medidas.altura} × ${medidas.profundidade} mm) não batem com as do modelo (${doModelo.largura} × ${doModelo.altura} × ${doModelo.profundidade} mm) em ${fora.join(', ')} (folga de ${FOLGA_MM} mm)`)
          const daForma = FORMA.conferirMedidas(forma, doModelo)
          if (daForma) {
            const explicacao = explicaPeloEngrossado(lido, forma, doModelo, f)
            const explicado = MEDIDA_A_CONFERIR.has(codigo) ? explicacao : null
            if (!explicado) throw new Error(explicacao ? `${daForma} Conferido: ${explicacao.replace(/^medida a conferir: /, '')}. Entra com "medida a conferir" quando o dono disser.` : daForma)
            r.medida_a_conferir = explicado
            // a altura que vai no pacote é a do móvel montado (com o tampo engrossado), a da forma 3D
            medidas = { ...medidas, altura: Math.round(FORMA.medidasDaForma(forma).altura) }
          }
        }

        // a versão: o que já está na saída decide (o mesmo conteúdo fica como estava)
        const antes = await lerJson(path.join(saida, `${codigo}.json`))
        const montar = (versao, alteradoEm) =>
          montarPacote({ lido, forma, movel: { codigo, nome, linha, medidas_mm: medidas, peso_kg: peso }, versao, alteradoEm, versaoPrograma })
        let { pacote, avisos } = montar(antes?.modelo?.versao ?? 1, antes?.modelo?.alterado_em ?? agoraComFuso())
        if (antes && PACOTE.canonico(conteudoDoPacote(antes)) === PACOTE.canonico(conteudoDoPacote(pacote))) {
          pacote = antes
          r.situacao = 'igual'
        } else if (antes) {
          ;({ pacote, avisos } = montar(antes.modelo.versao + 1, agoraComFuso()))
          r.situacao = 'mudou'
        } else {
          r.situacao = 'novo'
        }
        const falha = PACOTE.validarPacote(pacote)
        if (falha) throw new Error(`o validador da porta recusou: ${falha.campo}: ${falha.erro}`)
        const bytes = new TextEncoder().encode(JSON.stringify(pacote)).length
        if (bytes > PACOTE.LIMITES.pacoteBytes) throw new Error('o pacote passa de 4 MB')
        if (r.situacao !== 'igual') await writeFile(path.join(saida, `${codigo}.json`), JSON.stringify(pacote))
        const chapas = pacote.pecas.filter((p) => p.tipo === 'chapa')
        Object.assign(r, {
          ok: true,
          versao: pacote.modelo.versao,
          impressao: await PACOTE.impressaoDoPacote(pacote),
          pecas: pacote.pecas.length,
          chapas: chapas.length,
          tubos: pacote.pecas.length - chapas.length,
          coladas: chapas.filter((p) => p.colagem).length,
          pecas_na_forma3d: forma.pecas?.length ?? 0,
          medidas_mm: medidas,
          peso_kg: peso,
          bytes,
          avisos: r.medida_a_conferir ? [r.medida_a_conferir, ...avisos] : avisos,
        })
      } catch (e) {
        r.ok = false
        r.motivo = e instanceof Error ? e.message : String(e)
      }
      r.ms = Date.now() - tm
      resultados.push(r)
      log(`  ${String(i + 1).padStart(2)}/${arquivos.length} ${r.ok ? '✔' : '✘'} ${codigo} ${nome} — ${r.ok ? `${r.pecas} peças (${r.situacao}, versão ${r.versao})` : r.motivo} · ${(r.ms / 1000).toFixed(1)} s`)
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.max(1, paralelo) }, trabalhador))
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {})
  }

  resultados.sort((a, b) => a.arquivo.localeCompare(b.arquivo))
  const lidos = resultados.filter((r) => r.ok)
  const resumo = {
    gerado_em: agoraComFuso(),
    factory: factory,
    leitor: versaoPrograma,
    factory_versao: versaoPrograma,
    moveis_na_pasta: arquivos.length,
    lidos: lidos.length,
    falharam: resultados.length - lidos.length,
    novos: lidos.filter((r) => r.situacao === 'novo').length,
    mudaram: lidos.filter((r) => r.situacao === 'mudou').length,
    iguais: lidos.filter((r) => r.situacao === 'igual').length,
    soma_pecas: lidos.reduce((s, r) => s + r.pecas, 0),
    medida_a_conferir: lidos.filter((r) => r.medida_a_conferir).map(({ codigo, nome, medida_a_conferir }) => ({ codigo, nome, aviso: medida_a_conferir })),
    tempo_total_s: Math.round((Date.now() - t0) / 100) / 10,
    falhas: resultados.filter((r) => !r.ok).map(({ codigo, nome, arquivo, motivo }) => ({ codigo, nome, arquivo, motivo })),
    moveis: resultados,
  }
  if (!so) await writeFile(path.join(saida, 'resumo.json'), JSON.stringify(resumo, null, 1))
  else await writeFile(path.join(saida, 'resumo-parcial.json'), JSON.stringify(resumo, null, 1))
  return resumo
}

// ----------------------------------------------------------------------------- a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  try {
    const resumo = await puxar({
      factory: argumento('--factory', FACTORY_PADRAO),
      saida: path.resolve(argumento('--saida', SAIDA_PADRAO)),
      catalogo: path.resolve(argumento('--catalogo', CATALOGO_PADRAO)),
      so: argumento('--so', null),
      paralelo: Number(argumento('--paralelo', '3')) || 3,
    })
    console.log(
      `Lidos: ${resumo.lidos} de ${resumo.moveis_na_pasta} (novos ${resumo.novos}, mudaram ${resumo.mudaram}, iguais ${resumo.iguais}) · falharam: ${resumo.falharam} · peças: ${resumo.soma_pecas} · ${resumo.tempo_total_s} s`,
    )
    if (resumo.falharam) process.exitCode = 1
  } catch (e) {
    console.error(`O puxador não rodou: ${e instanceof Error ? e.message : e}`)
    process.exit(2)
  }
}
