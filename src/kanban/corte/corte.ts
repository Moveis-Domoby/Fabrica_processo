import type { ResumoDoCorte } from '../tipos'

/**
 * SESSAO-96: as regras da tela do corte (puras). O tempo é PREVISTO pelo FACTORY,
 * nunca medido — a palavra "previsto" sempre aparece.
 */
export type Maquina = 'cnc' | 'sec'

/** A máquina de um setor (pelo código estável): a CNC e a SECC (seccionadora). */
export function maquinaDoSetor(codigo: string | null | undefined): Maquina | null {
  if (codigo === 'cnc') return 'cnc'
  if (codigo === 'secc') return 'sec'
  return null
}

export const NOME_DA_MAQUINA: Record<Maquina, string> = { cnc: 'CNC', sec: 'SECC' }

/** "58 min", "1 h 12 min" — arredonda para o minuto. */
export function minutos(segundos: number | null | undefined): string {
  const m = Math.round((segundos ?? 0) / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${r} min` : `${h} h`
}

export interface LinhaDoCorte {
  texto: string
  todas: boolean
  mudou: boolean
}

/**
 * A linha curta do card: "CNC: 2 de 4 chapas · 58 min previstos". Sem projeto (ou
 * sem chapa nesta máquina), nada. Com tudo cortado: "Todas as chapas cortadas".
 */
export function linhaDoCorte(corte: ResumoDoCorte | undefined, maquina: Maquina | null): LinhaDoCorte | null {
  if (!corte || !maquina) return null
  const v = corte[maquina]
  if (!v || v[0] <= 0) return null
  const [total, cortadas, segundos] = v
  const nome = NOME_DA_MAQUINA[maquina]
  if (cortadas >= total) return { texto: `${nome}: todas as chapas cortadas`, todas: true, mudou: !!corte.mudou }
  const chapas = total === 1 ? 'chapa' : 'chapas'
  const tempo = segundos > 0 ? ` · ${minutos(segundos)} previstos` : ''
  return { texto: `${nome}: ${cortadas} de ${total} ${chapas}${tempo}`, todas: false, mudou: !!corte.mudou }
}

/** "O plano mudou depois de 2 chapas cortadas". */
export function avisoDoPlano(n: number): string | null {
  if (!n) return null
  return `O plano mudou depois de ${n} ${n === 1 ? 'chapa cortada' : 'chapas cortadas'}. Confira o que ainda falta.`
}

/** "1.845 × 2.745 mm · 15,5 mm" */
export function medidaDaChapa(largura: number, altura: number, espessura?: number | null): string {
  const n = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return `${n(largura)} × ${n(altura)} mm${espessura ? ` · ${n(espessura)} mm` : ''}`
}

/**
 * SESSAO-96c (D-890 ⏳): o projeto de pedido encerrado (todos os pedidos dele entregues,
 * cancelados ou com a produção concluída, sem peça viva). A regra mora no banco; aqui só
 * as palavras da tela. Nulo = aberto.
 */
export type MotivoEncerrado = 'entregue' | 'cancelado' | 'concluido'

export const SELO_ENCERRADO: Record<MotivoEncerrado, string> = {
  entregue: 'Pedido entregue',
  cancelado: 'Pedido cancelado',
  concluido: 'Produção concluída',
}

/**
 * O estado da chapa sem inventar nada: marcada é "cortada"; sem marca num projeto aberto
 * é "a cortar"; sem marca num projeto encerrado é "sem registro de corte" (ninguém marcou,
 * e o sistema não diz quem cortou nem quando).
 */
export function estadoDaChapa(
  cortadaEm: string | null | undefined,
  encerrado: MotivoEncerrado | null | undefined,
): 'cortada' | 'a_cortar' | 'sem_registro' {
  if (cortadaEm) return 'cortada'
  return encerrado ? 'sem_registro' : 'a_cortar'
}

export const ROTULO_SEM_MARCA: Record<'a_cortar' | 'sem_registro', string> = {
  a_cortar: 'A cortar',
  sem_registro: 'Sem registro de corte',
}
