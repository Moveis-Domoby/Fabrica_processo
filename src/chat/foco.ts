import { useLayoutEffect } from 'react'

/**
 * SESSAO-67 (auditoria): a janela guarda quem tinha o foco ao abrir e o devolve
 * ao fechar (quem usa teclado ou leitor de tela volta para onde estava).
 * Guarda na fase de layout — antes dos efeitos que focam o botão da janela,
 * mesmo os dos componentes filhos. `aberta`: para quem fica montado fechado.
 */
export function useFocoDeVolta(aberta = true): void {
  useLayoutEffect(() => {
    if (!aberta) return
    const antes = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      if (antes && antes.isConnected && antes !== document.body) antes.focus()
    }
  }, [aberta])
}
