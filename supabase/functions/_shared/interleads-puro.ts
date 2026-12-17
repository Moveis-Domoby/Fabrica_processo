// ============================================================================
// PLATAFORMA DOMOBY · Disparo pela Interleads — as regras PURAS (SESSAO-77)
//
// Sem Deno, sem rede, sem banco: as funções do servidor, a tela (a prévia) e o
// `npm test` usam este MESMO arquivo. A Interleads roda sobre o Chatwoot.
// ============================================================================
import { ROTULO_DATA_ENVIO, diasValidos, valorDaDataDoEnvio } from './data-envio-puro.ts'

/** SESSAO-78: as do pedido vêm do ÚLTIMO pedido do cliente, lido na hora do envio. */
export type FontePedido =
  | 'pedido_numero'
  | 'pedido_situacao'
  | 'pedido_data'
  | 'pedido_previsao'
  | 'pedido_valor'
  | 'pedido_produtos'
/** SESSAO-80: o nome NO SISTEMA (o da lista, que veio das vendas) e o nome NA INTERLEADS (o do contato lá). */
export type FonteNome = 'primeiro_nome' | 'nome_completo' | 'primeiro_nome_interleads' | 'nome_completo_interleads'
/** SESSAO-84: 'data_envio' = a data D+`dias` contada do dia em que a mensagem sai. */
export type FonteVariavel = FonteNome | 'texto' | FontePedido | 'data_envio'
export interface Variavel {
  fonte: FonteVariavel
  valor?: string
  /** SESSAO-84: só na 'data_envio' — 0 (D, hoje) a 30 (D+30). */
  dias?: number
}

/** As opções da variável, na ordem da tela. */
export const FONTES: { valor: FonteVariavel; rotulo: string }[] = [
  { valor: 'primeiro_nome', rotulo: 'Primeiro nome no sistema' },
  { valor: 'nome_completo', rotulo: 'Nome completo no sistema' },
  { valor: 'primeiro_nome_interleads', rotulo: 'Primeiro nome na Interleads' },
  { valor: 'nome_completo_interleads', rotulo: 'Nome completo na Interleads' },
  { valor: 'pedido_numero', rotulo: 'Número do último pedido' },
  { valor: 'pedido_situacao', rotulo: 'Situação do último pedido' },
  { valor: 'pedido_data', rotulo: 'Data do último pedido' },
  { valor: 'pedido_previsao', rotulo: 'Previsão de entrega do último pedido' },
  { valor: 'pedido_valor', rotulo: 'Valor do último pedido' },
  { valor: 'pedido_produtos', rotulo: 'Produtos do último pedido' },
  { valor: 'data_envio', rotulo: ROTULO_DATA_ENVIO },
  { valor: 'texto', rotulo: 'Texto fixo' },
]
const FONTES_DO_PEDIDO = new Set<string>([
  'pedido_numero',
  'pedido_situacao',
  'pedido_data',
  'pedido_previsao',
  'pedido_valor',
  'pedido_produtos',
])
export const ehDoPedido = (fonte: unknown): fonte is FontePedido => typeof fonte === 'string' && FONTES_DO_PEDIDO.has(fonte)

/**
 * SESSAO-78: o último pedido do cliente (o mais recente pela data da compra, em
 * QUALQUER situação; desempate pelo número), como a porta do banco
 * `plt_fn_disparo_pedidos` devolve. `null` = nenhum pedido para o telefone.
 */
export interface PedidoDoMembro {
  numero: number | null
  situacao: string | null
  /** 'AAAA-MM-DD' (o dia da compra, de São Paulo). */
  data_pedido: string | null
  data_prevista: string | null
  total_pedido: number | string | null
  itens: string[] | null
}

/** `listas_disparo.modelo` (null = lista sem modelo: sai pelo caminho antigo). */
export interface ModeloDaLista {
  nome: string
  idioma: string
  categoria: string
  /** O corpo como veio da Meta, com `{{…}}`. */
  texto: string
  variaveis: Record<string, Variavel>
}

export type QuemAtende = 'vendedor' | 'pessoa' | 'time' | 'ninguem'

/** `listas_disparo.atendimento` (null = ninguém e sem etiquetas). Os nomes são
 *  os do momento da escolha: o cartão da lista os mostra sem ir à Interleads. */
export interface AtendimentoDaLista {
  etiquetas_envio: string[]
  resposta: {
    quem: QuemAtende
    pessoa_id?: number
    pessoa_nome?: string
    time_id?: number
    time_nome?: string
    reserva_time_id?: number
    reserva_time_nome?: string
    etiquetas: string[]
  }
}

/** Um modelo como vem em `message_templates` da caixa. */
export interface ModeloDaMeta {
  name?: string
  status?: string
  category?: string
  language?: string
  components?: {
    type?: string
    format?: string
    text?: string
    buttons?: { type?: string; text?: string; url?: string }[]
  }[]
}

export interface ModeloDoCatalogo {
  nome: string
  nome_legivel: string
  idioma: string
  categoria: string
  texto: string
  variaveis: string[]
  /** SESSAO-80: os botões de resposta rápida do modelo, na ordem (o título de cada um). */
  botoes: string[]
  suportado: boolean
  motivo?: string
}

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const idValido = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0

// ----------------------------------------------------------------------------
// Telefone — no banco: só dígitos, sem o 55; na Interleads: +55DDNNNNNNNNN
// ----------------------------------------------------------------------------
export function normalizarTelefone(valor: string | null | undefined): string {
  const digitos = (valor ?? '').replace(/\D/g, '')
  return digitos.startsWith('55') && digitos.length > 11 ? digitos.slice(2) : digitos
}

export const telefoneValido = (valor: string | null | undefined) => /^[1-9]\d{9,10}$/.test(normalizarTelefone(valor))

export const telefoneE164 = (valor: string) => `+55${normalizarTelefone(valor)}`

/**
 * O número e a outra forma dele (com e sem o 9º dígito), a dele primeiro. O 9
 * só entra em número de celular (6 a 9 depois do DDD): num fixo ele daria o
 * celular de OUTRA pessoa.
 */
export function formasDoTelefone(valor: string | null | undefined): string[] {
  const d = normalizarTelefone(valor)
  if (d.length === 11 && d[2] === '9') return [d, d.slice(0, 2) + d.slice(3)]
  if (d.length === 10 && /[6-9]/.test(d[2])) return [d, `${d.slice(0, 2)}9${d.slice(2)}`]
  return d ? [d] : []
}

// ----------------------------------------------------------------------------
// Nome
// ----------------------------------------------------------------------------
/**
 * A Meta recusa, no texto de uma variável, quebra de linha, tabulação e mais de
 * 4 espaços seguidos: tudo vira um espaço só (vale para TODAS as fontes).
 */
export const umaLinha = (v: string | null | undefined) => (v ?? '').replace(/\s+/g, ' ').trim()

export function primeiroNome(nome: string | null | undefined): string {
  const p = umaLinha(nome).split(' ')[0]
  return p ? p[0].toLocaleUpperCase('pt-BR') + p.slice(1).toLocaleLowerCase('pt-BR') : ''
}

const semAcento = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * SESSAO-78 · a regra do "nome de pessoa" (o LUGAR ÚNICO: a tela, o aviso e o
 * envio usam esta). null = parece nome de gente; texto = por que não parece.
 *   vazio · sem letra nenhuma ("123", "(84) 99999-0000") · com "@" · com 4 ou
 *   mais números seguidos (telefone no nome) · uma ou duas letras ("J", "AB") ·
 *   palavra de cadastro: "cliente", "consumidor (final)", "teste", "null",
 *   "sem nome", "não informado", "desconhecido"… — sozinha ou começando o nome
 *   ("Cliente 123", "Teste Agente").
 */
const PALAVRAS_DE_CADASTRO = [
  'cliente',
  'consumidor',
  'consumidor final',
  'teste',
  'test',
  'null',
  'undefined',
  'none',
  'nan',
  'sem nome',
  'nao informado',
  'nao possui',
  'nao tem',
  'desconhecido',
  'anonimo',
  'n a',
  'na',
  'xxx',
]
const PRIMEIRAS_DE_CADASTRO = ['cliente', 'consumidor', 'teste', 'test', 'null', 'undefined', 'desconhecido', 'anonimo']

export function motivoDoNome(nome: string | null | undefined): string | null {
  const limpo = umaLinha(nome)
  if (!limpo) return 'Sem nome'
  const letras = limpo.match(/\p{L}/gu)?.length ?? 0
  if (letras === 0) return 'O nome não tem letras'
  if (limpo.includes('@')) return 'O nome parece um e-mail'
  if (/\d{4,}/.test(limpo.replace(/[\s().-]/g, ''))) return 'O nome tem um número de telefone'
  if (letras <= 2) return 'O nome tem só uma ou duas letras'
  const palavras = semAcento(limpo).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  if (PALAVRAS_DE_CADASTRO.includes(palavras) || PRIMEIRAS_DE_CADASTRO.includes(palavras.split(' ')[0]))
    return 'O nome não parece de pessoa'
  return null
}
export const pareceNomeDePessoa = (nome: string | null | undefined) => motivoDoNome(nome) === null

/** O `vendedor` do contato ("gessica") → o atendente ("Géssica Lima"), pelo
 *  primeiro nome. Dois com o mesmo primeiro nome: ninguém (não adivinha). */
export function casarVendedor<T extends { nome: string }>(vendedor: unknown, atendentes: T[]): T | null {
  if (typeof vendedor !== 'string') return null
  const alvo = semAcento(primeiroNome(vendedor))
  if (!alvo) return null
  const achados = atendentes.filter((a) => semAcento(primeiroNome(a.nome)) === alvo)
  return achados.length === 1 ? achados[0] : null
}

// ----------------------------------------------------------------------------
// Modelo
// ----------------------------------------------------------------------------
const VARIAVEL = /\{\{\s*([^{}]+?)\s*\}\}/g

/** As variáveis do corpo, na ordem, sem repetir: `{{nome}}` e `{{1}}`. */
export function variaveisDoTexto(texto: string): string[] {
  return [...new Set([...texto.matchAll(VARIAVEL)].map((m) => m[1]))]
}

/** O nome do modelo em língua de gente: "domoby_ainda_procurando" → "Ainda procurando". */
export function nomeLegivel(nome: string): string {
  const limpo = nome.replace(/^domoby_/, '').replace(/_+/g, ' ').trim() || nome
  return limpo[0].toLocaleUpperCase('pt-BR') + limpo.slice(1)
}

export const corpoDoModelo = (m: ModeloDaMeta) =>
  m.components?.find((c) => c.type?.toUpperCase() === 'BODY')?.text ?? ''

/** null = dá para usar; texto = por que ainda não dá. */
export function motivoNaoSuportado(m: ModeloDaMeta): string | null {
  if (m.status?.toUpperCase() !== 'APPROVED') return 'Ainda não foi aprovado pela Meta'
  for (const c of m.components ?? []) {
    const tipo = c.type?.toUpperCase()
    if (tipo === 'CAROUSEL') return 'Modelo com carrossel ainda não dá para enviar por aqui'
    if (tipo === 'HEADER') {
      const formato = c.format?.toUpperCase() ?? 'TEXT'
      if (formato === 'LOCATION') return 'Modelo com localização no topo ainda não dá para enviar por aqui'
      if (formato !== 'TEXT') return 'Modelo com imagem, vídeo ou arquivo no topo ainda não dá para enviar por aqui'
      if (variaveisDoTexto(c.text ?? '').length) return 'Modelo com variável no título ainda não dá para enviar por aqui'
    }
    if (tipo === 'BUTTONS') {
      // o "copiar código" também pede um valor a cada envio
      const comVariavel = c.buttons?.some((b) => /\{\{/.test(b.url ?? '') || b.type?.toUpperCase() === 'COPY_CODE')
      if (comVariavel) return 'Modelo com botão que muda por cliente ainda não dá para enviar por aqui'
      // formulário, catálogo, Pix…: botões que pedem dados próprios no envio
      const fixo = ['QUICK_REPLY', 'URL', 'PHONE_NUMBER']
      if (c.buttons?.some((b) => !fixo.includes(b.type?.toUpperCase() ?? '')))
        return 'Modelo com este tipo de botão ainda não dá para enviar por aqui'
    }
  }
  return corpoDoModelo(m).trim() ? null : 'Modelo sem texto ainda não dá para enviar por aqui'
}

/** SESSAO-80: os títulos dos botões de resposta rápida, na ordem do modelo. */
export const botoesDeResposta = (m: ModeloDaMeta): string[] =>
  (m.components ?? [])
    .filter((c) => c.type?.toUpperCase() === 'BUTTONS')
    .flatMap((c) => c.buttons ?? [])
    .filter((b) => b.type?.toUpperCase() === 'QUICK_REPLY' && typeof b.text === 'string' && b.text.trim() !== '')
    .map((b) => b.text!.trim())

/** Os aprovados, prontos para a tela: os que dá para usar primeiro. */
export function catalogoDeModelos(modelos: ModeloDaMeta[]): ModeloDoCatalogo[] {
  return modelos
    .filter((m) => m.name && m.status?.toUpperCase() === 'APPROVED')
    .map((m) => {
      const texto = corpoDoModelo(m)
      const motivo = motivoNaoSuportado(m)
      return {
        nome: m.name!,
        nome_legivel: nomeLegivel(m.name!),
        idioma: m.language ?? '',
        categoria: m.category ?? '',
        texto,
        variaveis: variaveisDoTexto(texto),
        botoes: botoesDeResposta(m),
        suportado: motivo === null,
        ...(motivo ? { motivo } : {}),
      }
    })
    .sort((a, b) => Number(b.suportado) - Number(a.suportado) || a.nome_legivel.localeCompare(b.nome_legivel, 'pt-BR'))
}

// ----------------------------------------------------------------------------
// SESSAO-78 · os dados do pedido — o formato que sai na mensagem
// ----------------------------------------------------------------------------
/** '2026-07-22' → '22/07/2026' (só o texto: nenhum fuso entra na conta). */
export function formatarData(v: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

/** 600 → 'R$ 600,00' · 1234.5 → 'R$ 1.234,50' (espaço comum, sem o invisível). */
export function formatarValor(v: number | string | null | undefined): string {
  const n = typeof v === 'string' ? Number(v) : v
  if (n === null || n === undefined || !Number.isFinite(n)) return ''
  const [inteiro, centavos] = Math.abs(n).toFixed(2).split('.')
  return `${n < 0 ? '-' : ''}R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`
}

/** Até 2 nomes, separados por ", ", e "e mais N" (o mesmo produto não repete). */
export function formatarProdutos(itens: string[] | null | undefined): string {
  const nomes = [...new Set((itens ?? []).map(umaLinha).filter(Boolean))]
  if (nomes.length <= 2) return nomes.join(', ')
  return `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`
}

/** O que falta, em língua de gente, quando o pedido não tem o dado. */
const FALTA_NO_PEDIDO: Record<FontePedido, string> = {
  pedido_numero: 'Sem número no último pedido',
  pedido_situacao: 'Sem situação no último pedido',
  pedido_data: 'Sem data no último pedido',
  pedido_previsao: 'Sem previsão de entrega no último pedido',
  pedido_valor: 'Sem valor no último pedido',
  pedido_produtos: 'Sem produtos no último pedido',
}
export const SEM_PEDIDO = 'Nenhum pedido encontrado para este telefone'

export function valorDoPedido(fonte: FontePedido, pedido: PedidoDoMembro | null | undefined): string {
  if (!pedido) return ''
  switch (fonte) {
    case 'pedido_numero':
      return pedido.numero === null || pedido.numero === undefined ? '' : umaLinha(String(pedido.numero))
    case 'pedido_situacao':
      return umaLinha(pedido.situacao)
    case 'pedido_data':
      return formatarData(pedido.data_pedido)
    case 'pedido_previsao':
      return formatarData(pedido.data_prevista)
    case 'pedido_valor':
      return formatarValor(pedido.total_pedido)
    case 'pedido_produtos':
      return formatarProdutos(pedido.itens)
  }
}

const escolhaDe = (modelo: Pick<ModeloDaLista, 'variaveis'>, v: string) =>
  Object.hasOwn(modelo.variaveis, v) ? modelo.variaveis[v] : undefined

/** As fontes que o texto do modelo usa de fato. */
const fontesUsadas = (modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>) =>
  variaveisDoTexto(modelo.texto).map((v) => escolhaDe(modelo, v)?.fonte)

/** Usa o nome NO SISTEMA (o da lista). */
export const usaNome = (modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>) =>
  fontesUsadas(modelo).some((f) => f === 'primeiro_nome' || f === 'nome_completo')
/** SESSAO-80: usa o nome NA INTERLEADS (lido do contato na hora do envio). */
export const usaNomeInterleads = (modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>) =>
  fontesUsadas(modelo).some((f) => f === 'primeiro_nome_interleads' || f === 'nome_completo_interleads')
export const ehFonteDeNome = (fonte: unknown): fonte is FonteNome =>
  fonte === 'primeiro_nome' || fonte === 'nome_completo' || fonte === 'primeiro_nome_interleads' || fonte === 'nome_completo_interleads'

/**
 * SESSAO-80 · o nome na Interleads que vale: o do contato, se parece nome de
 * pessoa (a regra da 78); senão o do sistema, com o porquê (para o histórico).
 * `interleads` null = o contato não existe lá.
 */
export function resolverNomeInterleads(
  interleads: string | null | undefined,
  sistema: string | null | undefined,
): { nome: string; reserva: string | null } {
  if (interleads !== null && interleads !== undefined && pareceNomeDePessoa(interleads)) return { nome: umaLinha(interleads), reserva: null }
  const porque =
    interleads === null || interleads === undefined
      ? 'O contato ainda não existe na Interleads'
      : `O nome na Interleads ("${umaLinha(interleads).slice(0, 40)}") não parece de pessoa`
  return { nome: umaLinha(sistema), reserva: `${porque}: usado o nome do sistema.` }
}
export const usaPedido = (modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>) => fontesUsadas(modelo).some(ehDoPedido)

/** SESSAO-84: os dias (D+n) das variáveis de data que o texto usa ([] = nenhuma). */
export const diasDoModelo = (modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>): number[] =>
  variaveisDoTexto(modelo.texto)
    .map((v) => escolhaDe(modelo, v))
    .filter((e): e is Variavel => e?.fonte === 'data_envio' && diasValidos(e.dias))
    .map((e) => e.dias!)

/** SESSAO-84: a variável de data está sem o dia (a tela recusa salvar assim). */
export const semDia = (v: Variavel | undefined) => v?.fonte === 'data_envio' && !diasValidos(v.dias)

/** O valor de cada variável para este cliente ('' = falta o dado). */
export function valoresDasVariaveis(
  modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>,
  nomeCliente: string | null | undefined,
  pedido?: PedidoDoMembro | null,
  /** SESSAO-80: o nome na Interleads JÁ resolvido (resolverNomeInterleads); sem ele, vale o do sistema. */
  nomeInterleads?: string | null,
  /** SESSAO-84: a hora do envio (a data D+n conta daqui); null = ainda sem dia de envio ("D+1 do dia do envio"). */
  agora: number | null = Date.now(),
): Record<string, string> {
  const valores: Record<string, string> = {}
  const naInterleads = nomeInterleads ?? nomeCliente
  for (const v of variaveisDoTexto(modelo.texto)) {
    const escolha = escolhaDe(modelo, v)
    valores[v] =
      escolha?.fonte === 'primeiro_nome'
        ? primeiroNome(nomeCliente)
        : escolha?.fonte === 'nome_completo'
          ? umaLinha(nomeCliente)
          : escolha?.fonte === 'primeiro_nome_interleads'
            ? primeiroNome(naInterleads)
            : escolha?.fonte === 'nome_completo_interleads'
              ? umaLinha(naInterleads)
              : ehDoPedido(escolha?.fonte)
            ? valorDoPedido(escolha.fonte, pedido)
            : escolha?.fonte === 'data_envio'
              ? valorDaDataDoEnvio(escolha.dias, agora)
              : umaLinha(escolha?.valor)
  }
  return valores
}

/** O que falta do pedido para as variáveis do modelo ([] = nada, ou o modelo não usa o pedido). */
export function faltasDoPedido(
  modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>,
  pedido: PedidoDoMembro | null | undefined,
): string[] {
  if (!usaPedido(modelo)) return []
  if (!pedido) return [SEM_PEDIDO]
  return [...new Set(fontesUsadas(modelo).filter(ehDoPedido))]
    .filter((f) => !valorDoPedido(f, pedido))
    .map((f) => FALTA_NO_PEDIDO[f])
}

/**
 * SESSAO-78 · por que a mensagem NÃO sai para este cliente ([] = sai). A tela
 * (o aviso, o "Iniciar disparo") e o servidor (o envio) usam esta mesma conta.
 *   · o modelo usa o nome e ele está vazio ou não parece de pessoa;
 *   · o modelo usa o pedido e não há pedido, ou o pedido não tem o dado.
 */
export function faltasParaEnviar(
  modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>,
  nomeCliente: string | null | undefined,
  pedido: PedidoDoMembro | null | undefined,
  /** SESSAO-80: o nome na Interleads já resolvido (sem ele, o do sistema). */
  nomeInterleads?: string | null,
): string[] {
  const faltas: string[] = []
  const conferirNome = (nome: string | null | undefined) => {
    const motivo = motivoDoNome(nome)
    if (motivo) faltas.push(motivo === 'Sem nome' ? 'Cliente sem nome na lista' : motivo)
  }
  if (usaNome(modelo)) conferirNome(nomeCliente)
  // nem o da Interleads nem o do sistema servem: não sai (a regra de hoje)
  if (usaNomeInterleads(modelo) && !(usaNome(modelo) && faltas.length)) conferirNome(nomeInterleads ?? nomeCliente)
  faltas.push(...faltasDoPedido(modelo, pedido))
  const valores = valoresDasVariaveis(modelo, nomeCliente, pedido, nomeInterleads)
  if (!faltas.length && variaveisDoTexto(modelo.texto).some((v) => !valores[v])) faltas.push('Falta um dado do modelo')
  return faltas
}

/** O texto com os valores no lugar; variável sem valor continua `{{…}}`. */
export function textoFinal(texto: string, valores: Record<string, string>): string {
  return texto.replace(VARIAVEL, (inteiro, v: string) => valores[v] || inteiro)
}

/**
 * ⚠️ O LUGAR ÚNICO do formato das variáveis no envio. `{ body: { … } }` é o
 * que o Flow Builder desta conta grava. Se o teste do dono mostrar que a API
 * quer outro (versões antigas do Chatwoot: `{ "1": "…" }`, sem o `body`),
 * troque SÓ o retorno desta função.
 */
export function montarProcessedParams(valores: Record<string, string>): Record<string, unknown> {
  return { body: valores }
}

/** Lê `listas_disparo.modelo` desconfiando (a tela grava direto na tabela). */
export function lerModelo(bruto: unknown): ModeloDaLista | null {
  if (!objeto(bruto)) return null
  const { nome, idioma, categoria, texto, variaveis } = bruto
  if (typeof nome !== 'string' || !nome || typeof idioma !== 'string' || !idioma) return null
  if (typeof categoria !== 'string' || typeof texto !== 'string' || !texto.trim() || !objeto(variaveis)) return null
  for (const v of variaveisDoTexto(texto)) {
    const e = Object.hasOwn(variaveis, v) ? variaveis[v] : null
    if (!objeto(e)) return null
    if (e.fonte === 'texto') {
      if (typeof e.valor !== 'string' || !e.valor.trim()) return null
    } else if (e.fonte === 'data_envio') {
      // SESSAO-84: o dia é um inteiro de 0 a 30; fora disso, o modelo é inválido
      if (!diasValidos(e.dias)) return null
    } else if (!ehFonteDeNome(e.fonte) && !ehDoPedido(e.fonte)) return null
  }
  return { nome, idioma, categoria, texto, variaveis: variaveis as Record<string, Variavel> }
}

const textos = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.trim() !== ''))] : []

/** Lê `listas_disparo.atendimento`; o que não se entende vira "ninguém". */
export function lerAtendimento(bruto: unknown): AtendimentoDaLista {
  const a = objeto(bruto) ? bruto : {}
  const r = objeto(a.resposta) ? a.resposta : {}
  const nome = (v: unknown) => (typeof v === 'string' && v ? v : undefined)
  const id = (v: unknown) => (idValido(v) ? v : undefined)
  const quem = (['vendedor', 'pessoa', 'time'] as const).find((q) => q === r.quem) ?? 'ninguem'
  return {
    etiquetas_envio: textos(a.etiquetas_envio),
    resposta: {
      quem,
      pessoa_id: id(r.pessoa_id),
      pessoa_nome: nome(r.pessoa_nome),
      time_id: id(r.time_id),
      time_nome: nome(r.time_nome),
      reserva_time_id: id(r.reserva_time_id),
      reserva_time_nome: nome(r.reserva_time_nome),
      etiquetas: textos(r.etiquetas),
    },
  }
}

/** Soma etiquetas sem repetir (o POST da Interleads troca a lista inteira). */
export const somarEtiquetas = (atuais: string[], novas: string[]) => [...new Set([...atuais, ...novas])]

// ----------------------------------------------------------------------------
// Webhook — o que fazer com cada evento
// ----------------------------------------------------------------------------
export type DecisaoWebhook =
  | { tipo: 'ignorar'; porque: string }
  | { tipo: 'resposta'; conversaId: number | null; contatoId: number | null; telefone: string; quando: Date | null }
  | { tipo: 'falha'; mensagemId: number; motivo: string | null }

function quandoFoi(v: unknown): Date | null {
  // o Chatwoot manda texto ISO ou segundos desde 1970, conforme o evento
  const d = typeof v === 'number' ? new Date(v * 1000) : typeof v === 'string' ? new Date(v) : null
  return d && !Number.isNaN(d.getTime()) ? d : null
}

export function decidirEvento(evento: unknown, contaId: number, caixaId: number): DecisaoWebhook {
  const ignorar = (porque: string): DecisaoWebhook => ({ tipo: 'ignorar', porque })
  if (!objeto(evento)) return ignorar('formato')
  if (evento.event !== 'message_created' && evento.event !== 'message_updated') return ignorar('evento')
  const conversa = objeto(evento.conversation) ? evento.conversation : {}
  const conta = objeto(evento.account) ? evento.account.id : undefined
  if (conta !== undefined && conta !== contaId) return ignorar('conta')
  if ((objeto(evento.inbox) ? evento.inbox.id : conversa.inbox_id) !== caixaId) return ignorar('caixa')
  if (evento.private === true) return ignorar('privada')
  const entrada = evento.message_type === 'incoming' || evento.message_type === 0

  if (evento.event === 'message_created') {
    if (!entrada) return ignorar('saida')
    const meta = objeto(conversa.meta) && objeto(conversa.meta.sender) ? conversa.meta.sender : {}
    const remetente = objeto(evento.sender) ? evento.sender : {}
    const fone = [remetente.phone_number, meta.phone_number].find((v) => typeof v === 'string' && v) as string | undefined
    const conversaId = idValido(conversa.id) ? conversa.id : null
    const telefone = normalizarTelefone(fone)
    if (conversaId === null && !telefone) return ignorar('sem_identificacao')
    const contatoId = [remetente.id, meta.id].find(idValido) ?? null
    return { tipo: 'resposta', conversaId, contatoId, telefone, quando: quandoFoi(evento.created_at) }
  }

  // a mudança de situação só interessa quando a mensagem que SAIU falhou
  if (entrada) return ignorar('entrada_mudou')
  if (!idValido(evento.id)) return ignorar('sem_identificacao')
  const extra = objeto(evento.content_attributes) ? evento.content_attributes : {}
  const motivo = typeof extra.external_error === 'string' && extra.external_error ? extra.external_error : null
  // o evento do Chatwoot nem sempre traz `status` na mensagem: ele pode vir na
  // cópia dentro da conversa, ou só o erro externo (que só existe na falha)
  const copia = Array.isArray(conversa.messages)
    ? conversa.messages.find((m) => objeto(m) && m.id === evento.id)
    : undefined
  const situacao = evento.status ?? (objeto(copia) ? copia.status : undefined)
  const falhou = situacao === undefined ? motivo !== null : situacao === 'failed' || situacao === 3
  return falhou ? { tipo: 'falha', mensagemId: evento.id, motivo } : ignorar('situacao')
}
