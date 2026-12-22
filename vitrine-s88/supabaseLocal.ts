/** O cliente da Supabase da vitrine da SESSAO-88: fala com o banco local (bancoLocal.mjs). Só rpc e as fotos. */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'adm'
sessionStorage.setItem('eu', eu)
const pedir = async (rota: string, corpo?: BodyInit) =>
  (await fetch(`/local${rota}`, { method: 'POST', body: corpo, headers: { 'x-eu': eu, 'content-type': 'application/json' } })).json()

export const supabase = {
  rpc: (fn: string, args: Record<string, unknown> = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  storage: {
    from: () => ({
      getPublicUrl: (p: string) => ({ data: { publicUrl: `${location.origin}/local/arquivo?c=${encodeURIComponent(p)}` } }),
    }),
  },
}
export const pedirLocal = pedir
