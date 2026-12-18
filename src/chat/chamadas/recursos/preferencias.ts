import { useSyncExternalStore } from 'react'

/**
 * SESSAO-72 — as preferências da chamada, NESTE aparelho (nada no banco):
 *  · sons: o "plim" baixo quando alguém entra, sai ou levanta a mão;
 *  · abaixarAoFalar: a mão abaixa sozinha quando a pessoa fala uns segundos
 *    (como no Meet; ligada por padrão);
 *  · layout: Grade (todos do mesmo tamanho) ou Quem fala (o destaque grande).
 */
export type Layout = 'grade' | 'quem_fala'

export interface Preferencias {
  sons: boolean
  abaixarAoFalar: boolean
  layout: Layout
}

const CHAVE = 'domoby-chamada-preferencias'
const PADRAO: Preferencias = { sons: true, abaixarAoFalar: true, layout: 'grade' }

function ler(): Preferencias {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Preferencias>
    return {
      sons: typeof p.sons === 'boolean' ? p.sons : PADRAO.sons,
      abaixarAoFalar: typeof p.abaixarAoFalar === 'boolean' ? p.abaixarAoFalar : PADRAO.abaixarAoFalar,
      layout: p.layout === 'quem_fala' ? 'quem_fala' : 'grade',
    }
  } catch {
    return PADRAO
  }
}

let atual: Preferencias | null = null
const ouvintes = new Set<() => void>()

export function preferencias(): Preferencias {
  if (!atual) atual = ler()
  return atual
}

export function mudarPreferencia<K extends keyof Preferencias>(chave: K, valor: Preferencias[K]) {
  atual = { ...preferencias(), [chave]: valor }
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atual))
  } catch {
    /* navegador sem armazenamento (aba anônima cheia): vale só nesta aba */
  }
  for (const o of ouvintes) o()
}

export function usePreferencias(): Preferencias {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o)
      return () => ouvintes.delete(o)
    },
    preferencias,
  )
}
