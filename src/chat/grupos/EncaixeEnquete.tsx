import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import type { PropsEncaixe } from '../compositor/contrato'
import { ModalNovaEnqueteSobDemanda as ModalNovaEnquete } from './sobDemanda'

/**
 * O encaixe da ENQUETE no compositor (SESSAO-65): o botão do gráfico abre
 * "Nova enquete" e envia pela porta única (`props.enviar`). Na junção, a
 * frente de notificações/junção pode levar este item para dentro do menu do
 * clipe (o da frente de arquivos) — o modal é o mesmo.
 */
export function EncaixeEnquete(props: PropsEncaixe) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        disabled={props.desabilitado}
        aria-label="Criar enquete"
        title="Criar enquete"
        className="toque-seguro inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil disabled:opacity-40"
      >
        <BarChart3 aria-hidden className="size-5" />
      </button>
      <ModalNovaEnquete aberto={aberto} aoFechar={() => setAberto(false)} enviar={props.enviar} />
    </>
  )
}
