// ============================================================================
// PLATAFORMA DOMOBY · O cliente da API da Interleads (Chatwoot) — SESSAO-77
//
// A chave (segredo INTERLEADS_API_TOKEN) entra por parâmetro, só vai no
// cabeçalho e nunca sai daqui: nem em erro, nem em registro, nem em resposta.
// O `buscar` (fetch) é injetável: o `npm test` prova tudo sem rede.
// ============================================================================
import type { ModeloDaMeta } from './interleads-puro.ts'

const URL_PADRAO = 'https://appchat01.interleads.chat'
const CONTA_PADRAO = 48
/** "Domoby Oficial" — a única caixa que serve para disparo (WhatsApp oficial). */
const CAIXA_PADRAO = 187
const TEMPO_LIMITE_MS = 15_000
const MEMORIA_MS = 5 * 60_000

export interface ConfigInterleads {
  chave: string
  url: string
  contaId: number
  caixaId: number
  buscar?: typeof fetch
  tempoLimiteMs?: number
  agoraMs?: () => number
}

/** `ler` = Deno.env.get (aqui não entra nada de Deno). */
export function configDoAmbiente(ler: (nome: string) => string | undefined): ConfigInterleads {
  return {
    chave: (ler('INTERLEADS_API_TOKEN') ?? '').trim(),
    url: (ler('INTERLEADS_URL') || URL_PADRAO).replace(/\/+$/, ''),
    contaId: Number(ler('INTERLEADS_CONTA_ID')) || CONTA_PADRAO,
    caixaId: Number(ler('INTERLEADS_CAIXA_ID')) || CAIXA_PADRAO,
  }
}

export type CategoriaErro =
  | 'sem_chave'
  | 'chave_recusada'
  | 'nao_encontrado'
  | 'limite'
  | 'recusado'
  | 'fora_do_ar'
  /** O modelo escolhido sumiu, mudou ou perdeu a aprovação (não vem da rede). */
  | 'modelo'
  /** SESSAO-78: falta um dado DESTE cliente (nome, pedido): não sai, e o cliente é encerrado. */
  | 'dado'
  /** SESSAO-78: não deu para ler os pedidos no nosso banco agora (tenta de novo). */
  | 'banco'

export class ErroInterleads extends Error {
  categoria: CategoriaErro
  /** O texto da Interleads ou da Meta (ou o nosso, em língua de gente). */
  detalhe: string
  /** O pedido era de gravação (POST, PATCH, DELETE)? */
  escrita: boolean
  /** No envio incerto (caiu no meio): o contato, para a próxima tentativa conferir. */
  contatoId: number | null = null

  constructor(categoria: CategoriaErro, detalhe = '', escrita = false) {
    super(`interleads: ${categoria}${detalhe ? ` (${detalhe})` : ''}`)
    this.name = 'ErroInterleads'
    this.categoria = categoria
    this.detalhe = detalhe
    this.escrita = escrita
  }
}

/** O erro em língua de gente, para a tela e para a linha do tempo. */
export function mensagemDoErro(e: unknown): string {
  if (!(e instanceof ErroInterleads)) return 'Algo inesperado aconteceu ao falar com a Interleads.'
  switch (e.categoria) {
    case 'sem_chave':
      return 'A Interleads ainda não está ligada: falta cadastrar a chave.'
    case 'chave_recusada':
      return 'A Interleads recusou a chave. Confira a chave cadastrada.'
    case 'nao_encontrado':
      return 'A Interleads não encontrou o que foi pedido (a caixa, o contato ou a conversa).'
    case 'limite':
      return 'A Interleads pediu para esperar: muitos pedidos seguidos. Tente de novo em instantes.'
    case 'fora_do_ar':
      return 'A Interleads não respondeu agora. Tente de novo em instantes.'
    case 'modelo':
    case 'dado':
      return e.detalhe
    case 'banco':
      return 'Não deu para ler os pedidos do cliente agora. Tenta de novo no próximo minuto.'
    case 'recusado':
      return e.detalhe ? `A Interleads recusou: ${e.detalhe}` : 'A Interleads recusou o pedido.'
  }
}

export interface ContatoInterleads {
  id: number
  /** SESSAO-80: o nome do contato na Interleads (a variável "nome na Interleads"). */
  name?: string | null
  phone_number?: string | null
  last_activity_at?: number | string | null
  custom_attributes?: Record<string, unknown> | null
  contact_inboxes?: { source_id?: string; inbox?: { id?: number } }[]
}
export interface MensagemInterleads {
  id: number
  content?: string | null
  message_type?: number | string
  created_at?: number | string
  additional_attributes?: { template_params?: { name?: string } } | null
}
export interface ConversaInterleads {
  id: number
  inbox_id?: number
  status?: string
  messages?: MensagemInterleads[]
}
export interface WebhookInterleads {
  id: number
  url: string
}

/** As respostas vêm ora como lista, ora dentro de `payload`. */
const lista = <T>(r: unknown): T[] => {
  const p = Array.isArray(r) ? r : (r as { payload?: unknown } | null)?.payload
  return Array.isArray(p) ? (p as T[]) : []
}

function textoDoErro(corpo: string, chave: string): string {
  let texto = ''
  try {
    const j = JSON.parse(corpo) as Record<string, unknown>
    const achado = j.message ?? j.error ?? j.errors ?? j.description
    texto = Array.isArray(achado) ? achado.join('; ') : typeof achado === 'string' ? achado : ''
  } catch {
    // página de erro (HTML): não serve para gente
  }
  return texto.replaceAll(chave, '•••').replace(/\s+/g, ' ').trim().slice(0, 300)
}

export function criarInterleads(cfg: ConfigInterleads) {
  const buscar = cfg.buscar ?? fetch
  const agora = cfg.agoraMs ?? Date.now
  const memoria = new Map<string, { ate: number; valor: unknown }>()

  async function pedir(metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE', caminho: string, corpo?: unknown): Promise<unknown> {
    const escrita = metodo !== 'GET'
    if (!cfg.chave) throw new ErroInterleads('sem_chave', '', escrita)
    let status: number
    let texto: string
    try {
      const r = await buscar(`${cfg.url}/api/v1/accounts/${cfg.contaId}${caminho}`, {
        method: metodo,
        headers: { api_access_token: cfg.chave, 'Content-Type': 'application/json' },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        signal: AbortSignal.timeout(cfg.tempoLimiteMs ?? TEMPO_LIMITE_MS),
      })
      status = r.status
      texto = await r.text()
    } catch {
      throw new ErroInterleads('fora_do_ar', '', escrita)
    }
    if (status >= 200 && status < 300) {
      try {
        return texto ? JSON.parse(texto) : null
      } catch {
        // 200 ilegível: a gravação já aconteceu; numa leitura não há o que usar
        if (escrita) return null
        throw new ErroInterleads('fora_do_ar')
      }
    }
    const categoria: CategoriaErro =
      status === 401 || status === 403
        ? 'chave_recusada'
        : status === 404
          ? 'nao_encontrado'
          : status === 429
            ? 'limite'
            : status >= 400 && status < 500 && status !== 408
              ? 'recusado'
              : 'fora_do_ar'
    throw new ErroInterleads(categoria, textoDoErro(texto, cfg.chave), escrita)
  }

  /** Guarda por 5 min na memória da função o que quase não muda. */
  async function lembrar<T>(nome: string, ler: () => Promise<T>, fresco = false): Promise<T> {
    const guardado = memoria.get(nome)
    if (!fresco && guardado && guardado.ate > agora()) return guardado.valor as T
    const valor = await ler()
    memoria.set(nome, { ate: agora() + MEMORIA_MS, valor })
    return valor
  }

  const caixa = `/inboxes/${cfg.caixaId}`
  return {
    contaId: cfg.contaId,
    caixaId: cfg.caixaId,
    temChave: cfg.chave !== '',

    /** A leitura que confere a chave (sem memória). */
    conferirChave: async () => void (await pedir('GET', caixa)),
    modelos: (fresco = false) =>
      lembrar(
        'modelos',
        async () => {
          const r = (await pedir('GET', caixa)) as { message_templates?: unknown } | null
          return Array.isArray(r?.message_templates) ? (r.message_templates as ModeloDaMeta[]) : []
        },
        fresco,
      ),
    atendentes: () =>
      lembrar('atendentes', async () =>
        lista<{ id: number; name?: string; available_name?: string }>(await pedir('GET', '/agents')).map((a) => ({
          id: a.id,
          nome: a.available_name || a.name || `Atendente ${a.id}`,
        })),
      ),
    times: () =>
      lembrar('times', async () =>
        lista<{ id: number; name?: string }>(await pedir('GET', '/teams')).map((t) => ({
          id: t.id,
          nome: t.name || `Time ${t.id}`,
        })),
      ),
    etiquetas: () =>
      lembrar('etiquetas', async () =>
        lista<{ title?: string; color?: string }>(await pedir('GET', '/labels'))
          .filter((e) => e.title)
          .map((e) => ({ titulo: e.title!, cor: e.color ?? '' })),
      ),
    /** Os valores possíveis do atributo `vendedor` (o dono do cliente). */
    vendedores: () =>
      lembrar('vendedores', async () => {
        const defs = lista<{ attribute_key?: string; attribute_values?: unknown }>(
          await pedir('GET', '/custom_attribute_definitions?attribute_model=1'),
        )
        const valores = defs.find((d) => d.attribute_key === 'vendedor')?.attribute_values
        return Array.isArray(valores) ? valores.filter((v): v is string => typeof v === 'string') : []
      }),

    buscarContatos: async (telefone: string) =>
      lista<ContatoInterleads>(await pedir('GET', `/contacts/search?q=${encodeURIComponent(telefone)}`)),
    contato: async (id: number) =>
      ((await pedir('GET', `/contacts/${id}`)) as { payload?: ContatoInterleads } | null)?.payload ?? null,
    criarContato: async (nome: string, telefone: string) => {
      const r = (await pedir('POST', '/contacts', { name: nome, phone_number: telefone, inbox_id: cfg.caixaId })) as {
        payload?: { contact?: ContatoInterleads; contact_inbox?: { source_id?: string } }
      } | null
      return { contato: r?.payload?.contact ?? null, sourceId: r?.payload?.contact_inbox?.source_id ?? null }
    },
    ligarContatoNaCaixa: async (contatoId: number, sourceId: string) => {
      const r = (await pedir('POST', `/contacts/${contatoId}/contact_inboxes`, {
        inbox_id: cfg.caixaId,
        source_id: sourceId,
      })) as { source_id?: string } | null
      return r?.source_id ?? sourceId
    },
    conversasDoContato: async (contatoId: number) =>
      lista<ConversaInterleads>(await pedir('GET', `/contacts/${contatoId}/conversations`)),
    mensagensDaConversa: async (conversaId: number) =>
      lista<MensagemInterleads>(await pedir('GET', `/conversations/${conversaId}/messages`)),
    abrirConversa: async (contatoId: number, sourceId: string, mensagem: Record<string, unknown>) =>
      (await pedir('POST', '/conversations', {
        inbox_id: cfg.caixaId,
        contact_id: contatoId,
        source_id: sourceId,
        status: 'open',
        message: mensagem,
      })) as ConversaInterleads | null,
    mandarNaConversa: async (conversaId: number, mensagem: Record<string, unknown>) =>
      (await pedir('POST', `/conversations/${conversaId}/messages`, {
        ...mensagem,
        message_type: 'outgoing',
      })) as MensagemInterleads | null,

    etiquetasDaConversa: async (conversaId: number) =>
      lista<string>(await pedir('GET', `/conversations/${conversaId}/labels`)),
    trocarEtiquetasDaConversa: async (conversaId: number, etiquetas: string[]) =>
      void (await pedir('POST', `/conversations/${conversaId}/labels`, { labels: etiquetas })),
    atribuir: async (conversaId: number, para: { assignee_id: number } | { team_id: number }) =>
      void (await pedir('POST', `/conversations/${conversaId}/assignments`, para)),

    webhooks: async (): Promise<WebhookInterleads[]> => {
      const r = (await pedir('GET', '/webhooks')) as { payload?: { webhooks?: WebhookInterleads[] } } | null
      // sem a lista de verdade não dá para saber se o nosso já existe
      if (!Array.isArray(r?.payload?.webhooks)) throw new ErroInterleads('fora_do_ar')
      return r.payload.webhooks
    },
    criarWebhook: async (url: string, subscriptions: string[]) => {
      const r = (await pedir('POST', '/webhooks', { webhook: { url, subscriptions } })) as {
        payload?: { webhook?: WebhookInterleads }
      } | null
      return r?.payload?.webhook?.id ?? null
    },
    mudarWebhook: async (id: number, url: string, subscriptions: string[]) =>
      void (await pedir('PATCH', `/webhooks/${id}`, { webhook: { url, subscriptions } })),
    apagarWebhook: async (id: number) => void (await pedir('DELETE', `/webhooks/${id}`)),
  }
}

export type Interleads = ReturnType<typeof criarInterleads>
