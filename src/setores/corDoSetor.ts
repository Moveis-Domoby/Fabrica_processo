/**
 * SESSAO-100 (frente 1): a cor de referência de cada setor. O banco guarda só o
 * NOME (a mesma lista da trava do banco); a tela pinta com o token
 * `--dm-setor-<nome>` (tokens.css). Arquivo pequeno e sem dependência: o tipo
 * entra na busca dos setores, que mora na casca.
 */
export const CORES_DO_SETOR = [
  'cinza',
  'marinho',
  'roxo',
  'rosa',
  'ciano',
  'marrom',
  'azul',
  'verde',
  'petroleo',
  'grafite',
  'laranja',
  'oliva',
] as const

export type CorDoSetor = (typeof CORES_DO_SETOR)[number]

/** O nome da cor na tela. */
export const NOME_DA_COR: Record<CorDoSetor, string> = {
  cinza: 'Cinza',
  marinho: 'Marinho',
  roxo: 'Roxo',
  rosa: 'Rosa',
  ciano: 'Ciano',
  marrom: 'Marrom',
  azul: 'Azul',
  verde: 'Verde',
  petroleo: 'Petróleo',
  grafite: 'Grafite',
  laranja: 'Laranja',
  oliva: 'Oliva',
}

export function ehCorDoSetor(cor: unknown): cor is CorDoSetor {
  return typeof cor === 'string' && (CORES_DO_SETOR as readonly string[]).includes(cor)
}

/** O valor CSS da cor (o token do tema); sem cor = nulo (a bolinha vazada). */
export function corCss(cor: string | null | undefined): string | null {
  return ehCorDoSetor(cor) ? `var(--dm-setor-${cor})` : null
}
