// ============================================================================
// PLATAFORMA DOMOBY · Disparo pela Interleads — as regras PURAS (SESSAO-77)
//
// Sem Deno, sem rede, sem banco: as funções do servidor, a tela (a prévia) e o
// `npm test` usam este MESMO arquivo. A Interleads roda sobre o Chatwoot.
// ============================================================================

export type FonteVariavel = 'primeiro_nome' | 'nome_completo' | 'texto'
export interface Variavel {
  fonte: FonteVariavel
  valor?: string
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
/** A Meta recusa quebra de linha, tabulação e espaços seguidos numa variável. */
const umaLinha = (v: string | null | undefined) => (v ?? '').replace(/\s+/g, ' ').trim()

export function primeiroNome(nome: string | null | undefined): string {
  const p = umaLinha(nome).split(' ')[0]
  return p ? p[0].toLocaleUpperCase('pt-BR') + p.slice(1).toLocaleLowerCase('pt-BR') : ''
}

const semAcento = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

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
        suportado: motivo === null,
        ...(motivo ? { motivo } : {}),
      }
    })
    .sort((a, b) => Number(b.suportado) - Number(a.suportado) || a.nome_legivel.localeCompare(b.nome_legivel, 'pt-BR'))
}

/** O valor de cada variável para este cliente. */
export function valoresDasVariaveis(
  modelo: Pick<ModeloDaLista, 'texto' | 'variaveis'>,
  nomeCliente: string | null | undefined,
): Record<string, string> {
  const valores: Record<string, string> = {}
  for (const v of variaveisDoTexto(modelo.texto)) {
    const escolha = Object.hasOwn(modelo.variaveis, v) ? modelo.variaveis[v] : undefined
    valores[v] =
      escolha?.fonte === 'primeiro_nome'
        ? primeiroNome(nomeCliente)
        : escolha?.fonte === 'nome_completo'
          ? umaLinha(nomeCliente)
          : umaLinha(escolha?.valor)
  }
  return valores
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
    } else if (e.fonte !== 'primeiro_nome' && e.fonte !== 'nome_completo') return null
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
