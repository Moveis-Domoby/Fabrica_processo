/** SESSAO-70: as contas de dia do seletor de data (puras, testadas). */
export interface Dia {
  ano: number
  /** 1 a 12 */
  mes: number
  dia: number
}

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const SEMANA_LONGA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']

export function utc(d: Dia): Date {
  return new Date(Date.UTC(d.ano, d.mes - 1, d.dia))
}
export function deUtc(x: Date): Dia {
  return { ano: x.getUTCFullYear(), mes: x.getUTCMonth() + 1, dia: x.getUTCDate() }
}
export function somar(d: Dia, dias: number): Dia {
  const x = utc(d)
  x.setUTCDate(x.getUTCDate() + dias)
  return deUtc(x)
}
export function somarMeses(d: Dia, meses: number): Dia {
  const alvo = new Date(Date.UTC(d.ano, d.mes - 1 + meses, 1))
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate()
  return { ano: alvo.getUTCFullYear(), mes: alvo.getUTCMonth() + 1, dia: Math.min(d.dia, ultimo) }
}
export function comparar(a: Dia, b: Dia): number {
  return utc(a).getTime() - utc(b).getTime()
}
export const igual = (a: Dia | null, b: Dia | null) => !!a && !!b && comparar(a, b) === 0

/** "quarta-feira, 10 de dezembro de 2026" */
export function diaPorExtensoDe(d: Dia): string {
  return `${SEMANA_LONGA[utc(d).getUTCDay()]}, ${d.dia} de ${MESES[d.mes - 1]} de ${d.ano}`
}

