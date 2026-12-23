import { lazy, useState } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'

/**
 * SESSAO-90 · a dieta do pacote inicial. A casca leva só o que aparece na
 * primeira tela ou roda desde a abertura (a sessão, o menu, a barra de cima, o
 * botão do sino com o número, o canal pessoal, a contagem do chat, os avisos
 * urgentes, a faixa do espião, a troca de versão). O resto — o painel do sino,
 * as janelas de aviso, as bolinhas, a tela de entrar — é um PEDAÇO próprio:
 *
 * - `Componente` é o `React.lazy` de sempre (vai dentro de um `<Suspense>`);
 * - `baixar()` baixa o pedaço uma vez só (o mesmo `import()` do componente —
 *   o navegador não baixa duas vezes; falhou, a próxima chamada tenta de novo);
 * - `baixarQuandoParado(pedaco)` pede o pedaço quando o navegador fica parado,
 *   depois da abertura: o primeiro clique não espera e a abertura não paga.
 *
 * O botão que aparece na primeira pintura FICA na casca (nada de pulo de
 * layout); só o que abre no clique ou quando há o que mostrar vira pedaço.
 */
// o `lazy` do React aceita qualquer componente (as props de cada um seguem tipadas no uso)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QualquerComponente = ComponentType<any>

export interface PedacoDaCasca<C extends QualquerComponente> {
  Componente: LazyExoticComponent<C>
  baixar: () => Promise<unknown>
}

export function pedacoDaCasca<M, K extends keyof M>(
  carregar: () => Promise<M>,
  nome: K,
): PedacoDaCasca<M[K] & QualquerComponente> {
  let promessa: Promise<M> | null = null
  const baixar = () => {
    promessa ??= carregar().catch((erro: unknown) => {
      promessa = null
      throw erro
    })
    return promessa
  }
  const Componente = lazy(async () => ({ default: (await baixar())[nome] as M[K] & QualquerComponente }))
  return { Componente, baixar }
}

type Ocioso = (fn: () => void, opcoes?: { timeout: number }) => number

/**
 * Pede os pedaços quando o navegador estiver parado (`requestIdleCallback`,
 * com teto de 4 s; sem ele, 1,5 s depois). Só JS do próprio site, que fica no
 * cache do navegador — nenhuma requisição de DADOS a mais.
 */
export function baixarQuandoParado(...pedacos: { baixar: () => Promise<unknown> }[]): () => void {
  if (typeof window === 'undefined') return () => {}
  const rodar = () => {
    for (const p of pedacos) p.baixar().catch(() => {})
  }
  const ocioso = (window as unknown as { requestIdleCallback?: Ocioso }).requestIdleCallback
  if (ocioso) {
    const id = ocioso(rodar, { timeout: 4000 })
    return () => (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id)
  }
  const id = window.setTimeout(rodar, 1500)
  return () => window.clearTimeout(id)
}

/**
 * Verdadeiro desde a primeira vez que `precisa` foi verdadeiro: o pedaço monta
 * quando há o que mostrar e FICA montado (a janela fecha com a animação dela e
 * o estado de dentro — o "responder depois" — não se perde).
 */
export function useJaPrecisou(precisa: boolean): boolean {
  const [ja, setJa] = useState(precisa)
  if (precisa && !ja) setJa(true)
  return ja || precisa
}
