// ============================================================================
// PLATAFORMA DOMOBY · O PACOTE DO MÓVEL (contrato com o FACTORY, versão 1) —
// SESSAO-88. As regras PURAS, num lugar só.
//
// Sem Deno, sem rede, sem banco: a porta da API (supabase/functions/api), a
// carga inicial (scripts/produtos/carga-inicial-factory.mjs) e o `npm test`
// usam ESTE arquivo. O contrato: _docs/Plataforma/PLT - Pacote do Movel
// (contrato com o Factory).md. Mudou uma regra lá? Muda aqui (e só aqui).
//
// O caminho da gravação (`receberPacote`) também mora aqui: quem chama dá a
// "porta" (o banco e o armário) — a função da API dá a de verdade; a carga
// inicial, a de verdade ou a do ensaio local.
//
// SESSAO-89: a forma 3D é conferida no formato que o visualizador lê
// (forma3d.ts) e vai TAMBÉM para um arquivo próprio no armário (formas/…), para a
// tela do 3D nunca baixar o pacote inteiro. A carga do 3D dos rascunhos
// (`carregarForma3d`) usa o mesmo validador e o mesmo armário.
//
// SESSAO-93: o contrato 1.1 (o que veio na 1 continua valendo): `versao_formato`
// pode ser 1 ou 1.1 e a peça de chapa pode trazer `colagem` ({ tipo: "D" duplado
// ou "E" engrossado, par }). As peças viram linhas no banco, uma por peça física
// (`pecasDaVersao`), gravadas junto com a versão. A origem nova "puxada do
// FACTORY" (o puxador que roda o leitor do FACTORY no PC do dono).
// ============================================================================

import { caminhoDaForma, conferirMedidas, validarForma3d, type Forma3d } from './forma3d.ts'

export const LIMITES = {
  pacoteBytes: 4 * 1024 * 1024,
  forma3dBytes: 3 * 1024 * 1024,
  fotoBytes: 300 * 1024,
  fichaBytes: 100 * 1024,
  pecas: 2000,
  usinagensPorPeca: 500,
  ferragens: 500,
  consumos: 500,
  /** SESSAO-93: a soma das quantidades (as peças físicas, uma linha cada no banco). */
  pecasFisicas: 5000,
} as const

export const UNIDADES = ['un', 'm', 'kg', 'ml'] as const

/** Situação de uma versão (a mesma lista do banco). */
export type SituacaoVersao = 'rascunho' | 'pendente' | 'aprovada' | 'recusada' | 'substituida'
export type OrigemVersao = 'factory' | 'carga_inicial' | 'teste' | 'puxada_factory'

/** As versões do contrato aceitas (SESSAO-93: a 1.1 acrescenta a colagem; a 1 continua valendo). */
export const VERSOES_DO_FORMATO = [1, 1.1] as const
/** A colagem da peça (os termos do Parizot: duplado e engrossado — nunca "chapeado"). */
export const TIPOS_DE_COLAGEM = ['D', 'E'] as const

export interface FalhaPacote {
  /** 413 (grande demais) ou 422 (fora do contrato). */
  status: 413 | 422
  campo: string
  erro: string
}

export interface OpcoesValidacao {
  /**
   * A carga inicial (os 69 rascunhos da pasta DOMOBY): aceita sem peças e a
   * versão 0 — o retrato de antes da primeira exportação do FACTORY.
   */
  cargaInicial?: boolean
}

type Obj = Record<string, unknown>

const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const ehInt = (v: unknown): v is number => ehNum(v) && Number.isInteger(v)
// eslint-disable-next-line no-control-regex
const CONTROLE = /[\u0000-\u001f\u007f]/

class Recusa extends Error {
  falha: FalhaPacote
  constructor(falha: FalhaPacote) {
    super(falha.erro)
    this.falha = falha
  }
}

function recusar(campo: string, erro: string, status: 413 | 422 = 422): never {
  throw new Recusa({ status, campo, erro })
}

function soChaves(o: Obj, campo: string, permitidas: readonly string[]) {
  for (const k of Object.keys(o)) {
    if (!permitidas.includes(k)) {
      recusar(campo ? `${campo}.${k}` : k, `O campo "${campo ? `${campo}.${k}` : k}" não existe no contrato (versão 1.1). Tire-o do pacote.`)
    }
  }
}

function texto(v: unknown, campo: string, max: number, obrigatorio = true): string | null {
  if (v === undefined || v === null) {
    if (obrigatorio) recusar(campo, `Falta "${campo}": é texto obrigatório (até ${max} letras).`)
    return null
  }
  if (typeof v !== 'string') recusar(campo, `"${campo}" tem que ser texto.`)
  const t = v.trim()
  if (obrigatorio && t.length === 0) recusar(campo, `"${campo}" não pode ser vazio.`)
  if (t.length > max) recusar(campo, `"${campo}" passa de ${max} letras: encurte.`)
  if (CONTROLE.test(t)) recusar(campo, `"${campo}" tem caractere de controle (quebra de linha, tabulação): mande texto puro numa linha.`)
  return t
}

function numero(v: unknown, campo: string, min: number, max: number, { inteiro = false, minInclusivo = false } = {}): number {
  if (!(inteiro ? ehInt(v) : ehNum(v))) {
    recusar(campo, `"${campo}" tem que ser ${inteiro ? 'número inteiro' : 'número'} (com ponto como separador decimal, sem aspas).`)
  }
  const n = v as number
  const ok = (minInclusivo ? n >= min : n > min) && n <= max
  if (!ok) recusar(campo, `"${campo}" = ${n} está fora da faixa (${minInclusivo ? 'de' : 'acima de'} ${min} até ${max}).`)
  return n
}

/** Tamanho em bytes do JSON de um valor (UTF-8). */
export function bytesDoJson(v: unknown): number {
  return new TextEncoder().encode(JSON.stringify(v)).length
}

const DATA_COM_FUSO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** Base64 → bytes (sem depender de Buffer nem de atob com texto grande). */
export function base64ParaBytes(b64: string): Uint8Array | null {
  const limpo = b64.replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(limpo) || limpo.length % 4 !== 0) return null
  const binario = atob(limpo)
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i)
  return bytes
}

function validarPeca(p: unknown, i: number, refs: Set<number>): void {
  const campo = `pecas[${i}]`
  if (!ehObj(p)) recusar(campo, `"${campo}" tem que ser um objeto.`)
  const ref = numero(p.ref, `${campo}.ref`, 1, 1_000_000, { inteiro: true, minInclusivo: true })
  if (refs.has(ref)) recusar(`${campo}.ref`, `A peça ref ${ref} aparece duas vezes: a ref é única dentro do pacote.`)
  refs.add(ref)
  texto(p.nome, `${campo}.nome`, 80)
  numero(p.qtd, `${campo}.qtd`, 1, 10_000, { inteiro: true, minInclusivo: true })
  texto(p.material, `${campo}.material`, 60)
  if (p.tipo === 'chapa') {
    soChaves(p, campo, ['ref', 'nome', 'qtd', 'tipo', 'comprimento_mm', 'largura_mm', 'espessura_mm', 'material', 'veio', 'fitas', 'usinagens', 'colagem'])
    numero(p.comprimento_mm, `${campo}.comprimento_mm`, 0, 6000)
    numero(p.largura_mm, `${campo}.largura_mm`, 0, 6000)
    numero(p.espessura_mm, `${campo}.espessura_mm`, 0, 100)
    if (typeof p.veio !== 'boolean') recusar(`${campo}.veio`, `"${campo}.veio" tem que ser true (não gira no corte) ou false (pode girar).`)
    if (!ehObj(p.fitas)) recusar(`${campo}.fitas`, `"${campo}.fitas" tem que ser um objeto com c1, c2, l1 e l2 (null = sem fita).`)
    soChaves(p.fitas, `${campo}.fitas`, ['c1', 'c2', 'l1', 'l2'])
    for (const lado of ['c1', 'c2', 'l1', 'l2']) {
      if (!(lado in p.fitas)) recusar(`${campo}.fitas.${lado}`, `Falta "${campo}.fitas.${lado}" (null = sem fita).`)
      texto(p.fitas[lado], `${campo}.fitas.${lado}`, 60, false)
    }
    // SESSAO-93 (contrato 1.1): a colagem — opcional; D = duplado, E = engrossado; o par
    // junta as peças coladas umas nas outras (as do mesmo número)
    if (p.colagem !== undefined && p.colagem !== null) {
      const c = `${campo}.colagem`
      if (!ehObj(p.colagem)) recusar(c, `"${c}" tem que ser um objeto com tipo ("D" duplado ou "E" engrossado) e par.`)
      soChaves(p.colagem, c, ['tipo', 'par'])
      if (!TIPOS_DE_COLAGEM.includes(p.colagem.tipo as (typeof TIPOS_DE_COLAGEM)[number]))
        recusar(`${c}.tipo`, `"${c}.tipo" tem que ser "D" (duplado) ou "E" (engrossado).`)
      numero(p.colagem.par, `${c}.par`, 1, 10_000, { inteiro: true, minInclusivo: true })
    }
  } else if (p.tipo === 'tubo') {
    soChaves(p, campo, ['ref', 'nome', 'qtd', 'tipo', 'perfil', 'parede_mm', 'comprimento_mm', 'material', 'usinagens'])
    texto(p.perfil, `${campo}.perfil`, 20)
    numero(p.parede_mm, `${campo}.parede_mm`, 0, 20)
    numero(p.comprimento_mm, `${campo}.comprimento_mm`, 0, 12_000)
  } else {
    recusar(`${campo}.tipo`, `"${campo}.tipo" tem que ser "chapa" ou "tubo".`)
  }
  if (p.usinagens !== undefined && p.usinagens !== null) {
    if (!Array.isArray(p.usinagens)) recusar(`${campo}.usinagens`, `"${campo}.usinagens" tem que ser uma lista.`)
    if (p.usinagens.length > LIMITES.usinagensPorPeca)
      recusar(`${campo}.usinagens`, `"${campo}.usinagens" passa de ${LIMITES.usinagensPorPeca} itens.`)
  }
}

function validarItens(v: unknown, campo: 'ferragens' | 'consumos', max: number): void {
  if (!Array.isArray(v)) recusar(campo, `"${campo}" tem que ser uma lista (pode ser vazia).`)
  if (v.length > max) recusar(campo, `"${campo}" passa de ${max} itens.`)
  v.forEach((it, i) => {
    const c = `${campo}[${i}]`
    if (!ehObj(it)) recusar(c, `"${c}" tem que ser um objeto.`)
    soChaves(it, c, ['codigo', 'nome', 'qtd', 'unidade'])
    texto(it.codigo, `${c}.codigo`, 60)
    texto(it.nome, `${c}.nome`, 120)
    numero(it.qtd, `${c}.qtd`, 0, 100_000)
    if (!UNIDADES.includes(it.unidade as (typeof UNIDADES)[number]))
      recusar(`${c}.unidade`, `"${c}.unidade" tem que ser ${UNIDADES.map((u) => `"${u}"`).join(', ')}.`)
  })
}

export interface Pacote {
  formato: 'domoby-movel'
  versao_formato: 1 | 1.1
  origem: { programa: string; versao_programa: string; instalacao: string }
  modelo: { codigo: string; nome: string; linha?: string | null; versao: number; alterado_em: string }
  medidas_mm: { largura: number; altura: number; profundidade: number }
  peso_kg: number
  pecas: Obj[]
  ferragens: Obj[]
  consumos?: Obj[]
  forma3d?: Obj | null
  ficha_transporte?: Obj | null
  foto_png_base64?: string | null
}

/** O pacote é "de teste" quando a instalação de origem se chama "teste" (D-703). */
export function ehPacoteDeTeste(p: Pacote): boolean {
  return p.origem.instalacao.trim().toLowerCase() === 'teste'
}

/**
 * Confere o pacote inteiro contra o contrato. Devolve null (tudo certo) ou a
 * falha com o campo e o que fazer. Nunca lança.
 */
export function validarPacote(p: unknown, opcoes: OpcoesValidacao = {}): FalhaPacote | null {
  try {
    if (!ehObj(p)) recusar('(corpo)', 'O corpo tem que ser um objeto JSON (o pacote do móvel).')
    soChaves(p, '', ['formato', 'versao_formato', 'origem', 'modelo', 'medidas_mm', 'peso_kg', 'pecas', 'ferragens',
      'consumos', 'forma3d', 'ficha_transporte', 'foto_png_base64'])
    if (p.formato !== 'domoby-movel') recusar('formato', '"formato" tem que ser "domoby-movel".')
    if (!VERSOES_DO_FORMATO.includes(p.versao_formato as (typeof VERSOES_DO_FORMATO)[number]))
      recusar('versao_formato', '"versao_formato" tem que ser 1 ou 1.1 (as versões aceitas do contrato).')

    if (!ehObj(p.origem)) recusar('origem', 'Falta "origem" (programa, versao_programa e instalacao).')
    soChaves(p.origem, 'origem', ['programa', 'versao_programa', 'instalacao'])
    texto(p.origem.programa, 'origem.programa', 60)
    texto(p.origem.versao_programa, 'origem.versao_programa', 60)
    texto(p.origem.instalacao, 'origem.instalacao', 60)

    if (!ehObj(p.modelo)) recusar('modelo', 'Falta "modelo" (codigo, nome, versao e alterado_em).')
    soChaves(p.modelo, 'modelo', ['codigo', 'nome', 'linha', 'versao', 'alterado_em'])
    if (typeof p.modelo.codigo !== 'string' || !/^[a-z0-9-]{4,40}$/.test(p.modelo.codigo))
      recusar('modelo.codigo', '"modelo.codigo" tem que ter de 4 a 40 letras minúsculas, números ou hífen — e nunca muda.')
    texto(p.modelo.nome, 'modelo.nome', 120)
    texto(p.modelo.linha, 'modelo.linha', 120, false)
    numero(p.modelo.versao, 'modelo.versao', opcoes.cargaInicial ? 0 : 1, 1_000_000, { inteiro: true, minInclusivo: true })
    if (typeof p.modelo.alterado_em !== 'string' || !DATA_COM_FUSO.test(p.modelo.alterado_em) || Number.isNaN(Date.parse(p.modelo.alterado_em)))
      recusar('modelo.alterado_em', '"modelo.alterado_em" tem que ser data e hora com fuso (ex.: 2026-12-22T10:15:00-03:00).')

    if (!ehObj(p.medidas_mm)) recusar('medidas_mm', 'Falta "medidas_mm" (largura, altura e profundidade do móvel montado, em milímetros).')
    soChaves(p.medidas_mm, 'medidas_mm', ['largura', 'altura', 'profundidade'])
    for (const m of ['largura', 'altura', 'profundidade']) numero(p.medidas_mm[m], `medidas_mm.${m}`, 0, 10_000)
    numero(p.peso_kg, 'peso_kg', 0, 2000)

    if (!Array.isArray(p.pecas)) recusar('pecas', '"pecas" tem que ser uma lista com as chapas e os tubos.')
    if (p.pecas.length > LIMITES.pecas) recusar('pecas', `"pecas" passa de ${LIMITES.pecas} linhas: junte as peças iguais numa linha só, com qtd.`)
    const refs = new Set<number>()
    p.pecas.forEach((peca, i) => validarPeca(peca, i, refs))
    const fisicas = p.pecas.reduce((s: number, peca) => s + Number((peca as Obj).qtd), 0)
    if (fisicas > LIMITES.pecasFisicas)
      recusar('pecas', `O móvel passa de ${LIMITES.pecasFisicas.toLocaleString('pt-BR')} peças físicas (a soma das quantidades).`)

    validarItens(p.ferragens, 'ferragens', LIMITES.ferragens)
    if (p.consumos !== undefined && p.consumos !== null) validarItens(p.consumos, 'consumos', LIMITES.consumos)

    if (p.forma3d !== undefined && p.forma3d !== null) {
      if (!ehObj(p.forma3d)) recusar('forma3d', '"forma3d" tem que ser o objeto do visualizador (ou null).')
      if (bytesDoJson(p.forma3d) > LIMITES.forma3dBytes) recusar('forma3d', 'A forma 3D passa de 3 MB.', 413)
      // SESSAO-89: o formato inteiro que o visualizador lê (campo a mais continua aceito)
      const falhaForma = validarForma3d(p.forma3d)
      if (falhaForma) recusar(falhaForma.campo, falhaForma.erro)
    }
    if (p.ficha_transporte !== undefined && p.ficha_transporte !== null) {
      if (!ehObj(p.ficha_transporte)) recusar('ficha_transporte', '"ficha_transporte" tem que ser um objeto (ou null).')
      if (bytesDoJson(p.ficha_transporte) > LIMITES.fichaBytes) recusar('ficha_transporte', 'A ficha de transporte passa de 100 KB.', 413)
    }
    if (p.foto_png_base64 !== undefined && p.foto_png_base64 !== null) {
      if (typeof p.foto_png_base64 !== 'string') recusar('foto_png_base64', '"foto_png_base64" tem que ser texto em base64 (ou null).')
      if (p.foto_png_base64.length > Math.ceil((LIMITES.fotoBytes * 4) / 3) + 8)
        recusar('foto_png_base64', 'A foto passa de 300 KB: mande a miniatura de uns 420 px.', 413)
      const bytes = base64ParaBytes(p.foto_png_base64)
      if (!bytes) recusar('foto_png_base64', '"foto_png_base64" não é base64 válido.')
      if (bytes.length > LIMITES.fotoBytes) recusar('foto_png_base64', 'A foto passa de 300 KB: mande a miniatura de uns 420 px.', 413)
      if (bytes.length < PNG.length || PNG.some((b, i) => bytes[i] !== b)) recusar('foto_png_base64', 'A foto tem que ser PNG.')
    }

    const pacote = p as unknown as Pacote
    if (pacote.pecas.length === 0 && !opcoes.cargaInicial && !ehPacoteDeTeste(pacote))
      recusar('pecas', 'Pacote sem peças só é aceito como teste (origem.instalacao = "teste"). Mande as chapas e os tubos.')
    return null
  } catch (e) {
    if (e instanceof Recusa) return e.falha
    return { status: 422, campo: '(corpo)', erro: 'O pacote não segue o contrato.' }
  }
}

// ------------------------------------------------------------ a impressão digital

/** O JSON canônico: as chaves em ordem; as listas na ordem em que vieram. */
export function canonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`
  if (ehObj(v)) {
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico(v[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(v ?? null)
}

export async function sha256Hex(dados: string | Uint8Array): Promise<string> {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : dados
  const hash = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** A impressão digital do conteúdo (o mesmo pacote, a mesma impressão — espaço e ordem das chaves não contam). */
export function impressaoDoPacote(p: Pacote): Promise<string> {
  return sha256Hex(canonico(p))
}

export async function gzip(texto: string): Promise<Uint8Array> {
  const fluxo = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(fluxo).arrayBuffer())
}

export async function gunzip(bytes: Uint8Array): Promise<string> {
  const fluxo = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return await new Response(fluxo).text()
}

// ------------------------------------------------------------ o resumo (vai no banco)

export interface Resumo {
  medidas_mm: { largura: number; altura: number; profundidade: number }
  peso_kg: number
  pecas: { linhas: number; total: number; chapas: number; tubos: number }
  /** m² de chapa por material e espessura. */
  chapas_m2: { material: string; espessura_mm: number; m2: number }[]
  /** metros de tubo por perfil e material. */
  tubos_m: { perfil: string; material: string; m: number }[]
  ferragens: { linhas: number; total: number }
  consumos: number
  usinagens: number
  tem_forma3d: boolean
  tem_ficha_transporte: boolean
  tem_foto: boolean
}

const arred = (n: number, casas = 3) => Math.round(n * 10 ** casas) / 10 ** casas
const MAX_GRUPOS = 40

/** O resumo pequeno (poucos KB) que o banco guarda e a tela compara. */
export function resumirPacote(p: Pacote): Resumo {
  const chapas = new Map<string, { material: string; espessura_mm: number; m2: number }>()
  const tubos = new Map<string, { perfil: string; material: string; m: number }>()
  let total = 0
  let nChapas = 0
  let nTubos = 0
  let usinagens = 0
  for (const peca of p.pecas) {
    const qtd = Number(peca.qtd)
    total += qtd
    if (Array.isArray(peca.usinagens)) usinagens += peca.usinagens.length * qtd
    if (peca.tipo === 'chapa') {
      nChapas += qtd
      const chave = `${peca.material}|${peca.espessura_mm}`
      const g = chapas.get(chave) ?? { material: String(peca.material), espessura_mm: Number(peca.espessura_mm), m2: 0 }
      g.m2 += (Number(peca.comprimento_mm) * Number(peca.largura_mm) * qtd) / 1_000_000
      chapas.set(chave, g)
    } else {
      nTubos += qtd
      const chave = `${peca.perfil}|${peca.material}`
      const g = tubos.get(chave) ?? { perfil: String(peca.perfil), material: String(peca.material), m: 0 }
      g.m += (Number(peca.comprimento_mm) * qtd) / 1000
      tubos.set(chave, g)
    }
  }
  const ferragens = p.ferragens.reduce((s, f) => s + Number(f.qtd), 0)
  return {
    medidas_mm: { largura: p.medidas_mm.largura, altura: p.medidas_mm.altura, profundidade: p.medidas_mm.profundidade },
    peso_kg: p.peso_kg,
    pecas: { linhas: p.pecas.length, total, chapas: nChapas, tubos: nTubos },
    chapas_m2: [...chapas.values()]
      .map((g) => ({ ...g, m2: arred(g.m2) }))
      .sort((a, b) => b.m2 - a.m2)
      .slice(0, MAX_GRUPOS),
    tubos_m: [...tubos.values()]
      .map((g) => ({ ...g, m: arred(g.m) }))
      .sort((a, b) => b.m - a.m)
      .slice(0, MAX_GRUPOS),
    ferragens: { linhas: p.ferragens.length, total: arred(ferragens) },
    consumos: Array.isArray(p.consumos) ? p.consumos.length : 0,
    usinagens,
    tem_forma3d: p.forma3d != null,
    tem_ficha_transporte: p.ficha_transporte != null,
    tem_foto: p.foto_png_base64 != null,
  }
}

// ------------------------------------------------------------ as peças no banco (SESSAO-93)

/** Uma peça física como vai para o banco (plt_modelo_pecas): uma linha por peça. */
export interface PecaDaVersao {
  numero: number
  copia: number
  nome: string
  tipo: 'chapa' | 'tubo'
  comprimento_mm: number
  largura_mm: number | null
  espessura_mm: number | null
  perfil: string | null
  parede_mm: number | null
  material: string
  veio: boolean | null
  fita_c1: string | null
  fita_c2: string | null
  fita_l1: string | null
  fita_l2: string | null
  colagem_tipo: 'D' | 'E' | null
  colagem_par: number | null
  usinagens: number
}

/**
 * As peças do pacote, uma por peça FÍSICA: a linha com quantidade N vira N linhas
 * (cópias 1…N, o mesmo número); a do puxador já vem uma por peça (cópia 1). As
 * usinagens ficam no pacote guardado — aqui só a contagem.
 */
export function pecasDaVersao(p: Pacote): PecaDaVersao[] {
  const saida: PecaDaVersao[] = []
  for (const peca of p.pecas) {
    const chapa = peca.tipo === 'chapa'
    const fitas = (chapa && ehObj(peca.fitas) ? peca.fitas : {}) as Record<string, string | null>
    const colagem = chapa && ehObj(peca.colagem) ? (peca.colagem as { tipo: 'D' | 'E'; par: number }) : null
    const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
    const base = {
      numero: Number(peca.ref),
      nome: String(peca.nome).trim(),
      tipo: (chapa ? 'chapa' : 'tubo') as 'chapa' | 'tubo',
      comprimento_mm: Number(peca.comprimento_mm),
      largura_mm: chapa ? Number(peca.largura_mm) : null,
      espessura_mm: chapa ? Number(peca.espessura_mm) : null,
      perfil: chapa ? null : txt(peca.perfil),
      parede_mm: chapa ? null : Number(peca.parede_mm),
      material: String(peca.material).trim(),
      veio: chapa ? Boolean(peca.veio) : null,
      fita_c1: txt(fitas.c1),
      fita_c2: txt(fitas.c2),
      fita_l1: txt(fitas.l1),
      fita_l2: txt(fitas.l2),
      colagem_tipo: colagem?.tipo ?? null,
      colagem_par: colagem?.par ?? null,
      usinagens: Array.isArray(peca.usinagens) ? peca.usinagens.length : 0,
    }
    for (let copia = 1; copia <= Number(peca.qtd); copia += 1) saida.push({ ...base, copia })
  }
  return saida
}

// ------------------------------------------------------------ o caminho da gravação

/** Onde cada arquivo mora: o pacote e a forma no armário privado; a foto no público. */
export type Armario = 'pacote' | 'foto' | 'forma'

/** O banco e o armário, do jeito de quem chama (a função da API, a carga, o ensaio). */
export interface PortaDoPacote {
  conferir(codigo: string, versao: number, impressao: string): Promise<{ acao: 'novo' | 'repetido' | 'conflito'; situacao?: SituacaoVersao; ultima_versao?: number | null }>
  /** Sobe o arquivo; devolve true se gravou agora, false se já existia (o mesmo conteúdo). */
  subir(armario: Armario, caminho: string, bytes: Uint8Array, tipo: string): Promise<boolean>
  apagar(armario: Armario, caminho: string): Promise<void>
  /** Grava a versão. Conflito de versão lança um erro com `conflito: true` e `ultimaVersao`. */
  receber(linha: Record<string, unknown>): Promise<{ codigo: string; versao: number; situacao: SituacaoVersao; repetido: boolean }>
}

export const ARMARIO_PACOTES = 'plt-modelos'
export const ARMARIO_FOTOS = 'plt-imagens'

/** O mínimo do cliente do Supabase que a porta usa (o da função e o do roteiro). */
export interface ClienteSupabase {
  rpc(nome: string, args: Record<string, unknown>): PromiseLike<{
    data: unknown
    error: { message: string; code?: string; details?: string | null } | null
  }>
  storage: {
    from(armario: string): {
      upload(caminho: string, bytes: Uint8Array, opcoes: { contentType: string; upsert: boolean }): PromiseLike<{
        error: { message: string; statusCode?: string } | null
      }>
      remove(caminhos: string[]): PromiseLike<unknown>
    }
  }
}

/**
 * A porta de verdade (o banco e os armários do Supabase, com a chave de serviço):
 * a MESMA para a função da API e para a carga inicial.
 */
export function portaDoSupabase(cliente: ClienteSupabase): PortaDoPacote {
  const armario = (a: Armario) => (a === 'foto' ? ARMARIO_FOTOS : ARMARIO_PACOTES)
  return {
    async conferir(codigo, versao, impressao) {
      const { data, error } = await cliente.rpc('plt_fn_modelo_conferir', {
        p_codigo: codigo,
        p_versao: versao,
        p_impressao: impressao,
      })
      if (error) throw new Error(error.message)
      return data as { acao: 'novo' | 'repetido' | 'conflito'; situacao?: SituacaoVersao; ultima_versao?: number | null }
    },
    async subir(a, caminho, bytes, tipo) {
      const { error } = await cliente.storage.from(armario(a)).upload(caminho, bytes, { contentType: tipo, upsert: false })
      if (!error) return true
      // o mesmo caminho = o mesmo conteúdo (código, versão e impressão): já existia
      if (/duplicate|already exists|409/i.test(`${error.message} ${error.statusCode ?? ''}`)) return false
      throw new Error(error.message)
    },
    async apagar(a, caminho) {
      await cliente.storage.from(armario(a)).remove([caminho])
    },
    async receber(linha) {
      const { data, error } = await cliente.rpc('plt_fn_modelo_receber', { p: linha })
      if (error) {
        if (error.code === 'P0409') throw new ConflitoDeVersao(error.details ? Number(error.details) : null)
        throw new Error(error.message)
      }
      return data as { codigo: string; versao: number; situacao: SituacaoVersao; repetido: boolean }
    },
  }
}

export type Resposta =
  | { status: 201 | 200; corpo: { codigo: string; versao: number; situacao: SituacaoVersao; repetido?: true } }
  | { status: 409; corpo: { erro: string; ultima_versao: number | null } }
  | { status: 413 | 422; corpo: { erro: string; campo?: string } }

export const caminhoDoPacote = (codigo: string, versao: number, impressao: string) =>
  `pacotes/${codigo}/v${versao}-${impressao.slice(0, 16)}.json.gz`
export const caminhoDaFoto = (codigo: string, versao: number, impressao: string) =>
  `modelos/${codigo}/v${versao}-${impressao.slice(0, 16)}.png`

export class ConflitoDeVersao extends Error {
  conflito = true as const
  ultimaVersao: number | null
  constructor(ultimaVersao: number | null) {
    super('conflito')
    this.ultimaVersao = ultimaVersao
  }
}

/**
 * Recebe um pacote JÁ LIDO como objeto (a porta conferiu o tamanho do corpo antes).
 * A ordem (critério da demanda): valida → confere → o arquivo no armário → a
 * linha no banco. Falhou a linha: apaga o que subiu agora (nada pela metade). O
 * caminho do arquivo é o conteúdo (código, versão, impressão): um envio que caiu
 * no meio e tenta de novo reaproveita o mesmo arquivo.
 */
export async function receberPacote(
  porta: PortaDoPacote,
  corpo: unknown,
  tamanhoBytes: number,
  contexto: { origem: OrigemVersao; chaveId: number | null; cargaInicial?: boolean },
): Promise<Resposta> {
  if (tamanhoBytes > LIMITES.pacoteBytes) return { status: 413, corpo: { erro: 'O pacote passa de 4 MB.' } }
  const falha = validarPacote(corpo, { cargaInicial: contexto.cargaInicial })
  if (falha) return { status: falha.status, corpo: { erro: falha.erro, campo: falha.campo } }
  const pacote = corpo as Pacote
  const { codigo, versao } = pacote.modelo
  const impressao = await impressaoDoPacote(pacote)

  const conferido = await porta.conferir(codigo, versao, impressao)
  if (conferido.acao === 'repetido') {
    return { status: 200, corpo: { codigo, versao, situacao: conferido.situacao ?? 'pendente', repetido: true } }
  }
  if (conferido.acao === 'conflito') {
    return {
      status: 409,
      corpo: {
        erro: `A versão ${versao} é menor ou igual à última recebida com outro conteúdo. Suba a versão e mande de novo.`,
        ultima_versao: conferido.ultima_versao ?? null,
      },
    }
  }

  const origem: OrigemVersao = contexto.origem === 'factory' && ehPacoteDeTeste(pacote) ? 'teste' : contexto.origem
  const arquivo = caminhoDoPacote(codigo, versao, impressao)
  const subidos: [Armario, string][] = []
  try {
    const comprimido = await gzip(canonico(pacote))
    if (await porta.subir('pacote', arquivo, comprimido, 'application/gzip')) subidos.push(['pacote', arquivo])
    // SESSAO-89: a forma 3D também num arquivo próprio (a tela do 3D lê só ela)
    let forma: string | null = null
    if (pacote.forma3d) {
      const texto = canonico(pacote.forma3d)
      forma = caminhoDaForma(codigo, versao, await sha256Hex(texto))
      if (await porta.subir('forma', forma, await gzip(texto), 'application/gzip')) subidos.push(['forma', forma])
    }
    let foto: string | null = null
    if (pacote.foto_png_base64) {
      foto = caminhoDaFoto(codigo, versao, impressao)
      if (await porta.subir('foto', foto, base64ParaBytes(pacote.foto_png_base64)!, 'image/png')) subidos.push(['foto', foto])
    }
    const gravado = await porta.receber({
      codigo,
      versao,
      nome: pacote.modelo.nome.trim(),
      linha: pacote.modelo.linha?.trim() || null,
      alterado_em: pacote.modelo.alterado_em,
      origem,
      impressao,
      tamanho_bytes: tamanhoBytes,
      arquivo_caminho: arquivo,
      foto_caminho: foto,
      forma3d_caminho: forma,
      resumo: resumirPacote(pacote),
      chave_id: contexto.chaveId,
      // SESSAO-93: as peças nascem com a versão (uma linha por peça física)
      pecas: pecasDaVersao(pacote),
    })
    return gravado.repetido
      ? { status: 200, corpo: { codigo, versao, situacao: gravado.situacao, repetido: true } }
      : { status: 201, corpo: { codigo, versao, situacao: gravado.situacao } }
  } catch (e) {
    for (const [armario, caminho] of subidos) {
      await porta.apagar(armario, caminho).catch(() => {})
    }
    if (e instanceof ConflitoDeVersao) {
      return {
        status: 409,
        corpo: {
          erro: `A versão ${versao} é menor ou igual à última recebida com outro conteúdo. Suba a versão e mande de novo.`,
          ultima_versao: e.ultimaVersao,
        },
      }
    }
    throw e
  }
}

// ------------------------------------------------------------ a comparação (a tela)

export interface Diferenca {
  campo: string
  antes: string
  depois: string
}

const fmt = (n: number | undefined, casas = 1) =>
  n === undefined ? '—' : n.toLocaleString('pt-BR', { maximumFractionDigits: casas })

/** O que muda da aprovada para a que espera (para aprovar sabendo). Sem aprovada: tudo é novo. */
export function compararResumos(aprovada: Resumo | null, nova: Resumo): Diferenca[] {
  const linhas: Diferenca[] = []
  const add = (campo: string, a: string, d: string) => {
    if (a !== d) linhas.push({ campo, antes: a, depois: d })
  }
  const med = (r: Resumo | null) =>
    r ? `${fmt(r.medidas_mm.largura, 0)} × ${fmt(r.medidas_mm.altura, 0)} × ${fmt(r.medidas_mm.profundidade, 0)} mm` : '—'
  add('Medidas (L × A × P)', med(aprovada), med(nova))
  add('Peso', aprovada ? `${fmt(aprovada.peso_kg)} kg` : '—', `${fmt(nova.peso_kg)} kg`)
  add('Peças', aprovada ? `${aprovada.pecas.total} (${aprovada.pecas.linhas} linhas)` : '—', `${nova.pecas.total} (${nova.pecas.linhas} linhas)`)
  const chapas = new Map<string, [number, number]>()
  for (const g of aprovada?.chapas_m2 ?? []) chapas.set(`${g.material} ${fmt(g.espessura_mm)} mm`, [g.m2, 0])
  for (const g of nova.chapas_m2) {
    const k = `${g.material} ${fmt(g.espessura_mm)} mm`
    chapas.set(k, [chapas.get(k)?.[0] ?? 0, g.m2])
  }
  for (const [k, [a, d]] of chapas) add(`Chapa ${k}`, a ? `${fmt(a, 3)} m²` : '—', d ? `${fmt(d, 3)} m²` : '—')
  const tubos = new Map<string, [number, number]>()
  for (const g of aprovada?.tubos_m ?? []) tubos.set(`${g.perfil} ${g.material}`, [g.m, 0])
  for (const g of nova.tubos_m) {
    const k = `${g.perfil} ${g.material}`
    tubos.set(k, [tubos.get(k)?.[0] ?? 0, g.m])
  }
  for (const [k, [a, d]] of tubos) add(`Tubo ${k}`, a ? `${fmt(a, 3)} m` : '—', d ? `${fmt(d, 3)} m` : '—')
  add('Ferragens', aprovada ? `${fmt(aprovada.ferragens.total)} (${aprovada.ferragens.linhas} tipos)` : '—',
    `${fmt(nova.ferragens.total)} (${nova.ferragens.linhas} tipos)`)
  add('Forma 3D', aprovada ? (aprovada.tem_forma3d ? 'tem' : 'não tem') : '—', nova.tem_forma3d ? 'tem' : 'não tem')
  add('Ficha de transporte', aprovada ? (aprovada.tem_ficha_transporte ? 'tem' : 'não tem') : '—',
    nova.tem_ficha_transporte ? 'tem' : 'não tem')
  return linhas
}

// ------------------------------------------------------------ a carga do 3D (SESSAO-89)

/** O estado da versão 0 (a carga inicial) de um código, para a carga do 3D. */
export interface VersaoDaCarga {
  existe: boolean
  versao_id?: number
  nome?: string
  origem?: OrigemVersao
  situacao?: SituacaoVersao
  medidas_mm?: { largura: number; altura: number; profundidade: number } | null
  forma3d_caminho?: string | null
}

/** O banco e o armário da carga do 3D (a de verdade, pela chave de serviço, ou a do ensaio). */
export interface PortaDaCarga3d {
  versaoDaCarga(codigo: string): Promise<VersaoDaCarga>
  subir(armario: 'forma', caminho: string, bytes: Uint8Array, tipo: string): Promise<boolean>
  apagar(armario: 'forma', caminho: string): Promise<void>
  /** Põe o caminho na versão 0. "repetida" = já tinha este mesmo caminho. */
  porForma(codigo: string, caminho: string): Promise<{ resultado: 'gravada' | 'repetida' }>
}

export function portaDaCarga3dDoSupabase(cliente: ClienteSupabase): PortaDaCarga3d {
  const doArmario = portaDoSupabase(cliente)
  return {
    async versaoDaCarga(codigo) {
      const { data, error } = await cliente.rpc('plt_fn_modelo_carga3d_versao', { p_codigo: codigo })
      if (error) throw new Error(error.message)
      return data as VersaoDaCarga
    },
    subir: (a, caminho, bytes, tipo) => doArmario.subir(a, caminho, bytes, tipo),
    apagar: (a, caminho) => doArmario.apagar(a, caminho),
    async porForma(codigo, caminho) {
      const { data, error } = await cliente.rpc('plt_fn_modelo_carga3d_gravar', { p_codigo: codigo, p_caminho: caminho })
      if (error) throw new Error(error.message)
      return data as { resultado: 'gravada' | 'repetida' }
    },
  }
}

export type ResultadoDaCarga3d =
  | { codigo: string; resultado: 'gravada' | 'ja_tinha' | 'conferida'; caminho: string; nome?: string }
  | { codigo: string; resultado: 'recusada'; motivo: string; nome?: string }

/**
 * Põe a forma 3D na versão 0 (a da carga inicial) de um modelo, pelo mesmo
 * validador da porta e pelo mesmo armário. A ordem: valida → confere o modelo e as
 * medidas → o arquivo no armário → o caminho na versão. Falhou o caminho: apaga o
 * arquivo que subiu agora (nada pela metade, nada órfão). Rodar de novo não muda
 * nada (o caminho é o conteúdo). `seco`: confere tudo e não grava.
 */
export async function carregarForma3d(
  porta: PortaDaCarga3d,
  codigo: string,
  forma: unknown,
  { seco = false }: { seco?: boolean } = {},
): Promise<ResultadoDaCarga3d> {
  if (bytesDoJson(forma) > LIMITES.forma3dBytes) return { codigo, resultado: 'recusada', motivo: 'A forma 3D passa de 3 MB.' }
  const falha = validarForma3d(forma)
  if (falha) return { codigo, resultado: 'recusada', motivo: `${falha.campo}: ${falha.erro}` }
  const v = await porta.versaoDaCarga(codigo)
  if (!v.existe) return { codigo, resultado: 'recusada', motivo: 'O modelo não existe (ou não tem a versão da carga inicial).' }
  if (v.origem !== 'carga_inicial') return { codigo, resultado: 'recusada', nome: v.nome, motivo: 'A versão 0 não é da carga inicial.' }
  if (!v.medidas_mm) return { codigo, resultado: 'recusada', nome: v.nome, motivo: 'O modelo não tem as medidas para conferir.' }
  const medidas = conferirMedidas(forma as Forma3d, v.medidas_mm)
  if (medidas) return { codigo, resultado: 'recusada', nome: v.nome, motivo: medidas }
  const texto = canonico(forma)
  const caminho = caminhoDaForma(codigo, 0, await sha256Hex(texto))
  if (v.forma3d_caminho === caminho) return { codigo, resultado: 'ja_tinha', caminho, nome: v.nome }
  if (v.forma3d_caminho) return { codigo, resultado: 'recusada', nome: v.nome, motivo: 'A versão 0 já tem outra forma 3D (ela não muda).' }
  if (seco) return { codigo, resultado: 'conferida', caminho, nome: v.nome }
  const subiuAgora = await porta.subir('forma', caminho, await gzip(texto), 'application/gzip')
  try {
    const r = await porta.porForma(codigo, caminho)
    return { codigo, resultado: r.resultado === 'repetida' ? 'ja_tinha' : 'gravada', caminho, nome: v.nome }
  } catch (e) {
    if (subiuAgora) await porta.apagar('forma', caminho).catch(() => {})
    return { codigo, resultado: 'recusada', nome: v.nome, motivo: e instanceof Error ? e.message : 'Não deu para gravar.' }
  }
}
