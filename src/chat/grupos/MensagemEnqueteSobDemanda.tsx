import { lazy, Suspense } from 'react'
import type { PropsCorpo } from '../mensagem/porTipo'

const MensagemEnquete = lazy(() => import('./MensagemEnquete'))

/**
 * A enquete entra no registro `porTipo` por aqui: o desenho só baixa quando a
 * primeira enquete aparece na conversa (o pacote do chat não cresce), com a
 * espera dentro da própria bolha (a conversa não pisca).
 */
export function MensagemEnqueteSobDemanda(props: PropsCorpo) {
  return (
    <Suspense fallback={<p className="min-h-24 min-w-[min(16rem,70vw)] text-sm opacity-75">Carregando a enquete…</p>}>
      <MensagemEnquete {...props} />
    </Suspense>
  )
}
