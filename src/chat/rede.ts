import { useSyncExternalStore } from 'react'

/**
 * Sem internet (SESSAO-60, revisão r1): o chat avisa numa faixa em vez de só
 * falhar calado. Lê o aviso do próprio navegador (eventos online/offline) —
 * nenhuma requisição, nenhum relógio.
 */
function assinar(avisar: () => void) {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

export function useSemRede(): boolean {
  return useSyncExternalStore(assinar, () => !navigator.onLine)
}

const ERRO_DE_REDE = /failed to fetch|networkerror|load failed|network request failed|fetch failed/i
/**
 * SESSAO-67 (auditoria): erro técnico do banco, do armazenamento ou do
 * navegador (em inglês, com nome de função, tabela ou código) não vai para a
 * tela. Só passa a frase que as portas escrevem de propósito, em português.
 */
const ERRO_TECNICO =
  /plt_|plt-|schema cache|\bfunction\b|\brelation\b|\bcolumn\b|violates|jwt|\bstatement\b|timeout|permission denied|row-level|duplicate key|syntax error|pgrst|null value|\bconstraint\b|exceeded|\bbucket\b|bad request|internal server|unauthorized|forbidden|not found|payload|typeerror|aborterror|domexception|registration failed|push service/i
const PALAVRA_INGLESA = /\b(the|is|not|could|failed|error|invalid|object|was|has|for|with|unable|cannot)\b/i
export const ERRO_GENERICO = 'Não deu certo agora. Tente de novo em instantes.'

/** O erro de rede do navegador ("Failed to fetch"…) em português, com o que fazer. */
export function mensagemDeErro(mensagem: string): string {
  const m = (mensagem ?? '').trim()
  if (ERRO_DE_REDE.test(m)) return 'Sem conexão com a internet. Confira a rede e tente de novo.'
  if (!m || ERRO_TECNICO.test(m)) return ERRO_GENERICO
  // frase sem nenhuma letra acentuada e com palavra em inglês: é do sistema, não nossa
  if (!/[À-ÿ]/.test(m) && PALAVRA_INGLESA.test(m)) return ERRO_GENERICO
  return m
}
