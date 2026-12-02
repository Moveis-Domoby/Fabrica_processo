import { useEffect, useRef } from 'react'
import { Phone, PhoneOff, Video } from 'lucide-react'
import { AvatarChat } from '../componentes/AvatarChat'
import { useFocoDeVolta } from '../foco'
import { useChamadas } from './contexto'
import { tocar } from './som'

/**
 * A chamada entrando (SESSAO-63) — em qualquer tela autenticada. Pedaço
 * próprio: baixa quando toca. Toque e vibração enquanto aberta; atendeu numa
 * aba, a janela some nas outras (o canal pessoal avisa).
 */
export default function JanelaRecebendo() {
  const chamadas = useChamadas()
  const r = chamadas?.recebendo
  useEffect(() => (r ? tocar('chamada') : undefined), [r])
  // SESSAO-67 (auditoria): ao tocar, o foco vai para "Atender"; ao sumir, volta
  // para onde estava
  const atender = useRef<HTMLButtonElement>(null)
  const tocando = Boolean(r)
  useFocoDeVolta(tocando)
  useEffect(() => {
    if (tocando) atender.current?.focus()
  }, [tocando])
  if (!chamadas || !r) return null
  const s = r.sinal
  const grupo = s.tipo_conversa !== 'particular'
  // SESSAO-68 (o dono, 02/12): atender põe a chamada em curso EM ESPERA (no
  // máximo uma); a que ainda está chamando (ninguém atendeu) é cancelada
  const atual = chamadas.chamada
  const emCurso = !!atual && atual.situacao === 'em_andamento' && atual.conexao !== null
  const lotado = emCurso && !!chamadas.emEspera
  const tipo = s.video ? 'Chamada de vídeo' : 'Chamada de voz'
  // o tablet do setor: botões de 64 px
  const redondo =
    (chamadas.souTablet ? 'inline-flex size-16 ' : 'inline-flex size-14 ') +
    'items-center justify-center rounded-full text-white shadow-md hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco disabled:opacity-50'

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[59] flex justify-center px-3">
      <div
        role="alertdialog"
        aria-labelledby="chamada-entrando-titulo"
        aria-describedby="chamada-entrando-detalhe"
        className="pointer-events-auto w-full max-w-sm rounded-dm-lg border border-borda bg-superficie p-4 shadow-xl"
      >
        <div className="flex items-center gap-3">
          <span className="relative">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-perfeito-forte/30" />
            <AvatarChat tipo={grupo ? 'canal' : 'particular'} nome={s.de_nome ?? null} foto={s.de_foto} />
          </span>
          <div className="min-w-0 flex-1">
            <p id="chamada-entrando-titulo" className="truncate font-semibold text-texto">
              {s.de_nome ?? 'Alguém'}
            </p>
            <p id="chamada-entrando-detalhe" className="truncate text-sm text-texto-suave">
              {tipo}
              {grupo && s.nome_conversa ? ` · ${s.nome_conversa}` : ''}
            </p>
          </div>
        </div>
        {atual && (
          <p className="mt-2 rounded-dm bg-atencao-fundo px-2 py-1 text-xs text-atencao-texto">
            {lotado
              ? 'Você já tem uma chamada em espera. Encerre uma delas para atender esta.'
              : emCurso
                ? 'Atender põe a chamada em que você está em espera.'
                : 'Atender cancela a chamada que você está fazendo.'}
          </p>
        )}
        <div className="mt-4 flex items-start justify-around gap-2">
          <div className="flex flex-col items-center gap-1">
            <button type="button" aria-label="Recusar" onClick={chamadas.recusar} className={`${redondo} bg-danificado-forte`}>
              <PhoneOff aria-hidden className="size-6" />
            </button>
            <span aria-hidden className="text-xs text-texto-suave">Recusar</span>
          </div>
          {s.video && (
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                aria-label="Atender só com voz"
                disabled={lotado}
                onClick={() => chamadas.atender(false)}
                className={`${redondo} bg-grafite-700`}
              >
                <Phone aria-hidden className="size-6" />
              </button>
              <span aria-hidden className="text-xs text-texto-suave">Só voz</span>
            </div>
          )}
          <div className="flex flex-col items-center gap-1">
            <button
              ref={atender}
              type="button"
              aria-label={s.video ? 'Atender com vídeo' : 'Atender'}
              disabled={lotado}
              onClick={() => chamadas.atender(s.video)}
              className={`${redondo} bg-perfeito-forte`}
            >
              {s.video ? <Video aria-hidden className="size-6" /> : <Phone aria-hidden className="size-6" />}
            </button>
            <span aria-hidden className="text-xs text-texto-suave">Atender</span>
          </div>
        </div>
      </div>
    </div>
  )
}
