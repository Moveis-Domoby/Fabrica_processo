/**
 * SESSAO-94 · A etiqueta da peça (o desenho "Completa" do Parizot no FACTORY, de
 * 23/12/2026, reescrito no sistema). Este arquivo só monta os TEXTOS de cada
 * etiqueta a partir do que a porta do banco devolve (`plt_fn_etiquetas_pecas`):
 * o topo, o número, o código de colagem, o nome, as medidas, o material (só a
 * cor), a fita (o desenho, a cor e o resumo dos lados), o endereço do QR e o
 * rodapé. O desenho (as posições em mm) está em `desenho.ts`.
 *
 * Sem React e sem banco: as contas ficam testáveis (`montar.test.ts`).
 */

/** Uma peça física da versão do modelo (uma linha da tabela das peças da SESSAO-93). */
export interface PecaDoBanco {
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
}

export type SituacaoDaVersao = 'rascunho' | 'pendente' | 'aprovada' | 'recusada' | 'substituida'

/** A versão do modelo cujas peças vão nas etiquetas (vem UMA vez, mesmo com vários cards do mesmo modelo). */
export interface VersaoDasEtiquetas {
  id: number
  versao: number
  situacao: SituacaoDaVersao
  modelo: { id: number; codigo: string; nome: string }
  pecas: PecaDoBanco[]
}

/** Um móvel que sai com etiqueta: o card (ou o modelo, na tela de Modelos) e a versão usada. */
export interface MovelDasEtiquetas {
  card_id: number | null
  pedido_numero: number | null
  reposicao: boolean
  /** O nome do produto do Tiny no card (nulo na tela de Modelos). */
  movel: string | null
  versao_id: number
}

export type MotivoSemEtiqueta = 'sem_modelo' | 'sem_pecas' | 'nao_e_movel' | 'nao_ve' | 'nao_existe'

/** Um card que não sai: o motivo e o modelo (quando há). */
export interface SemEtiqueta {
  card_id: number
  pedido_numero: number | null
  movel: string | null
  motivo: MotivoSemEtiqueta
  modelo: { id: number; codigo: string; nome: string } | null
}

/** O que a porta devolve, numa leitura só. */
export interface RespostaDasEtiquetas {
  moveis: MovelDasEtiquetas[]
  versoes: VersaoDasEtiquetas[]
  sem_etiqueta: SemEtiqueta[]
}

/** Os lados que levam fita (C1/C2 = os do comprimento; L1/L2 = os da largura). */
export interface LadosDaFita {
  c1: boolean
  c2: boolean
  l1: boolean
  l2: boolean
}

export interface FitaDaEtiqueta {
  lados: LadosDaFita
  /** comprimento ÷ largura (o desenho do retângulo segue a proporção da peça) */
  proporcao: number
  /** a linha grande: só a cor, em minúsculas ("branco tx"); sem fita, "Sem fita de borda" */
  cor: string
  /** a linha de baixo: "2C + 1L · C1 C2 L1" (vazia sem fita) */
  resumo: string
  /** a medida, que vai para o rodapé: "19x045" ou "35x045 C1 C2 · 19x045 L1 L2" (vazia sem fita) */
  medida: string
  tem: boolean
}

/** Os textos de uma etiqueta pronta para desenhar. */
export interface Etiqueta {
  /** topo, à esquerda: "PEDIDO 14217", "REPOSIÇÃO" ou vazio (tela de Modelos) */
  topo: string
  /** topo, à direita: o móvel */
  movel: string
  numero: string
  /** a caixa vazada ao lado do número: "D1", "E2"… (vazio = a peça não é colada) */
  colagem: string
  nome: string
  medidas: string
  /** só a cor, em maiúsculas; a marca entra quando a mesma cor vem de duas marcas na impressão */
  material: string
  /** nulo nos tubos (não levam fita) */
  fita: FitaDaEtiqueta | null
  /** o endereço do 3D com a versão e a peça */
  qr: string
  /**
   * o rodapé: "Pedido 14217 · peça 12 de 31 · fita 19x045" (o "peça 12" sai em
   * negrito; a máquina, a chapa e o código entram nos lugares deles quando vierem)
   */
  rodape: { referencia: string; peca: string; de: string; fita: string }
  // A SESSAO-96 (o corte no card) preenche estes; sem eles, nada aparece.
  maquina?: string
  chapa?: number
  codigo?: string
  codigoDeBarras?: string
}

// ---------------------------------------------------------------- números

/** Uma casa decimal, com vírgula: 15.5 → "15,5"; 716 → "716". */
export function numeroBr(v: number | null | undefined): string {
  const n = Math.round((Number(v) || 0) * 10) / 10
  return String(n).replace('.', ',')
}

// ---------------------------------------------------------------- material: a cor e a marca

/**
 * As marcas de chapa conhecidas, pelo fim do código do material (o código por
 * dentro continua COR_MARCA: "PRETO_FLORA"). A lista é a mesma regra que o
 * FACTORY usa desde 23/12 (o nome do material é só a cor; a marca vai à parte).
 */
const MARCAS: Record<string, string> = {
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

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** "PRETO_FLORA" → { cor: "PRETO", marca: "Flora" }; "BRANCO_TX" → { cor: "BRANCO TX", marca: "" }. */
export function corDoMaterial(codigo: string | null | undefined): { cor: string; marca: string } {
  const palavras = String(codigo ?? '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!palavras.length) return { cor: '', marca: '' }
  const maiusculas = palavras.map((p) => semAcento(p).toUpperCase())
  let fim = ''
  let tamanho = 0
  for (const chave of Object.keys(MARCAS)) {
    const n = chave.split('_').length
    if (maiusculas.length > n && maiusculas.slice(-n).join('_') === chave && chave.length > fim.length) {
      fim = chave
      tamanho = n
    }
  }
  return { cor: palavras.slice(0, palavras.length - tamanho).join(' '), marca: fim ? MARCAS[fim] : '' }
}

const chaveDaCor = (cor: string) => semAcento(cor).toLowerCase().replace(/\s+/g, ' ').trim()

/**
 * As cores que aparecem com mais de uma marca NESTA impressão (chapas e fitas à
 * parte) — só nelas a marca vai junto, para ninguém pegar a chapa errada.
 */
export function coresEmConflito(pecas: Iterable<PecaDoBanco>): { material: Set<string>; fita: Set<string> } {
  const vistas = { material: new Map<string, Set<string>>(), fita: new Map<string, Set<string>>() }
  const ver = (tipo: 'material' | 'fita', texto: string | null) => {
    if (!texto) return
    const { cor, marca } = corDoMaterial(texto)
    const k = chaveDaCor(cor)
    if (!k) return
    const marcas = vistas[tipo].get(k) ?? new Set<string>()
    marcas.add(marca)
    vistas[tipo].set(k, marcas)
  }
  for (const p of pecas) {
    ver('material', p.material)
    for (const f of [p.fita_c1, p.fita_c2, p.fita_l1, p.fita_l2]) ver('fita', partesDaFita(f).cor)
  }
  const emConflito = (m: Map<string, Set<string>>) => new Set([...m].filter(([, s]) => s.size > 1).map(([k]) => k))
  return { material: emConflito(vistas.material), fita: emConflito(vistas.fita) }
}

function corNaEtiqueta(texto: string, tipo: 'material' | 'fita', conflito: Set<string>): string {
  const { cor, marca } = corDoMaterial(texto)
  const nome = cor || texto.replace(/_/g, ' ')
  const caixa = tipo === 'material' ? nome.toUpperCase() : nome.toLowerCase()
  return marca && conflito.has(chaveDaCor(cor)) ? `${caixa} · ${marca}` : caixa
}

// ---------------------------------------------------------------- a fita

/** "19x045branco tx" → { medida: "19x045", cor: "branco tx" }. */
export function partesDaFita(texto: string | null | undefined): { medida: string; cor: string } {
  const t = String(texto ?? '')
  const m = /^\s*(\d+\s*x\s*\d+)\s*(.*)$/i.exec(t)
  return m ? { medida: m[1].replace(/\s+/g, ''), cor: m[2].trim() } : { medida: '', cor: t.trim() }
}

const LADOS: { campo: 'fita_c1' | 'fita_c2' | 'fita_l1' | 'fita_l2'; letra: string; lado: keyof LadosDaFita }[] = [
  { campo: 'fita_c1', letra: 'C1', lado: 'c1' },
  { campo: 'fita_c2', letra: 'C2', lado: 'c2' },
  { campo: 'fita_l1', letra: 'L1', lado: 'l1' },
  { campo: 'fita_l2', letra: 'L2', lado: 'l2' },
]

export function fitaDaPeca(p: PecaDoBanco, conflito: Set<string> = new Set()): FitaDaEtiqueta {
  const proporcao = p.largura_mm ? p.comprimento_mm / p.largura_mm : 2
  const lados: LadosDaFita = { c1: false, c2: false, l1: false, l2: false }
  const com = LADOS.filter((l) => Boolean(p[l.campo]))
  if (!com.length)
    return { lados, proporcao, cor: 'Sem fita de borda', resumo: '', medida: '', tem: false }
  const cores: string[] = []
  const medidas: string[] = []
  const ladosDaMedida = new Map<string, string[]>()
  for (const l of com) {
    lados[l.lado] = true
    const { medida, cor } = partesDaFita(p[l.campo])
    const c = cor ? corNaEtiqueta(cor, 'fita', conflito) : ''
    if (c && !cores.includes(c)) cores.push(c)
    if (medida) {
      if (!ladosDaMedida.has(medida)) {
        ladosDaMedida.set(medida, [])
        medidas.push(medida)
      }
      ladosDaMedida.get(medida)!.push(l.letra)
    }
  }
  const nc = (lados.c1 ? 1 : 0) + (lados.c2 ? 1 : 0)
  const nl = (lados.l1 ? 1 : 0) + (lados.l2 ? 1 : 0)
  const conta = com.length === 4 ? '4 lados' : [nc ? `${nc}C` : '', nl ? `${nl}L` : ''].filter(Boolean).join(' + ')
  return {
    lados,
    proporcao,
    cor: cores.length ? cores.join(' / ') : 'Fita de borda',
    resumo: `${conta} · ${com.map((l) => l.letra).join(' ')}`,
    medida:
      medidas.length === 1 ? medidas[0] : medidas.map((m) => `${m} ${ladosDaMedida.get(m)!.join(' ')}`).join(' · '),
    tem: true,
  }
}

// ---------------------------------------------------------------- a colagem

/**
 * O código de colagem de cada peça colada do móvel: D1, D2… (duplado) e E1, E2…
 * (engrossado), na ordem das peças — o mesmo par tem o mesmo código.
 */
export function codigosDeColagem(pecas: PecaDoBanco[]): Map<PecaDoBanco, string> {
  const porPar = new Map<string, string>()
  const conta = { D: 0, E: 0 }
  const out = new Map<PecaDoBanco, string>()
  for (const p of [...pecas].sort((a, b) => a.numero - b.numero || a.copia - b.copia)) {
    if ((p.colagem_tipo !== 'D' && p.colagem_tipo !== 'E') || p.colagem_par == null) continue
    const k = `${p.colagem_tipo}|${p.colagem_par}`
    if (!porPar.has(k)) porPar.set(k, `${p.colagem_tipo}${++conta[p.colagem_tipo]}`)
    out.set(p, porPar.get(k)!)
  }
  return out
}

// ---------------------------------------------------------------- o endereço do QR

/** O endereço do 3D com a versão e a peça (o mesmo de `enderecoDo3d` da tela de Modelos), com o domínio. */
export function enderecoDoQr(origem: string, codigo: string, versao: number, peca: number): string {
  return `${origem.replace(/\/+$/, '')}/fabrica/produtos/modelos/${encodeURIComponent(codigo)}/3d?versao=${versao}&peca=${peca}`
}

// ---------------------------------------------------------------- a etiqueta

/** O nome do móvel no topo: o do produto do Tiny; comprido demais, o do modelo (provisória da SESSAO-94). */
export const MOVEL_MAXIMO = 40
export function nomeDoMovel(produto: string | null, modelo: string): string {
  const p = (produto ?? '').trim()
  if (!p) return modelo
  return p.length > MOVEL_MAXIMO && modelo.length < p.length ? modelo : p
}

export function medidasDaPeca(p: PecaDoBanco): string {
  if (p.tipo === 'tubo') return `${numeroBr(p.comprimento_mm)} mm${p.perfil ? ` · tubo ${p.perfil}` : ' · tubo'}`
  const partes = [p.comprimento_mm, p.largura_mm, p.espessura_mm].filter((v): v is number => v != null && v > 0)
  return `${partes.map(numeroBr).join(' × ')} mm`
}

/**
 * Todas as etiquetas da impressão, na ordem dos móveis (a ordem dos cards) e,
 * dentro de cada um, na ordem das peças. `origem` = o domínio do sistema (o QR
 * leva o endereço inteiro).
 */
export function montarEtiquetas(resposta: RespostaDasEtiquetas, origem: string): Etiqueta[] {
  const versoes = new Map(resposta.versoes.map((v) => [v.id, v]))
  const usadas = resposta.moveis.map((m) => versoes.get(m.versao_id)).filter((v): v is VersaoDasEtiquetas => !!v)
  const conflito = coresEmConflito(usadas.flatMap((v) => v.pecas))
  const colagens = new Map(usadas.map((v) => [v.id, codigosDeColagem(v.pecas)]))
  const out: Etiqueta[] = []
  for (const m of resposta.moveis) {
    const v = versoes.get(m.versao_id)
    if (!v) continue
    const pecas = [...v.pecas].sort((a, b) => a.numero - b.numero || a.copia - b.copia)
    const total = pecas.length
    const topo = m.pedido_numero != null ? `PEDIDO ${m.pedido_numero}` : m.reposicao ? 'REPOSIÇÃO' : ''
    const referencia = m.pedido_numero != null ? `Pedido ${m.pedido_numero}` : m.reposicao ? 'Reposição' : ''
    const movel = nomeDoMovel(m.movel, v.modelo.nome)
    for (const p of pecas) {
      const fita = p.tipo === 'tubo' ? null : fitaDaPeca(p, conflito.fita)
      out.push({
        topo,
        movel,
        numero: String(p.numero),
        colagem: colagens.get(v.id)?.get(p) ?? '',
        nome: p.nome,
        medidas: medidasDaPeca(p),
        material: corNaEtiqueta(p.material, 'material', conflito.material),
        fita,
        qr: enderecoDoQr(origem, v.modelo.codigo, v.versao, p.numero),
        rodape: {
          referencia,
          peca: `peça ${p.numero}`,
          de: `de ${total}`,
          fita: fita?.medida ? `fita ${fita.medida}` : '',
        },
      })
    }
  }
  return out
}

/** O que a tela precisa saber antes de imprimir: quantas etiquetas e quais modelos ainda não foram aprovados. */
export function resumoDaImpressao(resposta: RespostaDasEtiquetas): {
  etiquetas: number
  moveis: number
  naoAprovados: { codigo: string; nome: string; versao: number }[]
} {
  const versoes = new Map(resposta.versoes.map((v) => [v.id, v]))
  let etiquetas = 0
  const nao = new Map<string, { codigo: string; nome: string; versao: number }>()
  for (const m of resposta.moveis) {
    const v = versoes.get(m.versao_id)
    if (!v) continue
    etiquetas += v.pecas.length
    if (v.situacao !== 'aprovada')
      nao.set(v.modelo.codigo, { codigo: v.modelo.codigo, nome: v.modelo.nome, versao: v.versao })
  }
  return { etiquetas, moveis: resposta.moveis.length, naoAprovados: [...nao.values()] }
}

export const ROTULO_SEM_ETIQUETA: Record<MotivoSemEtiqueta, string> = {
  sem_modelo: 'O produto deste card ainda não tem modelo ligado.',
  sem_pecas: 'O modelo deste móvel ainda não tem a lista de peças.',
  nao_e_movel: 'Este card não é de um móvel (só o card do móvel tem etiquetas).',
  nao_ve: 'Você não vê este card.',
  nao_existe: 'Este card não existe mais.',
}
