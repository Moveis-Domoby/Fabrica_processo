// ============================================================================
// O ESCOPO DA CHAVE, FECHADO NOS DOIS SENTIDOS (SESSAO-88 · D-705; SESSAO-96 ·
// D-786) — puro, sem Deno: a função `api` e o `npm test` usam este arquivo.
//
//   leitura  → só GET nas rotas antigas (setores, etapas, cards…)
//   escrita  → tudo nas rotas antigas
//   modelos  → SÓ as rotas /modelos (o FACTORY). Nenhuma rota antiga, nem de leitura.
//   cortes   → SÓ a rota /cortes (os projetos de corte do FACTORY). Nenhuma outra.
//
// A regra antiga era "o que não é leitura exige escrita": uma chave de escopo
// novo passaria a LER setores e cards. Aqui cada escopo diz o que pode.
// ============================================================================

export type Escopo = 'leitura' | 'escrita' | 'modelos' | 'cortes'

export interface Barrado {
  status: 403
  erro: string
}

export function ehRotaDeModelos(rota: readonly string[]): boolean {
  return rota[0] === 'modelos'
}

/** SESSAO-96: a rota dos projetos de corte do FACTORY. */
export function ehRotaDeCortes(rota: readonly string[]): boolean {
  return rota[0] === 'cortes'
}

/** null = pode seguir; senão, o 403 com a frase. */
export function decidirEscopo(escopo: Escopo, metodo: string, rota: readonly string[]): Barrado | null {
  if (ehRotaDeModelos(rota)) {
    return escopo === 'modelos'
      ? null
      : { status: 403, erro: 'Esta chave não é de modelos. Use a chave de modelos criada em Configurações.' }
  }
  if (ehRotaDeCortes(rota)) {
    return escopo === 'cortes'
      ? null
      : { status: 403, erro: 'Esta chave não é de cortes. Use a chave de cortes criada em Configurações.' }
  }
  if (escopo === 'modelos') {
    return { status: 403, erro: 'A chave de modelos serve só para mandar e consultar modelos.' }
  }
  if (escopo === 'cortes') {
    return { status: 403, erro: 'A chave de cortes serve só para mandar os projetos de corte.' }
  }
  if (metodo !== 'GET' && escopo !== 'escrita') {
    return { status: 403, erro: 'Esta chave é só de leitura.' }
  }
  return null
}
