import { lazy, Suspense, useState } from 'react'
import { Ban, CalendarClock, CalendarPlus, ChevronDown, Clock, Link2, MapPin, Pencil, Users } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useContextoConversa } from '../grupos/contextoConversa'
import { MensagemApagada } from '../mensagem/corpos'
import type { PropsCorpo } from '../mensagem/porTipo'
import { cancelarEvento, responderEvento } from './api'
import { baixarIcs, diaPorExtenso, encerrado, horarioDoEvento, respostaOtimista, RESPOSTAS } from './formato'
import type { DadosEvento } from './formato'

const ModalEvento = lazy(() => import('./ModalEvento'))
const ModalQuemVai = lazy(() => import('./ModalQuemVai'))

const botao =
  'inline-flex min-h-toque-md items-center justify-center gap-1.5 rounded-dm border border-current/40 px-3 text-sm font-semibold hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco disabled:opacity-50'

/**
 * O cartão do evento na conversa (SESSAO-70): calendário, nome, dia da
 * semana e data por extenso, horário, local ou link e a descrição recolhida;
 * "Vou · Talvez · Não vou" (a minha marcada, dá para trocar; tocar de novo
 * tira), a contagem e "quem vai" (a lista só no clique); "Adicionar à agenda"
 * (o .ics, gerado no navegador — é ele que lembra no celular); editar e
 * cancelar (quem criou e os administradores do grupo). Cancelado: riscado e
 * congelado. Depois do horário: "Encerrado" e congelado.
 * Carregado só quando a conversa tem um evento.
 */
export default function MensagemEvento({ mensagem, minha }: PropsCorpo) {
  const ctx = useContextoConversa()
  const notificar = useNotificacao()
  const [abertaDescricao, setAbertaDescricao] = useState(false)
  const [editando, setEditando] = useState(false)
  const [quemVai, setQuemVai] = useState(false)
  const [confirmarCancelar, setConfirmarCancelar] = useState(false)
  const [cancelando, setCancelando] = useState(false)

  if (mensagem.apagada_em) return <MensagemApagada />
  const d = (mensagem.dados ?? { inicio: mensagem.criada_em, dia_inteiro: false }) as unknown as DadosEvento
  const nome = mensagem.texto ?? 'Evento'
  const res = mensagem.enquete ?? { contagem: [0, 0, 0], votantes: 0, minhas: [] }
  const cancelado = d.cancelado === true
  const acabou = encerrado(d)
  const congelado = cancelado || acabou
  const podeResponder = !!ctx && !congelado && !mensagem.local
  const podeMexer = !!ctx && !congelado && !mensagem.local && (minha || (ctx.tipo !== 'particular' && !!ctx.administra))
  const minhaResposta = res.minhas[0] ?? null

  function responder(i: number) {
    if (!ctx || !podeResponder) return
    const nova = minhaResposta === i ? null : i
    const antes = res
    ctx.trocarEnquete(mensagem.id, respostaOtimista(res, nova))
    responderEvento(mensagem.id, nova)
      .then((r) => ctx.trocarEnquete(mensagem.id, r))
      .catch((e: Error) => {
        ctx.trocarEnquete(mensagem.id, antes)
        notificar({ titulo: 'Não deu para responder', descricao: e.message, tom: 'atencao' })
      })
  }

  async function cancelar() {
    setCancelando(true)
    try {
      const m = await cancelarEvento(mensagem.id)
      ctx?.trocarMensagem?.({ id: m.id, dados: m.dados })
      notificar({ titulo: 'Evento cancelado', tom: 'perfeito' })
      setConfirmarCancelar(false)
    } catch (e) {
      notificar({ titulo: 'Não deu para cancelar', descricao: (e as Error).message, tom: 'atencao' })
    } finally {
      setCancelando(false)
    }
  }

  return (
    <div className="flex min-w-[min(16rem,72vw)] flex-col gap-2" role="group" aria-label={`Evento: ${nome}`}>
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden
          className={cn(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-dm',
            congelado ? 'bg-etiqueta-cinza-fundo text-etiqueta-cinza-texto' : 'bg-etiqueta-rosa-fundo text-etiqueta-rosa-texto',
          )}
        >
          <CalendarClock className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn('break-words text-sm font-semibold', cancelado && 'line-through')}>{nome}</p>
          <p className={cn('text-xs first-letter:uppercase', cancelado && 'line-through')}>{diaPorExtenso(d.inicio)}</p>
          <p className={cn('flex items-center gap-1 text-xs opacity-80', cancelado && 'line-through')}>
            <Clock aria-hidden className="size-3.5 shrink-0" />
            {horarioDoEvento(d)}
          </p>
        </div>
      </div>
      {cancelado && (
        <p className="inline-flex items-center gap-1 self-start rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-semibold text-danificado-texto">
          <Ban aria-hidden className="size-3.5" /> Cancelado
        </p>
      )}
      {!cancelado && acabou && (
        <p className="inline-flex items-center gap-1 self-start rounded-full bg-etiqueta-cinza-fundo px-2 py-0.5 text-xs font-semibold text-etiqueta-cinza-texto">
          <CalendarClock aria-hidden className="size-3.5" /> Encerrado
        </p>
      )}
      {d.local && (
        <p className="flex items-start gap-1 text-sm">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 opacity-80" />
          <span className="min-w-0 break-words">{d.local}</span>
        </p>
      )}
      {d.link && (
        <a href={d.link} target="_blank" rel="noopener noreferrer" className="flex min-h-toque-md items-center gap-1 text-sm font-semibold underline underline-offset-2">
          <Link2 aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 truncate">{d.link.replace(/^https:\/\//, '')}</span>
        </a>
      )}
      {d.descricao && (
        <div className="text-sm">
          <button
            type="button"
            aria-expanded={abertaDescricao}
            onClick={() => setAbertaDescricao((v) => !v)}
            className="inline-flex min-h-toque-md items-center gap-1 font-semibold underline underline-offset-2"
          >
            <ChevronDown aria-hidden className={cn('size-4 transition-transform motion-reduce:transition-none', abertaDescricao && 'rotate-180')} />
            {abertaDescricao ? 'Esconder a descrição' : 'Ver a descrição'}
          </button>
          {abertaDescricao && <p className="whitespace-pre-wrap break-words pt-1">{d.descricao}</p>}
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5 border-t border-current/20 pt-2" role="group" aria-label="Sua resposta">
        {RESPOSTAS.map((rotulo, i) => {
          const marcada = minhaResposta === i
          return (
            <button
              key={rotulo}
              type="button"
              aria-pressed={marcada}
              disabled={!podeResponder}
              onClick={() => responder(i)}
              aria-label={`${rotulo}: ${res.contagem[i] ?? 0}${marcada ? ', sua resposta' : ''}`}
              className={cn(
                'flex min-h-toque-md flex-col items-center justify-center rounded-dm border px-1 text-sm font-semibold leading-tight',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco',
                marcada ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-current/40',
                podeResponder ? (marcada ? '' : 'hover:bg-black/5') : 'cursor-default opacity-80',
              )}
            >
              <span>{rotulo}</span>
              <span className="text-xs font-normal tabular-nums">{res.contagem[i] ?? 0}</span>
            </button>
          )
        })}
      </div>
      {congelado && <p className="text-xs opacity-80">{cancelado ? 'Evento cancelado: as respostas não mudam mais.' : 'O evento já terminou: as respostas não mudam mais.'}</p>}

      <div className="flex flex-wrap gap-1.5">
        {ctx && res.votantes > 0 && (
          <button type="button" className={botao} onClick={() => setQuemVai(true)}>
            <Users aria-hidden className="size-4" />
            Quem vai
          </button>
        )}
        {!cancelado && !acabou && !mensagem.local && (
          <button
            type="button"
            className={botao}
            onClick={() => baixarIcs({ id: mensagem.id, nome, dados: d })}
          >
            <CalendarPlus aria-hidden className="size-4" />
            Adicionar à agenda
          </button>
        )}
        {podeMexer && (
          <>
            <button type="button" className={botao} onClick={() => setEditando(true)}>
              <Pencil aria-hidden className="size-4" />
              Editar
            </button>
            <button type="button" className={botao} onClick={() => setConfirmarCancelar(true)}>
              <Ban aria-hidden className="size-4" />
              Cancelar evento
            </button>
          </>
        )}
      </div>

      {editando && (
        <Suspense fallback={null}>
          <ModalEvento
            aberto
            aoFechar={() => setEditando(false)}
            editando={mensagem}
            aoSalvar={(m) =>
              ctx?.trocarMensagem?.({
                id: m.id,
                texto: m.texto,
                dados: m.dados,
                editada_em: m.editada_em,
                editada_vezes: m.editada_vezes,
              })
            }
          />
        </Suspense>
      )}
      {quemVai && (
        <Suspense fallback={null}>
          <ModalQuemVai mensagem={mensagem} aoFechar={() => setQuemVai(false)} />
        </Suspense>
      )}
      <Modal
        aberto={confirmarCancelar}
        aoFechar={(v) => !v && setConfirmarCancelar(false)}
        titulo="Cancelar o evento?"
        descricao={`"${nome}" fica riscado para todos e as respostas param de mudar. Não dá para desfazer.`}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setConfirmarCancelar(false)}>
              Voltar
            </Botao>
            <Botao variante="perigo" icone={<Ban />} carregando={cancelando} onClick={() => void cancelar()}>
              Cancelar evento
            </Botao>
          </>
        }
      />
    </div>
  )
}
