import { useState } from 'react'
import { Pin } from 'lucide-react'
import { previaDoTipo } from '../mensagem/previa'
import type { MensagemFixada } from '../tipos'

/**
 * A faixa das mensagens fixadas no topo da conversa (SESSAO-60 · P4: até 3).
 * Mostra uma por vez; tocar leva até ela e passa para a próxima (como no
 * WhatsApp). Os tracinhos à esquerda dizem quantas são e qual está à vista.
 */
export function FaixaFixadas({
  fixadas,
  aoIrPara,
}: {
  fixadas: MensagemFixada[]
  aoIrPara: (mensagemId: number) => void
}) {
  const [indice, setIndice] = useState(0)
  if (fixadas.length === 0) return null
  const atual = fixadas[indice % fixadas.length]
  return (
    <button
      type="button"
      onClick={() => {
        aoIrPara(atual.mensagem_id)
        setIndice((i) => (i + 1) % fixadas.length)
      }}
      className="flex min-h-11 w-full items-center gap-2 border-b border-borda bg-superficie px-3 py-1.5 text-left hover:bg-superficie-sutil"
      aria-label={`Mensagem fixada ${(indice % fixadas.length) + 1} de ${fixadas.length}: ir até ela`}
    >
      {fixadas.length > 1 && (
        <span aria-hidden className="flex h-8 flex-col justify-center gap-0.5">
          {fixadas.map((f, i) => (
            <span
              key={f.mensagem_id}
              className={i === indice % fixadas.length ? 'h-2 w-1 rounded-full bg-texto' : 'h-2 w-1 rounded-full bg-borda-forte'}
            />
          ))}
        </span>
      )}
      <Pin aria-hidden className="size-4 shrink-0 text-texto-suave" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-texto-suave">
          Fixada{fixadas.length > 1 ? ` · ${(indice % fixadas.length) + 1} de ${fixadas.length}` : ''}
        </span>
        <span className="block truncate text-sm text-texto">
          <span className="font-medium">{atual.autor_nome.split(' ')[0]}:</span>{' '}
          {previaDoTipo({ tipo: atual.tipo, texto: atual.texto, previaDados: atual.previa_dados })}
        </span>
      </span>
    </button>
  )
}
