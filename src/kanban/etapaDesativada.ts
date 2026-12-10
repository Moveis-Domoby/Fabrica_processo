/**
 * SESSAO-79 (frente 2) — a etapa "ENTREGUE" que não fechava nada.
 *
 * 1. A etapa desativada que ainda tem peça continua no quadro e na janela do
 *    card com este aviso (o banco não deixa peça nenhuma entrar nela).
 * 2. Para o erro não voltar com outro nome (provisória): em Configurações, a
 *    etapa de setor de PRODUÇÃO com nome de fim de linha ("entregue",
 *    "retirado", "expedido", "finalizado"…) que não conclui a produção ganha o
 *    aviso — só avisa, não bloqueia.
 */
export const AVISO_ETAPA_DESATIVADA = 'Esta etapa foi desativada: mova a peça para a etapa certa.'

export const AVISO_FIM_DE_LINHA =
  'Esta etapa não conclui a produção nem registra a entrega: a peça continua contando como em produção.'

/** As palavras de fim de linha (sem acento, minúsculas), com plural e feminino. */
const FIM_DE_LINHA =
  /^(entregue|entregues|entregado|entregada|entregados|entregadas|retirad[oa]s?|expedid[oa]s?|finalizad[oa]s?|conclui?d[oa]s?|encerrad[oa]s?|despachad[oa]s?|enviad[oa]s?|levad[oa]s?|vendid[oa]s?)$/

/** O nome da etapa tem uma palavra de fim de linha ("ENTREGUE", "Retirado pelo cliente", "Finalizada"…)? */
export function nomeDeFimDeLinha(nome: string): boolean {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .some((palavra) => FIM_DE_LINHA.test(palavra))
}

/**
 * Mostra o aviso de fim de linha? Só no setor de produção e só quando a etapa
 * NÃO conclui a produção (a EXPEDIÇÃO, que conclui, não avisa).
 */
export function avisarFimDeLinha(parametros: {
  nome: string
  papelDoSetor: string | null | undefined
  concluiProducao: boolean
}): boolean {
  return (
    parametros.papelDoSetor === 'producao' &&
    !parametros.concluiProducao &&
    nomeDeFimDeLinha(parametros.nome)
  )
}
