/** Data e hora curtas (dd/mm/aa hh:mm). */
export const quando = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '—'

/** SESSAO-93: as fitas da peça em texto, como no galpão ("2C + 1L", "4 lados", "sem fita"): C = lados do comprimento, L = da largura. */
export function rotuloDasFitas(fitas: { c1: string | null; c2: string | null; l1: string | null; l2: string | null } | null | undefined): string {
  if (!fitas) return 'sem fita'
  const c = (fitas.c1 ? 1 : 0) + (fitas.c2 ? 1 : 0)
  const l = (fitas.l1 ? 1 : 0) + (fitas.l2 ? 1 : 0)
  if (c + l === 0) return 'sem fita'
  if (c + l === 4) return '4 lados'
  return [c ? `${c}C` : null, l ? `${l}L` : null].filter(Boolean).join(' + ')
}

/** SESSAO-93: a colagem curta ("D1" duplado, par 1; "E2" engrossado, par 2) e por extenso. */
export const colagemCurta = (c: { tipo: 'D' | 'E'; par: number } | null | undefined) => (c ? `${c.tipo}${c.par}` : '')
export const colagemPorExtenso = (c: { tipo: 'D' | 'E'; par: number } | null | undefined) =>
  c ? `${c.tipo === 'D' ? 'duplado' : 'engrossado'}, par ${c.par}` : ''

/** SESSAO-93: o material na tela como o 3D mostra ("BRANCO_TX" → "BRANCO TX"); o código fica guardado como veio. */
export const materialLegivel = (codigo: string | null | undefined) => String(codigo ?? '').replace(/_/g, ' ').trim()
