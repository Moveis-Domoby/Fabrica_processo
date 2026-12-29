/** O cliente da Supabase da vitrine da SESSAO-94: fala com o banco local (bancoLocal.mjs) — rpc, tabelas, armário e avisos ao vivo. */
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
const endereco = (p: string) => `${location.origin}/local/arquivo?c=${encodeURIComponent(p)}`

export const supabase = {
  rpc: (fn: string, args: Json = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  from: (tabela: string) => new Consulta(tabela),
  storage: {
    from: (armario: string) => ({
      getPublicUrl: (p: string) => ({ data: { publicUrl: endereco(p) } }),
      createSignedUrls: async (caminhos: string[]) => ({ data: caminhos.map((p) => ({ path: p, signedUrl: endereco(p), error: null })), error: null }),
      createSignedUrl: async (p: string) => ({ data: { signedUrl: endereco(p) }, error: null }),
      // o armário privado: o servidor pergunta ao banco, COMO QUEM ESTÁ LOGADO, se a regra deixa ler
      download: async (p: string) => {
        const r = await fetch(`/local/baixar?a=${encodeURIComponent(armario)}&c=${encodeURIComponent(p)}`, { headers: { 'x-eu': eu } })
        return r.ok ? { data: await r.blob(), error: null } : { data: null, error: { message: `O armário recusou (${r.status}).` } }
      },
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
  getChannels: () => [],
  removeChannel: async (c: { unsubscribe: () => Promise<string> }) => c.unsubscribe(),
  realtime: { setAuth: async () => undefined, onOpen: () => undefined },
  auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) },
}
export const pedirLocal = pedir
