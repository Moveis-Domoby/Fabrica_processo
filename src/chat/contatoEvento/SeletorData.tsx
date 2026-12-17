import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Selecao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { comparar, deUtc, diaPorExtensoDe, igual, MESES, SEMANA, SEMANA_LONGA, somar, somarMeses, utc } from './dias'
import type { Dia } from './dias'

/**
 * Data e hora com componente da plataforma (SESSAO-70) — o dono pediu para
 * tirar os controles nativos do navegador, e a plataforma ainda não tinha um
 * seletor de data próprio (as outras telas usam o nativo). Pequeno e
 * acessível:
 *
 * - o campo mostra a data por extenso; tocar abre o calendário logo abaixo
 *   (dentro da janela, sem camada por cima — funciona igual no celular);
 * - no calendário: setas andam um dia (↑↓ uma semana), PageUp/PageDown um
 *   mês, Home/End o começo e o fim da semana, Enter ou espaço escolhem, Esc
 *   fecha e devolve o foco ao campo;
 * - a hora em duas seleções da plataforma (hora e minutos de 5 em 5).
 *
 * Tudo em Brasília (o pai converte com `isoDeBrasilia`).
 */
export function SeletorData({
  rotulo,
  valor,
  aoMudar,
  minimo,
  erro,
  opcional,
  aoLimpar,
}: {
  rotulo: string
  valor: Dia | null
  aoMudar: (d: Dia) => void
  /** Dias antes deste ficam apagados. */
  minimo?: Dia
  erro?: string
  /** Mostra "Tirar" quando há valor. */
  opcional?: boolean
  aoLimpar?: () => void
}) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  // o dia de hoje em Brasília (marcado no calendário)
  const [hoje] = useState(() => deUtc(new Date(Date.now() - 3 * 60 * 60 * 1000)))
  const base = valor ?? minimo ?? deUtc(new Date())
  const [foco, setFoco] = useState<Dia>(base)
  const campo = useRef<HTMLButtonElement>(null)
  const grade = useRef<HTMLDivElement>(null)

  // ao abrir (e ao andar com o teclado), o foco vai para o dia certo
  useEffect(() => {
    if (!aberto) return
    const alvo = grade.current?.querySelector<HTMLButtonElement>(`[data-dia="${foco.ano}-${foco.mes}-${foco.dia}"]`)
    alvo?.focus()
  }, [aberto, foco])

  function abrir() {
    setFoco(valor ?? minimo ?? deUtc(new Date()))
    setAberto((v) => !v)
  }
  function fechar() {
    setAberto(false)
    campo.current?.focus()
  }
  function escolher(d: Dia) {
    if (minimo && comparar(d, minimo) < 0) return
    aoMudar(d)
    fechar()
  }

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    const passos: Record<string, () => Dia> = {
      ArrowLeft: () => somar(foco, -1),
      ArrowRight: () => somar(foco, 1),
      ArrowUp: () => somar(foco, -7),
      ArrowDown: () => somar(foco, 7),
      PageUp: () => somarMeses(foco, -1),
      PageDown: () => somarMeses(foco, 1),
      Home: () => somar(foco, -utc(foco).getUTCDay()),
      End: () => somar(foco, 6 - utc(foco).getUTCDay()),
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation() // a janela por fora não fecha junto
      fechar()
      return
    }
    const passo = passos[e.key]
    if (!passo) return
    e.preventDefault()
    setFoco(passo())
  }

  // a grade do mês que está em foco (semanas de domingo a sábado)
  const primeiro: Dia = { ano: foco.ano, mes: foco.mes, dia: 1 }
  const inicioGrade = somar(primeiro, -utc(primeiro).getUTCDay())
  const dias = Array.from({ length: 42 }, (_, i) => somar(inicioGrade, i))
  const semanas = Array.from({ length: 6 }, (_, s) => dias.slice(s * 7, s * 7 + 7)).filter((sem) =>
    sem.some((d) => d.mes === foco.mes),
  )

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-rotulo`} className="text-sm font-medium text-texto">
        {rotulo}
      </span>
      <div className="flex items-center gap-2">
        <button
          ref={campo}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={aberto}
          aria-labelledby={`${id}-rotulo ${id}-valor`}
          aria-describedby={erro ? `${id}-erro` : undefined}
          onClick={abrir}
          className={cn(
            'flex h-toque-md min-w-0 flex-1 items-center gap-2 rounded-dm border bg-superficie px-3 text-left text-base text-texto',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco',
            erro ? 'border-danificado-forte' : 'border-borda-forte',
          )}
        >
          <CalendarDays aria-hidden className="size-5 shrink-0 text-texto-suave" />
          <span id={`${id}-valor`} className={cn('min-w-0 truncate', !valor && 'text-texto-suave')}>
            {valor ? diaPorExtensoDe(valor) : 'Escolher a data'}
          </span>
        </button>
        {opcional && valor && aoLimpar && (
          <button
            type="button"
            onClick={aoLimpar}
            className="toque-seguro inline-flex h-toque-md shrink-0 items-center rounded-dm px-3 text-sm font-semibold text-texto-suave hover:bg-superficie-sutil"
          >
            Tirar
          </button>
        )}
      </div>
      {erro && (
        <p id={`${id}-erro`} className="text-sm text-danificado-texto">
          {erro}
        </p>
      )}
      {aberto && (
        <div
          role="dialog"
          aria-label={`${rotulo}: escolher no calendário`}
          className="rounded-dm-lg border border-borda bg-superficie p-2 shadow-lg"
          onKeyDown={aoTeclar}
        >
          <div className="flex items-center justify-between gap-2 pb-1">
            <button
              type="button"
              aria-label="Mês anterior"
              onClick={() => setFoco(somarMeses(foco, -1))}
              className="toque-seguro inline-flex size-toque-md items-center justify-center rounded-dm text-texto hover:bg-superficie-sutil"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <p className="text-sm font-semibold text-texto first-letter:uppercase" aria-live="polite">
              {MESES[foco.mes - 1]} de {foco.ano}
            </p>
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => setFoco(somarMeses(foco, 1))}
              className="toque-seguro inline-flex size-toque-md items-center justify-center rounded-dm text-texto hover:bg-superficie-sutil"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
          <div ref={grade} role="grid" aria-label={`${MESES[foco.mes - 1]} de ${foco.ano}`} className="flex flex-col">
            <div role="row" className="grid grid-cols-7">
              {SEMANA.map((s, i) => (
                <span key={s} role="columnheader" aria-label={SEMANA_LONGA[i]} className="py-1 text-center text-xs font-semibold text-texto-suave">
                  {s}
                </span>
              ))}
            </div>
            {semanas.map((sem) => (
              <div key={`${sem[0].ano}-${sem[0].mes}-${sem[0].dia}`} role="row" className="grid grid-cols-7">
                {sem.map((d) => {
                  const fora = d.mes !== foco.mes
                  const bloqueado = !!minimo && comparar(d, minimo) < 0
                  const escolhido = igual(d, valor)
                  const eHoje = igual(d, hoje)
                  const focado = igual(d, foco)
                  return (
                    <span key={`${d.ano}-${d.mes}-${d.dia}`} role="gridcell" aria-selected={escolhido} className="flex justify-center">
                      <button
                        type="button"
                        data-dia={`${d.ano}-${d.mes}-${d.dia}`}
                        tabIndex={focado ? 0 : -1}
                        disabled={bloqueado}
                        aria-label={`${diaPorExtensoDe(d)}${eHoje ? ', hoje' : ''}`}
                        aria-current={eHoje ? 'date' : undefined}
                        onClick={() => escolher(d)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            escolher(d)
                          }
                        }}
                        className={cn(
                          'inline-flex size-11 items-center justify-center rounded-full text-sm tabular-nums',
                          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco',
                          escolhido
                            ? 'bg-acao font-semibold text-acao-texto'
                            : eHoje
                              ? 'border-2 border-acao-ativa font-semibold text-texto'
                              : fora
                                ? 'text-texto-suave'
                                : 'text-texto hover:bg-superficie-sutil',
                          bloqueado && 'cursor-not-allowed line-through opacity-40',
                        )}
                      >
                        {d.dia}
                      </button>
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
          <p className="px-1 pt-1 text-xs text-texto-suave">Setas andam pelos dias · Enter escolhe · Esc fecha</p>
        </div>
      )}
    </div>
  )
}

const HORAS = Array.from({ length: 24 }, (_, h) => ({ valor: String(h), rotulo: String(h).padStart(2, '0') }))
const MINUTOS = Array.from({ length: 12 }, (_, i) => ({ valor: String(i * 5), rotulo: String(i * 5).padStart(2, '0') }))

/** A hora com as seleções da plataforma (hora e minutos de 5 em 5). */
export function SeletorHora({
  rotulo,
  hora,
  minuto,
  aoMudar,
}: {
  rotulo: string
  hora: number
  minuto: number
  aoMudar: (hora: number, minuto: number) => void
}) {
  const minutos = MINUTOS.some((m) => Number(m.valor) === minuto)
    ? MINUTOS
    : [...MINUTOS, { valor: String(minuto), rotulo: String(minuto).padStart(2, '0') }].sort((a, b) => Number(a.valor) - Number(b.valor))
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-texto">{rotulo}</legend>
      <div className="flex items-end gap-2">
        <Selecao
          rotulo={`${rotulo}: hora`}
          classeRotulo="sr-only"
          opcoes={HORAS}
          valor={String(hora)}
          aoMudar={(v) => aoMudar(Number(v), minuto)}
          className="w-24"
        />
        <span aria-hidden className="pb-2.5 text-lg font-semibold text-texto">
          :
        </span>
        <Selecao
          rotulo={`${rotulo}: minutos`}
          classeRotulo="sr-only"
          opcoes={minutos}
          valor={String(minuto)}
          aoMudar={(v) => aoMudar(hora, Number(v))}
          className="w-24"
        />
      </div>
    </fieldset>
  )
}
