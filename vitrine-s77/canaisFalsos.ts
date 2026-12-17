/** O aviso ao vivo de mentira: `window.vitrine.responder()` chama quem está ouvindo. */
const ouvintes = new Set<(evento: string) => void>()
export function ouvirCanal(_topico: string, aoReceber: (evento: string) => void) {
  ouvintes.add(aoReceber)
  return () => void ouvintes.delete(aoReceber)
}
export const avisar = () => ouvintes.forEach((f) => f('mudou'))
