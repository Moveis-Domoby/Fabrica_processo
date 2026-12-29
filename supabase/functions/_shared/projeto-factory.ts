// ============================================================================
// PLATAFORMA DOMOBY · O PROJETO DE CORTE DO FACTORY (o `.factorypcp`) — SESSAO-96
//
// As regras PURAS, num lugar só (sem Deno, sem rede, sem banco): a porta da API
// (supabase/functions/api, rota /cortes), o roteiro do PC
// (scripts/factory/cortes/enviar-projetos.mjs), a bateria do banco e o `npm test`
// usam ESTE arquivo. O formato: _docs/Plataforma/PLT - FACTORY - Formato do
// Projeto de Corte.md.
//
// O que sai daqui:
//   - o LEVE (vai para o banco): o projeto, uma linha por chapa com peça (máquina,
//     material, espessura, medida, se é sobra, quantas peças, tempo previsto, os
//     móveis que ela leva) e os móveis do projeto;
//   - o PESADO (vai compactado para o armário privado, um arquivo por versão, só
//     baixado no clique): o desenho de cada chapa (as peças no lugar) e as peças;
//   - a CLASSIFICAÇÃO (o que entra): os números de pedido no nome, a Minimarcenaria
//     (pela pasta ou pelo nome) e o "JP" (parece da Minimarcenaria — espera alguém
//     confirmar);
//   - a IMPRESSÃO DIGITAL: o mesmo conteúdo (o leve e o pesado), a mesma impressão
//     — a data de salvar e a hora do cálculo do tempo não contam.
//
// Nada daqui grava no FACTORY nem na pasta do Drive: é só leitura.
// ============================================================================

export const LIMITES_CORTE = {
  arquivoBytes: 4 * 1024 * 1024,
  chapas: 500,
  pecasPorChapa: 2000,
  pecas: 10000,
  pontosPorContorno: 2000,
} as const

export type Maquina = 'cnc' | 'sec'
export const MAQUINAS: readonly Maquina[] = ['cnc', 'sec']

export interface FalhaProjeto {
  status: 413 | 422
  campo: string
  erro: string
}

/** Uma chapa com peça (o leve — uma linha no banco). */
export interface ChapaLeve {
  maquina: Maquina
  /** A ordem da chapa na máquina (1, 2, 3… — a ordem do plano, por material). É a identidade da chapa na versão. */
  ordem: number
  /** O número que o FACTORY mostra (ele numera por material; sem número, a ordem). */
  numero: number
  material: string
  espessura: number
  largura: number
  altura: number
  /** Verdadeiro = usa um retalho (sobra) e não uma chapa inteira. */
  sobra: boolean
  pecas: number
  /** O tempo PREVISTO da chapa, em segundos (operação + carregar). Nulo = o FACTORY não calcula (seccionadora). */
  tempo_s: number | null
  /** As chaves dos móveis que têm peça nesta chapa (o começo do `v3`). */
  moveis: string[]
  /** O texto do FACTORY sobre o que sobra ("sobra 1835×2428", "sem sobra"). */
  sobra_texto: string | null
}

/** Um móvel do projeto (o começo do `v3` separa um do outro; o nome repete). */
export interface MovelDoProjeto {
  chave: string
  nome: string
  pecas: number
}

export interface PecaDoDesenho {
  id: string
  ang: number
  dx: number
  dy: number
  lado: 'A' | 'B'
  /** O contorno JÁ no lugar da chapa (mm, eixo y para cima, como no FACTORY). */
  cont: [number, number][]
}

export interface ChapaDoDesenho {
  maquina: Maquina
  ordem: number
  numero: number
  largura: number
  altura: number
  sobra: boolean
  sobra_texto: string | null
  pecas: PecaDoDesenho[]
}

export interface PecaDoProjeto {
  nome: string
  l: number
  w: number
  esp: number
  mat: string
  /** O nome do móvel (pode ter nome de cliente da Minimarcenaria: só na tela de chapas). */
  mov: string
  v3: string
  /** A fita de cada lado (f = C1, t = C2, e = L1, d = L2). */
  fb: { f: string; t: string; e: string; d: string }
}

/** O pesado: vai compactado para o armário, um arquivo por versão. */
export interface DesenhoDoProjeto {
  formato: 'domoby-corte'
  versao: 1
  chapas: ChapaDoDesenho[]
  pecas: Record<string, PecaDoProjeto>
}

export interface ProjetoLido {
  cod: string
  nome: string
  /** A data de salvar do FACTORY ("23/12/2026 16:52"), só informação. */
  data: string | null
  chapas: ChapaLeve[]
  moveis: MovelDoProjeto[]
  /** O tempo previsto da CNC inteiro (segundos), como o FACTORY soma. */
  tempo_total_s: number | null
  /** Falso = é previsão (o FACTORY ainda não aferiu). */
  aferido: boolean
  desenho: DesenhoDoProjeto
}

type Obj = Record<string, unknown>
const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

class RecusaProjeto extends Error {
  falha: FalhaProjeto
  constructor(falha: FalhaProjeto) {
    super(falha.erro)
    this.falha = falha
  }
}
function recusar(campo: string, erro: string, status: 413 | 422 = 422): never {
  throw new RecusaProjeto({ status, campo, erro })
}

const arred = (n: number, casas = 1) => {
  const f = 10 ** casas
  return Math.round(n * f) / f
}

function texto(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

/** O começo do `v3` ("p48xs1os89-12" → "p48xs1os89"): é o que separa um móvel do outro. */
export function chaveDoMovel(v3: string): string {
  const i = v3.lastIndexOf('-')
  return (i > 0 ? v3.slice(0, i) : v3).slice(0, 60)
}

/**
 * Põe o contorno da peça no lugar da chapa, como o FACTORY: o lado B espelha na
 * largura (x → maior x − x), depois gira `ang` graus (anti-horário, eixo y para
 * cima) e desloca (dx, dy).
 */
export function porNoLugar(zero: readonly (readonly [number, number])[], ang: number, dx: number, dy: number, lado: 'A' | 'B'): [number, number][] {
  const a = (ang * Math.PI) / 180
  const cs = Math.cos(a)
  const sn = Math.sin(a)
  const mx = Math.max(...zero.map((q) => q[0]))
  return zero.map(([x0, y]) => {
    const x = lado === 'B' ? mx - x0 : x0
    return [arred(x * cs - y * sn + dx), arred(x * sn + y * cs + dy)] as [number, number]
  })
}

/**
 * Lê e valida o arquivo do projeto (já como objeto). Recusa com o motivo:
 * outro formato, arquivo pela metade, número que não é número, peça que não existe.
 */
export function lerProjeto(arquivo: unknown): ProjetoLido | FalhaProjeto {
  try {
    return lerOuRecusar(arquivo)
  } catch (e) {
    if (e instanceof RecusaProjeto) return e.falha
    return { status: 422, campo: '(arquivo)', erro: 'O arquivo não é um projeto do FACTORY que dê para ler.' }
  }
}

export function ehFalha(v: ProjetoLido | FalhaProjeto): v is FalhaProjeto {
  return (v as FalhaProjeto).erro !== undefined && (v as FalhaProjeto).status !== undefined
}

function lerOuRecusar(arquivo: unknown): ProjetoLido {
  if (!ehObj(arquivo)) recusar('(arquivo)', 'O arquivo não é um projeto do FACTORY (esperava um objeto JSON).')
  if (arquivo.formato !== 'factory-pcp') recusar('formato', 'O arquivo não é um projeto de corte do FACTORY (o formato não é "factory-pcp").')
  if (arquivo.versao !== 2) recusar('versao', `A versão ${String(arquivo.versao)} do projeto do FACTORY não é conhecida (esta porta lê a versão 2).`)
  const p = arquivo.projeto
  if (!ehObj(p)) recusar('projeto', 'O arquivo não tem o projeto.')
  const cod = texto(p.cod, 30)
  if (!/^[0-9A-Za-z-]{1,20}$/.test(cod)) recusar('projeto.cod', 'O código do projeto está vazio ou tem caractere estranho.')
  const nome = texto(p.nome, 200)
  if (!nome) recusar('projeto.nome', 'O projeto está sem nome.')
  const estado = p.estado
  if (!ehObj(estado) || !ehObj(estado.planos)) recusar('projeto.estado.planos', 'O projeto não tem os planos das máquinas (o arquivo pode estar pela metade).')
  const planos = estado.planos as Obj

  // as peças (cada plano traz o dicionário; os dois juntos)
  const pecas: Record<string, PecaDoProjeto> = {}
  // o contorno da peça na posição zero (para pôr no lugar quando a chapa não traz o `_g`)
  const contornoZero: Record<string, [number, number][]> = {}
  for (const m of MAQUINAS) {
    const pl = planos[m]
    if (pl === undefined || pl === null) continue
    if (!ehObj(pl)) recusar(`projeto.estado.planos.${m}`, `O plano da ${m === 'cnc' ? 'CNC' : 'seccionadora'} não dá para ler.`)
    const dic = pl.pecas
    if (dic === undefined) continue
    if (!ehObj(dic)) recusar(`projeto.estado.planos.${m}.pecas`, 'As peças do plano não dão para ler.')
    for (const [id, bruto] of Object.entries(dic)) {
      if (pecas[id]) continue
      if (!ehObj(bruto)) recusar(`pecas.${id}`, `A peça ${id} não dá para ler.`)
      const etq = ehObj(bruto.etq) ? bruto.etq : {}
      const fb = ehObj(etq.fb) ? etq.fb : {}
      if (!ehNum(bruto.l) || !ehNum(bruto.w)) recusar(`pecas.${id}`, `A peça ${id} está sem medida.`)
      pecas[id] = {
        nome: texto(bruto.nome, 120) || 'peça',
        l: arred(bruto.l as number),
        w: arred(bruto.w as number),
        esp: ehNum(bruto.esp) ? arred(bruto.esp as number) : 0,
        mat: texto(bruto.mat, 80),
        mov: texto(etq.mov, 160),
        v3: texto(etq.v3, 80),
        fb: { f: texto(fb.f, 60), t: texto(fb.t, 60), e: texto(fb.e, 60), d: texto(fb.d, 60) },
      }
      if (Array.isArray(bruto.cont)) {
        const zero: [number, number][] = []
        for (const pt of (bruto.cont as unknown[]).slice(0, LIMITES_CORTE.pontosPorContorno)) {
          if (Array.isArray(pt) && ehNum(pt[0]) && ehNum(pt[1])) zero.push([pt[0] as number, pt[1] as number])
        }
        if (zero.length >= 3) contornoZero[id] = zero
      }
      if (Object.keys(pecas).length > LIMITES_CORTE.pecas) recusar('pecas', `O projeto passa de ${LIMITES_CORTE.pecas} peças.`, 413)
    }
  }

  // o tempo previsto da CNC por chapa: [número, material, espessura, operação em s] — o
  // FACTORY numera por material, então a chave é o número, o material e a espessura
  const tempo = ehObj(p.tempo) ? p.tempo : {}
  const cargaChapa = ehNum(tempo.carga_chapa) ? (tempo.carga_chapa as number) : 0
  const chaveDoTempo = (n: number, mat: string, esp: number) => `${n}|${mat}|${arred(esp)}`
  const tempoPorNumero = new Map<string, number>()
  if (Array.isArray(tempo.chs)) {
    for (const c of tempo.chs) {
      if (Array.isArray(c) && ehNum(c[0]) && ehNum(c[3])) {
        tempoPorNumero.set(chaveDoTempo(c[0] as number, texto(c[1], 80), ehNum(c[2]) ? (c[2] as number) : 0), (c[3] as number) + cargaChapa)
      }
    }
  }

  const chapas: ChapaLeve[] = []
  const desenho: ChapaDoDesenho[] = []
  const usadas = new Set<string>()
  const pecasDoMovel = new Map<string, Set<string>>()
  for (const m of MAQUINAS) {
    const pl = planos[m]
    if (!ehObj(pl)) continue
    const grupos = pl.grupos
    if (grupos === undefined) continue
    if (!Array.isArray(grupos)) recusar(`projeto.estado.planos.${m}.grupos`, 'Os grupos de material do plano não dão para ler.')
    let ordem = 0
    for (const [gi, g] of grupos.entries()) {
      if (!ehObj(g)) recusar(`planos.${m}.grupos[${gi}]`, 'Um grupo de material não dá para ler.')
      const material = texto(g.mat, 80)
      const espessura = ehNum(g.esp) ? arred(g.esp as number) : 0
      if (!Array.isArray(g.chapas)) recusar(`planos.${m}.grupos[${gi}].chapas`, 'As chapas de um grupo não dão para ler (o arquivo pode estar pela metade).')
      for (const [ci, c] of (g.chapas as unknown[]).entries()) {
        const campo = `planos.${m}.grupos[${gi}].chapas[${ci}]`
        if (!ehObj(c)) recusar(campo, 'Uma chapa não dá para ler.')
        if (!Array.isArray(c.pecas)) recusar(`${campo}.pecas`, 'As peças de uma chapa não dão para ler.')
        const lista = c.pecas as unknown[]
        // chapa sem peça existe e não conta
        if (lista.length === 0) continue
        ordem += 1
        if (chapas.length >= LIMITES_CORTE.chapas) recusar('chapas', `O projeto passa de ${LIMITES_CORTE.chapas} chapas.`, 413)
        if (lista.length > LIMITES_CORTE.pecasPorChapa) recusar(`${campo}.pecas`, `Uma chapa passa de ${LIMITES_CORTE.pecasPorChapa} peças.`, 413)
        if (!ehNum(c.x) || !ehNum(c.y)) recusar(campo, 'Uma chapa está sem medida.')
        const numero = ehNum(c._num) && Number.isInteger(c._num) ? (c._num as number) : ordem
        const noDesenho: PecaDoDesenho[] = []
        const moveis = new Set<string>()
        for (const [pi, bruto] of lista.entries()) {
          const cp = `${campo}.pecas[${pi}]`
          if (!ehObj(bruto)) recusar(cp, 'Uma peça da chapa não dá para ler.')
          const id = texto(bruto.id, 80)
          const def = pecas[id]
          if (!def) recusar(cp, `A peça ${id || '(sem id)'} está na chapa mas não existe no projeto.`)
          const g2 = ehObj(bruto._g) ? bruto._g : {}
          const contBruto = Array.isArray(g2.cont) ? (g2.cont as unknown[]) : []
          if (contBruto.length > LIMITES_CORTE.pontosPorContorno) recusar(cp, 'O contorno de uma peça tem pontos demais.', 413)
          const cont: [number, number][] = []
          for (const pt of contBruto) {
            if (!Array.isArray(pt) || !ehNum(pt[0]) || !ehNum(pt[1])) recusar(cp, 'O contorno de uma peça não dá para ler.')
            cont.push([arred(pt[0] as number), arred(pt[1] as number)])
          }
          const ang = ehNum(bruto.ang) ? (bruto.ang as number) : 0
          const dx = ehNum(bruto.dx) ? (bruto.dx as number) : 0
          const dy = ehNum(bruto.dy) ? (bruto.dy as number) : 0
          const lado: 'A' | 'B' = bruto.lado === 'B' ? 'B' : 'A'
          // sem o contorno no lugar: a mesma conta do FACTORY (conferida em 1.381 peças
          // dos projetos de 23/12): lado B espelha na largura, depois gira e desloca
          if (cont.length < 3 && contornoZero[id]) cont.push(...porNoLugar(contornoZero[id], ang, dx, dy, lado))
          if (cont.length < 3) recusar(cp, 'Uma peça da chapa está sem o contorno no lugar.')
          noDesenho.push({ id, ang, dx: arred(dx), dy: arred(dy), lado, cont })
          usadas.add(id)
          if (def.v3) {
            const chave = chaveDoMovel(def.v3)
            moveis.add(chave)
            if (!pecasDoMovel.has(chave)) pecasDoMovel.set(chave, new Set())
            pecasDoMovel.get(chave)!.add(id)
          }
        }
        const inf = ehObj(c._inf) ? c._inf : {}
        const sobraTexto = texto(inf.t, 80) || null
        const largura = arred(c.x as number)
        const altura = arred(c.y as number)
        chapas.push({
          maquina: m,
          ordem,
          numero,
          material,
          espessura,
          largura,
          altura,
          sobra: c.sobra === true,
          pecas: lista.length,
          tempo_s: m === 'cnc' && tempoPorNumero.has(chaveDoTempo(numero, material, espessura))
            ? arred(tempoPorNumero.get(chaveDoTempo(numero, material, espessura))!)
            : null,
          moveis: [...moveis].sort(),
          sobra_texto: sobraTexto,
        })
        desenho.push({ maquina: m, ordem, numero, largura, altura, sobra: c.sobra === true, sobra_texto: sobraTexto, pecas: noDesenho })
      }
    }
  }

  // os móveis: o nome do primeiro que aparecer (o nome repete em módulos diferentes)
  const nomes = new Map<string, string>()
  for (const id of usadas) {
    const d = pecas[id]
    if (d.v3) {
      const chave = chaveDoMovel(d.v3)
      if (!nomes.has(chave)) nomes.set(chave, d.mov || 'móvel')
    }
  }
  const moveis: MovelDoProjeto[] = [...pecasDoMovel.entries()]
    .map(([chave, ids]) => ({ chave, nome: nomes.get(chave) ?? 'móvel', pecas: ids.size }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.chave.localeCompare(b.chave))

  // o pesado leva só as peças que estão em alguma chapa
  const pecasUsadas: Record<string, PecaDoProjeto> = {}
  for (const id of [...usadas].sort()) pecasUsadas[id] = pecas[id]

  const tempoTotal = ehNum(tempo.total) ? arred(tempo.total as number) : null
  return {
    cod,
    nome,
    data: texto(p.data, 40) || null,
    chapas,
    moveis,
    tempo_total_s: tempoTotal,
    aferido: tempo.aferido === true,
    desenho: { formato: 'domoby-corte', versao: 1, chapas: desenho, pecas: pecasUsadas },
  }
}

// ------------------------------------------------------------ a classificação

/** Minúsculas, sem acento, sem espaço nem pontuação ("Mini marcenaria" → "minimarcenaria"). */
export function normalizarJunto(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

export interface Classificacao {
  /** É da Minimarcenaria (está na pasta "Minimarcenaria" do FACTORY, ou o nome traz o nome dela). */
  minimarcenaria: boolean
  /** Parece da Minimarcenaria (o "JP"): fica fora até alguém confirmar. */
  pareceMinimarcenaria: boolean
  /** Os números do nome que podem ser de pedido (4 a 6 algarismos; o código do projeto não conta). */
  numeros: number[]
}

/**
 * O que entra (decisão do dono, 23/12): projeto de pedido nosso (o nome traz o
 * número de um pedido que existe — o banco confere) e projeto da Minimarcenaria
 * (pela pasta ou pelo nome). O "JP" só depois de alguém confirmar.
 */
export function classificar(cod: string, nome: string, pasta: string | null): Classificacao {
  const daPasta = normalizarJunto(pasta ?? '').includes('minimarcenaria')
  const doNome = normalizarJunto(nome).includes('minimarcenaria')
  const minimarcenaria = daPasta || doNome
  // o nome sem o código na frente ("0068 14214 e nicho duplo" → "14214 e nicho duplo")
  let resto = nome.trim()
  if (resto.startsWith(cod)) resto = resto.slice(cod.length)
  // SESSAO-96 mais-1: data no nome nunca é pedido ("28 12", "28-12", "28/12/2026", "28.12.26") —
  // dia e mês de 1 ou 2 algarismos, com o ano opcional, saem antes de procurar os números
  const semDatas = resto.replace(/(?<![0-9])[0-9]{1,2}[ ./-][0-9]{1,2}(?:[ ./-](?:[0-9]{4}|[0-9]{2}))?(?![0-9])/g, ' ')
  const numeros = [...new Set((semDatas.match(/(?<![0-9])[0-9]{4,6}(?![0-9])/g) ?? []).map(Number))]
    .filter((n) => n > 0)
    .slice(0, 10)
  const pareceMinimarcenaria = !minimarcenaria && /(^|[^a-z0-9])jp([^a-z]|$)/i.test(resto)
  return { minimarcenaria, pareceMinimarcenaria, numeros }
}

// ------------------------------------------------------------ o material na tela

const MARCAS_FIM: Record<string, string> = {
  GREENPLAC: 'Greenplac',
  DURATEX: 'Duratex',
  PLACAS_DO_BRASIL: 'Placas do Brasil',
  PLACAS: 'Placas do Brasil',
  FLORA: 'Flora',
  FLORAPLAC: 'Flora',
  GUARARAPES: 'Guararapes',
  ARAUCO: 'Arauco',
  FIBRAPLAC: 'Fibraplac',
  EUCATEX: 'Eucatex',
}
const MIUDAS = new Set(['de', 'do', 'da', 'dos', 'das', 'e'])

/**
 * O nome do material para a tela ("MDF_FREIJO_PLACAS" → "MDF Freijo · Placas do
 * Brasil"): a mesma regra do FACTORY (a cor; a marca do fim do código à parte).
 */
export function nomeDoMaterial(cod: string): string {
  const k = String(cod ?? '').trim()
  if (!k) return 'sem material'
  const ws = k.replace(/[_-]+/g, ' ').trim().split(/\s+/)
  const up = ws.map((w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase())
  let fim = ''
  let nf = 0
  for (const f of Object.keys(MARCAS_FIM)) {
    const n = f.split('_').length
    if (up.length > n && up.slice(-n).join('_') === f && f.length > fim.length) {
      fim = f
      nf = n
    }
  }
  const nome = ws
    .slice(0, ws.length - nf)
    .map((w) => {
      const b = w.toLowerCase()
      return MIUDAS.has(b) ? b : w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + b.slice(1)
    })
    .join(' ')
  return fim ? `${nome} · ${MARCAS_FIM[fim]}` : nome
}

// ------------------------------------------------------------ a impressão digital e o arquivo

/** O JSON canônico: as chaves em ordem; as listas na ordem em que vieram. */
export function canonicoCorte(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicoCorte).join(',')}]`
  if (ehObj(v)) {
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicoCorte(v[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(v ?? null)
}

export async function sha256HexCorte(dados: string | Uint8Array): Promise<string> {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : dados
  const hash = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** O que conta para "mudou?": as chapas, os móveis e o desenho (a hora de salvar não). */
export function impressaoDoProjeto(p: ProjetoLido): Promise<string> {
  return sha256HexCorte(canonicoCorte({ cod: p.cod, chapas: p.chapas, moveis: p.moveis, desenho: p.desenho }))
}

export async function gzipCorte(textoPlano: string): Promise<Uint8Array> {
  const fluxo = new Blob([textoPlano]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(fluxo).arrayBuffer())
}

export async function gunzipCorte(bytes: Uint8Array): Promise<string> {
  const fluxo = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return await new Response(fluxo).text()
}

export const ARMARIO_CORTES = 'plt-cortes'
/** O caminho do pesado no armário: o código e a impressão (o mesmo conteúdo, o mesmo arquivo). */
export const caminhoDoDesenho = (cod: string, impressao: string) => `projetos/${cod}/${impressao.slice(0, 32)}.json.gz`

// ------------------------------------------------------------ o caminho da gravação

/** O banco e o armário, do jeito de quem chama (a função da API, o roteiro do PC, o ensaio). */
export interface PortaDoCorte {
  /** Entra? É repetido? (grava o "fora do sistema" — só código e nome — quando não entra) */
  conferir(dados: {
    codigo: string
    nome: string
    pasta: string | null
    impressao: string
    numeros: number[]
    minimarcenaria: boolean
    parece_minimarcenaria: boolean
  }): Promise<{ acao: 'novo' | 'repetido' | 'fora'; tipo?: 'pedido' | 'minimarcenaria'; versao?: number }>
  /** Sobe o arquivo; true = gravou agora, false = já existia (o mesmo conteúdo). */
  subir(caminho: string, bytes: Uint8Array): Promise<boolean>
  apagar(caminho: string): Promise<void>
  receber(linha: Record<string, unknown>): Promise<{ projeto_id: number; versao: number; repetido: boolean; tipo: string; ligados: number[] }>
}

/** O mínimo do cliente do Supabase que a porta usa (o da função e o do roteiro). */
export interface ClienteSupabaseCorte {
  rpc(nome: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>
  storage: {
    from(armario: string): {
      upload(caminho: string, bytes: Uint8Array, opcoes: { contentType: string; upsert: boolean }): PromiseLike<{
        error: { message: string; statusCode?: string } | null
      }>
      remove(caminhos: string[]): PromiseLike<unknown>
    }
  }
}

/** A porta de verdade (o banco e o armário, com a chave de serviço): a MESMA da função e do roteiro. */
export function portaDoCorteDoSupabase(cliente: ClienteSupabaseCorte): PortaDoCorte {
  return {
    async conferir(dados) {
      const { data, error } = await cliente.rpc('plt_fn_corte_conferir', { p: dados })
      if (error) throw new Error(error.message)
      return data as Awaited<ReturnType<PortaDoCorte['conferir']>>
    },
    async subir(caminho, bytes) {
      const { error } = await cliente.storage.from(ARMARIO_CORTES).upload(caminho, bytes, { contentType: 'application/gzip', upsert: false })
      if (!error) return true
      // o mesmo caminho = o mesmo conteúdo (o código e a impressão): já existia
      if (/duplicate|already exists|409/i.test(`${error.message} ${error.statusCode ?? ''}`)) return false
      throw new Error(error.message)
    },
    async apagar(caminho) {
      await cliente.storage.from(ARMARIO_CORTES).remove([caminho])
    },
    async receber(linha) {
      const { data, error } = await cliente.rpc('plt_fn_corte_receber', { p: linha })
      if (error) throw new Error(error.message)
      return data as Awaited<ReturnType<PortaDoCorte['receber']>>
    },
  }
}

export interface Envelope {
  /** A pasta do FACTORY onde o projeto está (as pastas da tela dele: "Minimarcenaria", "DOMOBY"…), ou nula. */
  pasta: string | null
  /** A hora do arquivo (a última vez que foi salvo), em ISO; nula se não veio. */
  arquivoHora: string | null
}

export type RespostaCorte =
  | { status: 201 | 200; corpo: { codigo: string; situacao: 'nova_versao' | 'repetido' | 'fora_do_sistema'; versao?: number; tipo?: string; chapas?: number; pecas?: number; ligados?: number[] } }
  | { status: 413 | 422; corpo: { erro: string; campo?: string } }

/** O resumo que vai na versão (pequeno: sem nome de móvel da Minimarcenaria). */
export function resumirProjeto(p: ProjetoLido, tipo: 'pedido' | 'minimarcenaria') {
  const porMaquina = (m: Maquina) => {
    const cs = p.chapas.filter((c) => c.maquina === m)
    const tempos = cs.map((c) => c.tempo_s).filter((t): t is number => t !== null)
    return {
      chapas: cs.length,
      pecas: cs.reduce((s, c) => s + c.pecas, 0),
      tempo_s: tempos.length ? arred(tempos.reduce((s, t) => s + t, 0)) : null,
    }
  }
  return {
    data: p.data,
    aferido: p.aferido,
    tempo_total_s: p.tempo_total_s,
    cnc: porMaquina('cnc'),
    sec: porMaquina('sec'),
    // o nome do móvel só no projeto de pedido nosso (o da Minimarcenaria pode ter nome de cliente)
    moveis: p.moveis.map((m) => (tipo === 'pedido' ? m : { chave: m.chave, nome: null, pecas: m.pecas })),
  }
}

/**
 * Recebe um projeto JÁ LIDO como objeto (quem chama conferiu o tamanho do corpo).
 * A ordem: lê e valida → classifica → confere (fora? repetido?) → o pesado no
 * armário → as linhas no banco. Falhou a linha: apaga o que subiu agora.
 */
export async function receberProjeto(
  porta: PortaDoCorte,
  arquivo: unknown,
  tamanhoBytes: number,
  envelope: Envelope,
  contexto: { chaveId: number | null; origem: 'factory' | 'carga' | 'teste' },
): Promise<RespostaCorte> {
  if (tamanhoBytes > LIMITES_CORTE.arquivoBytes) return { status: 413, corpo: { erro: 'O arquivo passa de 4 MB.' } }
  const lido = lerProjeto(arquivo)
  if (ehFalha(lido)) return { status: lido.status, corpo: { erro: lido.erro, campo: lido.campo } }
  const pasta = envelope.pasta ? envelope.pasta.trim().slice(0, 120) || null : null
  const cls = classificar(lido.cod, lido.nome, pasta)
  const impressao = await impressaoDoProjeto(lido)
  const conferido = await porta.conferir({
    codigo: lido.cod,
    nome: lido.nome,
    pasta,
    impressao,
    numeros: cls.numeros,
    minimarcenaria: cls.minimarcenaria,
    parece_minimarcenaria: cls.pareceMinimarcenaria,
  })
  if (conferido.acao === 'fora') return { status: 200, corpo: { codigo: lido.cod, situacao: 'fora_do_sistema' } }
  if (conferido.acao === 'repetido') return { status: 200, corpo: { codigo: lido.cod, situacao: 'repetido', versao: conferido.versao } }
  const tipo = conferido.tipo ?? (cls.minimarcenaria ? 'minimarcenaria' : 'pedido')

  const caminho = caminhoDoDesenho(lido.cod, impressao)
  let subiuAgora = false
  try {
    subiuAgora = await porta.subir(caminho, await gzipCorte(canonicoCorte(lido.desenho)))
    const gravado = await porta.receber({
      codigo: lido.cod,
      nome: lido.nome,
      pasta,
      tipo,
      impressao,
      tamanho_bytes: tamanhoBytes,
      arquivo_caminho: caminho,
      arquivo_hora: envelope.arquivoHora,
      numeros: cls.numeros,
      minimarcenaria: cls.minimarcenaria,
      resumo: resumirProjeto(lido, tipo),
      chapas: lido.chapas,
      chave_id: contexto.chaveId,
      origem: contexto.origem,
    })
    const pecas = lido.chapas.reduce((s, c) => s + c.pecas, 0)
    return gravado.repetido
      ? { status: 200, corpo: { codigo: lido.cod, situacao: 'repetido', versao: gravado.versao } }
      : {
          status: 201,
          corpo: {
            codigo: lido.cod,
            situacao: 'nova_versao',
            versao: gravado.versao,
            tipo: gravado.tipo,
            chapas: lido.chapas.length,
            pecas,
            ligados: gravado.ligados,
          },
        }
  } catch (e) {
    if (subiuAgora) await porta.apagar(caminho).catch(() => {})
    throw e
  }
}

/** A hora do arquivo que veio no cabeçalho: só ISO de verdade passa. */
export function horaDoArquivo(v: string | null | undefined): string | null {
  if (!v) return null
  const t = Date.parse(v)
  if (!Number.isFinite(t)) return null
  return new Date(t).toISOString()
}
