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

/** O erro de rede do navegador ("Failed to fetch"…) em português, com o que fazer. */
export function mensagemDeErro(mensagem: string): string {
  return /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(mensagem)
    ? 'Sem conexão com a internet. Confira a rede e tente de novo.'
    : mensagem
}
