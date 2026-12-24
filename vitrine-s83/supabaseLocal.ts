/** O cliente da Supabase da vitrine da SESSAO-83: fala com o banco local (bancoLocal.mjs). Só rpc. */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'adm'
sessionStorage.setItem('eu', eu)
const pedir = async (rota: string, corpo?: BodyInit) =>
  (await fetch(`/local${rota}`, { method: 'POST', body: corpo, headers: { 'x-eu': eu, 'content-type': 'application/json' } })).json()

export const supabase = {
  rpc: (fn: string, args: Record<string, unknown> = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  // o canal ao vivo da vitrine: nunca conecta (o banco local não tem websocket)
  channel: () => {
    const canal = { on: () => canal, subscribe: () => canal, send: async () => 'ok', unsubscribe: async () => 'ok' }
    return canal
  },
  removeChannel: async () => 'ok',
  getChannels: () => [],
  realtime: { setAuth: async () => undefined },
  auth: { getSession: async () => ({ data: { session: null } }) },
}
export const pedirLocal = pedir
