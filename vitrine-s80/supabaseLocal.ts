const TEXTO = `Olá, {{1}}! 👋
Sua entrega Domoby já está programada 🚚

📦 Pedido {{2}}
📅 Amanhã, {{3}}
⏰ Entre {{4}} e {{5}}

Toque em uma das opções abaixo para responder 👇`
const CATALOGO = {
  modelos: [
    { nome: "entrega_amanha_janela", nome_legivel: "Entrega amanha janela", idioma: "pt_BR", categoria: "UTILITY", texto: TEXTO, variaveis: ["1", "2", "3", "4", "5"], botoes: ["Confirmo", "Preciso remarcar", "Outro assunto"], suportado: true },
    { nome: "status_atualizado", nome_legivel: "Status atualizado", idioma: "pt_BR", categoria: "UTILITY", texto: "Olá {{1}}, o seu pedido {{2}} foi atualizado para o status: {{3}}", variaveis: ["1", "2", "3"], botoes: [], suportado: true },
    { nome: "entrega_botoes_longos", nome_legivel: "Entrega botoes longos", idioma: "pt_BR", categoria: "UTILITY", texto: "Olá {{1}}, sua entrega é amanhã.", variaveis: ["1"], botoes: ["Confirmo a entrega de amanhã", "Desejo falar com a logística"], suportado: true },
  ],
  atendentes: [{ id: 1, nome: "Géssica" }],
  times: [{ id: 9, nome: "Logística" }, { id: 3, nome: "Vendas" }],
  etiquetas: [{ titulo: "agente-off", cor: "#888888" }, { titulo: "disparo", cor: "#3b82f6" }, { titulo: "vip", cor: "#f59e0b" }],
  vendedores: [],
}
/** O cliente da Supabase da vitrine (SESSAO-80; cópia da 79, que copiou a 73): fala com o banco local (bancoLocal.mjs). */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'adm'
sessionStorage.setItem('eu', eu)
type Json = Record<string, unknown>
const pedir = async (rota: string, corpo?: BodyInit, tipo = 'application/json') =>
  (await fetch(`/local${rota}`, { method: 'POST', body: corpo, headers: { 'x-eu': eu, 'content-type': tipo } })).json()

class Consulta implements PromiseLike<unknown> {
  filtros: [string, string, unknown][] = []
  ordem: [string, boolean][] = []
  uma = false
  constructor(private tabela: string) {}
  select() { return this }
  eq(c: string, v: unknown) { this.filtros.push([c, 'eq', v]); return this }
  in(c: string, v: unknown[]) { this.filtros.push([c, 'in', v]); return this }
  is(c: string) { this.filtros.push([c, 'is', null]); return this }
  order(c: string, o?: { ascending?: boolean }) { this.ordem.push([c, o?.ascending !== false]); return this }
  limit() { return this }
  range() { return this }
  maybeSingle() { this.uma = true; return this }
  single() { this.uma = true; return this }
  then<A, B>(ok?: ((v: unknown) => A | PromiseLike<A>) | null, nao?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return pedir('/tabela', JSON.stringify({ tabela: this.tabela, filtros: this.filtros, ordem: this.ordem }))
      .then((r: { data: unknown[] }) => (this.uma ? { ...r, data: r.data?.[0] ?? null } : r))
      .then(ok, nao)
  }
}

type Ouvinte = (m: { event: string; payload: Json }) => void
const canais = new Map<string, Set<Ouvinte>>()
new EventSource('/local/avisos').onmessage = (e) => {
  const a = JSON.parse(e.data as string) as { topic: string; event: string; payload: Json }
  canais.get(a.topic)?.forEach((o) => o({ event: a.event, payload: a.payload }))
}

const endereco = (p: string, nome?: string) => `${location.origin}/local/arquivo?c=${encodeURIComponent(p)}${nome ? `&download=${encodeURIComponent(nome)}` : ''}`

export const supabase = {
  rpc: (fn: string, args: Json = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  from: (tabela: string) => new Consulta(tabela),
  storage: {
    from: () => ({
      upload: (caminho: string, arquivo: Blob, o: { contentType: string }) => pedir(`/subir?caminho=${encodeURIComponent(caminho)}`, arquivo, o.contentType),
      createSignedUrls: async (caminhos: string[]) => {
        const r = await pedir('/assinar', JSON.stringify({ caminhos }))
        return { ...r, data: r.data.map((x: { signedUrl: string; path: string }) => ({ ...x, signedUrl: x.signedUrl && endereco(x.path) })) }
      },
      createSignedUrl: async (p: string, _s: number, o?: { download?: string }) => ({ data: { signedUrl: endereco(p, o?.download) }, error: null }),
      getPublicUrl: (p: string) => ({ data: { publicUrl: p } }),
    }),
  },
  channel: (topico: string) => {
    const meus: Ouvinte[] = []
    const canal = {
      topic: topico,
      state: 'joined',
      on: (_t: string, _f: unknown, o: Ouvinte) => { meus.push(o); return canal },
      subscribe: (s?: (st: string) => void) => {
        const lista = canais.get(topico) ?? new Set()
        meus.forEach((o) => lista.add(o))
        canais.set(topico, lista)
        setTimeout(() => s?.('SUBSCRIBED'), 10)
        return canal
      },
      unsubscribe: async () => { meus.forEach((o) => canais.get(topico)?.delete(o)); return 'ok' },
      track: async () => 'ok', untrack: async () => 'ok', presenceState: () => ({}), send: async () => 'ok',
    }
    return canal
  },
  // a vitrine não busca endereço nem calcula rota (nada sai do computador)
  // SESSAO-80: a Interleads de mentira (nada sai do computador)
  functions: {
    invoke: async (nome: string, o?: { body?: { acao?: string } }) => {
      if (nome === "interleads" && o?.body?.acao === "catalogo") return { data: CATALOGO, error: null }
      if (nome === "interleads" && o?.body?.acao === "nome_contato") return { data: { existe: true, nome: "Ana Paula" }, error: null }
      if (nome === "aviso-entrega") return { data: { situacao: "teste", enviados: 1, tentar_depois: 0, falharam: 0 }, error: null }
      return { data: null, error: { message: "vitrine: sem servidor de funções" } }
    },
  },
  getChannels: () => [],
  removeChannel: async (c: { unsubscribe: () => Promise<string> }) => c.unsubscribe(),
  realtime: { setAuth: async () => undefined, onOpen: () => undefined },
  auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) },
}
export const pedirLocal = pedir
