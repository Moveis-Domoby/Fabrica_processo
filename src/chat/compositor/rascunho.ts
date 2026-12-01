/**
 * O rascunho de cada conversa, guardado NO APARELHO (SESSAO-60 · benchmark
 * 2.1): fechar a conversa no meio da frase não perde o texto. Por pessoa e
 * por conversa (outra conta no mesmo aparelho não vê). Zero requisição.
 */
export const chaveDoRascunho = (eu: string, conversaId: number) => `dm-chat-rascunho:${eu}:${conversaId}`

export function lerRascunho(eu: string, conversaId: number): string {
  try {
    return localStorage.getItem(chaveDoRascunho(eu, conversaId)) ?? ''
  } catch {
    return ''
  }
}

export function guardarRascunho(eu: string, conversaId: number, texto: string): void {
  try {
    if (texto.trim()) localStorage.setItem(chaveDoRascunho(eu, conversaId), texto.slice(0, 2000))
    else localStorage.removeItem(chaveDoRascunho(eu, conversaId))
  } catch {
    // sem armazenamento no aparelho: só não fica guardado
  }
}
