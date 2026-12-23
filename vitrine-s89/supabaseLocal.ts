/** O cliente da Supabase da vitrine da SESSAO-89: fala com o banco local (bancoLocal.mjs). rpc, as fotos e o download do armário. */
const eu = new URLSearchParams(location.search).get('eu') ?? sessionStorage.getItem('eu') ?? 'adm'
sessionStorage.setItem('eu', eu)
const pedir = async (rota: string, corpo?: BodyInit) =>
  (await fetch(`/local${rota}`, { method: 'POST', body: corpo, headers: { 'x-eu': eu, 'content-type': 'application/json' } })).json()

export const supabase = {
  rpc: (fn: string, args: Record<string, unknown> = {}) => pedir(`/rpc/${fn}`, JSON.stringify(args)),
  storage: {
    from: (armario: string) => ({
      getPublicUrl: (p: string) => ({ data: { publicUrl: `${location.origin}/local/arquivo?c=${encodeURIComponent(p)}` } }),
      // o armário privado: o servidor pergunta ao banco, COMO QUEM ESTÁ LOGADO, se a regra deixa ler
      download: async (p: string) => {
        const r = await fetch(`/local/baixar?a=${encodeURIComponent(armario)}&c=${encodeURIComponent(p)}`, { headers: { 'x-eu': eu } })
        return r.ok ? { data: await r.blob(), error: null } : { data: null, error: { message: `O armário recusou (${r.status}).` } }
      },
    }),
  },
}
export const pedirLocal = pedir
