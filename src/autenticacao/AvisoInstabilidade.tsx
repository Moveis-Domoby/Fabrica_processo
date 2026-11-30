import { AlertTriangle, RotateCw } from 'lucide-react'
import { Botao } from '@/componentes/ui'

export interface AvisoInstabilidadeProps {
  mensagem: string
  /** Mostra o botão "Tentar de novo" dentro do aviso (os teclados de PIN). */
  aoTentarDeNovo?: () => void
  tentando?: boolean
}

/**
 * SESSAO-58 — o aviso de INSTABILIDADE das telas de entrada: âmbar, com o
 * ícone de alerta da casa (o mesmo do estado "atenção"), diferente do vermelho
 * de senha errada. Estado nunca só por cor: ícone + texto. A senha/PIN não foi
 * recusada — por isso o aviso não fala em "incorreto".
 */
export function AvisoInstabilidade({ mensagem, aoTentarDeNovo, tentando }: AvisoInstabilidadeProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-dm border border-atencao-borda bg-atencao-fundo p-3 text-sm text-atencao-texto"
    >
      <p className="flex items-start gap-2">
        <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span>{mensagem}</span>
      </p>
      {aoTentarDeNovo && (
        <Botao larguraTotal icone={<RotateCw />} carregando={tentando} onClick={aoTentarDeNovo}>
          Tentar de novo
        </Botao>
      )}
    </div>
  )
}
