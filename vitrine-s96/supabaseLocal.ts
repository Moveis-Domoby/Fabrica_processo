/**
 * O cliente da Supabase da vitrine da SESSAO-96: fala com o banco local (bancoLocal.mjs).
 * rpc, o download do armário (a regra de verdade), o PIN de mentira (11 = CNC, 22 = SECC)
 * e o canal ao vivo — aqui a vitrine pergunta ao servidor local os sinais que o banco
 * mandou (só no teste: o site usa o websocket da Supabase).
 */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'opc'
sessionStorage.setItem('eu', eu)
const pedir = async (rota: string, corpo?: BodyInit) =>
  (await fetch(`/local${rota}`, { method: 'POST', body: corpo, headers: { 'x-eu': eu, 'content-type': 'application/json' } })).json()

type Ouvinte = (m: { event: string; payload: Record<string, unknown> }) => void
const canais = new Map<string, { topic: string; ouvintes: Ouvinte[] }>()
let visto = -1
async function perguntarSinais() {
  const r = await pedir(`/sinais?desde=${Math.max(visto, 0)}`)
  const { total, sinais } = r.data as { total: number; sinais: { topic: string; event: string }[] }
  if (visto >= 0) {
    for (const s of sinais) {
      const c = canais.get(`realtime:${s.topic}`)
      for (const o of c?.ouvintes ?? []) o({ event: s.event, payload: {} })
    }
  }
  visto = total
}
setInterval(() => void perguntarSinais(), 1000)

const vazio = { data: [], error: null, count: 0 }
const consulta: Record<string, unknown> = {}
for (const m of ['select', 'eq', 'in', 'is', 'order', 'limit', 'range', 'neq', 'gte', 'lte', 'not', 'or', 'filter', 'match'])
  consulta[m] = () => consulta
consulta.maybeSingle = async () => ({ data: null, error: null })
consulta.single = async () => ({ data: null, error: null })
consulta.then = (ok: (v: typeof vazio) => unknown) => Promise.resolve(vazio).then(ok)

export const supabase = {
  rpc: (fn: string, args: Record<string, unknown> = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  from: () => consulta,
  storage: {
    from: (armario: string) => ({
      getPublicUrl: (p: string) => ({ data: { publicUrl: `${location.origin}/local/arquivo?c=${encodeURIComponent(p)}` } }),
      download: async (p: string) => {
        const r = await fetch(`/local/baixar?a=${encodeURIComponent(armario)}&c=${encodeURIComponent(p)}`, { headers: { 'x-eu': eu } })
        return r.ok ? { data: await r.blob(), error: null } : { data: null, error: { message: `O armário recusou (${r.status}).` } }
      },
    }),
  },
  functions: {
    // o PIN de mentira do tablet da vitrine
    invoke: async (_fn: string, opcoes: { body: { acao: string; pin?: string } }) => {
      const r = await pedir('/pin', JSON.stringify({ pin: opcoes.body.pin }))
      return r.error ? { data: null, error: { message: r.error.message } } : { data: r.data, error: null }
    },
  },
  channel: (topico: string) => {
    const canal = {
      topic: `realtime:${topico}`,
      ouvintes: [] as Ouvinte[],
      on: (_tipo: string, _filtro: unknown, ouvinte: Ouvinte) => {
        canal.ouvintes.push(ouvinte)
        return canal
      },
      subscribe: (aoStatus?: (s: string) => void) => {
        canais.set(canal.topic, canal)
        setTimeout(() => aoStatus?.('SUBSCRIBED'), 50)
        return canal
      },
    }
    return canal
  },
  getChannels: () => [...canais.values()],
  removeChannel: async (c: { topic: string }) => void canais.delete(c.topic),
}
export const pedirLocal = pedir
export const EU = eu
