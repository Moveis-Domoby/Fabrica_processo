import { BarChart3, Check, Lock } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { PropsCorpo } from '../mensagem/porTipo'
import { useContextoConversa } from './contextoConversa'
import type { DadosEnquete } from './tipos'

/**
 * A enquete dentro da bolha (SESSAO-65 · P13): a pergunta, as opções com a
 * barra do resultado e o meu voto marcado. Tocar numa opção vota (escolha
 * única troca; múltipla marca e desmarca); "Ver votos" mostra quem votou em
 * quê; quem criou encerra. O resultado chega ao vivo (evento "voto").
 * Carregado sob demanda (não pesa no pacote do chat).
 */
export default function MensagemEnquete({ mensagem, minha }: PropsCorpo) {
  const ctx = useContextoConversa()
  const dados = (mensagem.dados ?? { opcoes: [], multipla: false }) as unknown as DadosEnquete
  const opcoes = Array.isArray(dados.opcoes) ? dados.opcoes : []
  const res = mensagem.enquete ?? { contagem: opcoes.map(() => 0), votantes: 0, minhas: [] }
  const totalVotos = res.contagem.reduce((a, b) => a + b, 0)
  const encerrada = dados.encerrada === true
  const podeVotar = Boolean(ctx) && !encerrada && !mensagem.local && !mensagem.apagada_em

  if (mensagem.apagada_em) {
    return <p className="text-sm italic opacity-75">Enquete apagada</p>
  }

  function tocar(i: number) {
    if (!ctx || !podeVotar) return
    const minhas = res.minhas
    let novas: number[]
    if (dados.multipla) novas = minhas.includes(i) ? minhas.filter((o) => o !== i) : [...minhas, i].sort((a, b) => a - b)
    else novas = minhas.length === 1 && minhas[0] === i ? [] : [i]
    ctx.votar(mensagem, novas)
  }

  return (
    <div className="flex min-w-[min(16rem,70vw)] flex-col gap-2">
      <p className="flex items-start gap-1.5 text-sm font-semibold break-words">
        <BarChart3 aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span className="min-w-0">{mensagem.texto}</span>
      </p>
      <p className="text-xs opacity-80">
        {encerrada ? (
          <span className="inline-flex items-center gap-1">
            <Lock aria-hidden className="size-3" /> Enquete encerrada
          </span>
        ) : dados.multipla ? (
          'Escolha uma ou mais opções'
        ) : (
          'Escolha uma opção'
        )}
      </p>
      <ul className="flex flex-col gap-1.5" aria-label="Opções da enquete">
        {opcoes.map((op, i) => {
          const qtd = res.contagem[i] ?? 0
          const pct = totalVotos > 0 ? Math.round((qtd / totalVotos) * 100) : 0
          const marcada = res.minhas.includes(i)
          return (
            <li key={i}>
              <button
                type="button"
                role={dados.multipla ? 'checkbox' : 'radio'}
                aria-checked={marcada}
                aria-label={`${op}: ${qtd} ${qtd === 1 ? 'voto' : 'votos'}${marcada ? ', seu voto' : ''}`}
                disabled={!podeVotar}
                onClick={() => tocar(i)}
                className={cn(
                  'relative flex min-h-toque-md w-full items-center gap-2 overflow-hidden rounded-dm border px-2.5 py-1.5 text-left text-sm',
                  marcada ? 'border-current' : 'border-current/30',
                  podeVotar ? 'hover:bg-black/5' : 'cursor-default',
                )}
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-current opacity-15 transition-[width] duration-300"
                  style={{ width: `${pct}%` }}
                />
                <span
                  aria-hidden
                  className={cn(
                    'relative inline-flex size-5 shrink-0 items-center justify-center border-2 border-current',
                    dados.multipla ? 'rounded' : 'rounded-full',
                  )}
                >
                  {marcada && <Check className="size-3.5" />}
                </span>
                <span className="relative min-w-0 flex-1 break-words">{op}</span>
                <span className="relative shrink-0 text-xs font-semibold tabular-nums">{qtd}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="opacity-80 tabular-nums">
          {res.votantes === 1 ? '1 pessoa votou' : `${res.votantes} pessoas votaram`}
        </span>
        {ctx && res.votantes > 0 && (
          <button
            type="button"
            onClick={() => ctx.verVotos(mensagem)}
            className="inline-flex min-h-toque-md items-center font-semibold underline underline-offset-2"
          >
            Ver votos
          </button>
        )}
        {ctx && minha && !encerrada && !mensagem.local && (
          <button
            type="button"
            onClick={() => ctx.encerrarEnquete(mensagem)}
            className="inline-flex min-h-toque-md items-center font-semibold underline underline-offset-2"
          >
            Encerrar
          </button>
        )}
      </div>
    </div>
  )
}
