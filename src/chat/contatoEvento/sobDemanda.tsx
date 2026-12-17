import { lazy, Suspense } from 'react'
import type { ComponentProps } from 'react'
import type { PropsCorpo } from '../mensagem/porTipo'

/**
 * SESSAO-70: contato e evento entram no chat por aqui — cada desenho e cada
 * formulário num pedaço próprio do pacote, que só baixa quando aparece (a
 * conversa tem um contato/evento, ou a pessoa tocou no item do clipe). O
 * pacote inicial não cresce.
 */
const MensagemContatoLazy = lazy(() => import('./MensagemContato'))
const MensagemEventoLazy = lazy(() => import('./MensagemEvento'))
const ModalContatoLazy = lazy(() => import('./ModalContato'))
const ModalEventoLazy = lazy(() => import('./ModalEvento'))

export function MensagemContatoSobDemanda(props: PropsCorpo) {
  return (
    <Suspense fallback={<p className="min-h-16 min-w-[min(15rem,70vw)] text-sm opacity-75">Carregando o contato…</p>}>
      <MensagemContatoLazy {...props} />
    </Suspense>
  )
}

export function MensagemEventoSobDemanda(props: PropsCorpo) {
  return (
    <Suspense fallback={<p className="min-h-32 min-w-[min(16rem,72vw)] text-sm opacity-75">Carregando o evento…</p>}>
      <MensagemEventoLazy {...props} />
    </Suspense>
  )
}

export const ModalContatoSobDemanda = (p: ComponentProps<typeof ModalContatoLazy>) =>
  p.aberto ? (
    <Suspense fallback={null}>
      <ModalContatoLazy {...p} />
    </Suspense>
  ) : null

export const ModalEventoSobDemanda = (p: ComponentProps<typeof ModalEventoLazy>) =>
  p.aberto ? (
    <Suspense fallback={null}>
      <ModalEventoLazy {...p} />
    </Suspense>
  ) : null

