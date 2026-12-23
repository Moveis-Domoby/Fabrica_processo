/** O cliente da Supabase da vitrine (SESSAO-86; cópia da 80): fala com o banco local (bancoLocal.mjs). */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'joao'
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
  not() { return this }
  update() { return this }
  delete() { return this }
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
  // nada sai do computador: a Interleads e as funções do servidor não existem aqui
  functions: { invoke: async () => ({ data: null, error: { message: 'vitrine: sem servidor de funções' } }) },
  getChannels: () => [],
  removeChannel: async (c: { unsubscribe: () => Promise<string> }) => c.unsubscribe(),
  realtime: { setAuth: async () => undefined, onOpen: () => undefined },
  auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) },
}
export const pedirLocal = pedir
