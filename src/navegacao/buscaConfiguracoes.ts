import type { AbaDaTela, Tela } from '@/permissoes/telas'
import { PALAVRAS_DAS_TELAS } from '@/permissoes/telasPalavras'

/**
 * SESSAO-87: a busca da página de Configurações. Ignora acento e maiúscula; acha
 * pelo nome da tela, pela linha do que ela faz e pelas palavras de dentro dela (uma
 * entrada por tela do catálogo, em `telasPalavras.ts`). Quando a palavra é de uma aba, o
 * achado leva à aba. Tudo no navegador, sobre o catálogo — nada vai ao banco.
 */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/** As palavras que contam ("motivo de recusa" → motivo, recusa). */
export function termosDaBusca(busca: string): string[] {
  return normalizar(busca)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 || /^\d+$/.test(t))
}

const juntar = (partes: readonly (string | undefined)[]) =>
  partes
    .filter(Boolean)
    .map((p) => normalizar(p as string))
    .join(' | ')

/** A tela acha estes termos? `null` = não; `{ aba }` = achou numa aba. */
export function acharNaTela(tela: Tela, termos: string[]): { aba?: AbaDaTela } | null {
  const extra = PALAVRAS_DAS_TELAS[tela.rota]
  const base = juntar([tela.menu?.rotulo, extra?.descricao, ...(extra?.palavras ?? [])])
  const abas = (extra?.abas ?? []).map((aba) => ({ aba, texto: juntar([aba.rotulo, ...aba.palavras]) }))
  const tudo = [base, ...abas.map((a) => a.texto)].join(' | ')
  if (!termos.every((t) => tudo.includes(t))) return null
  // a aba que tem mais termos da busca (todos os termos achados nela ou na tela)
  let melhor: { aba: AbaDaTela; n: number } | null = null
  for (const { aba, texto } of abas) {
    if (!termos.every((t) => base.includes(t) || texto.includes(t))) continue
    const n = termos.filter((t) => texto.includes(t)).length
    if (n > 0 && (!melhor || n > melhor.n)) melhor = { aba, n }
  }
  return melhor ? { aba: melhor.aba } : {}
}
