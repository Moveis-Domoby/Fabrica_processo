import { useState } from 'react'
import { Focus, Hand, Mic, MicOff, Signal, SignalLow, UserX, Video, VideoOff, WifiOff, X } from 'lucide-react'
import { ConnectionQuality, Track } from 'livekit-client'
import type { Participant } from 'livekit-client'
import { cn } from '@/lib/cn'
import { AvatarChat } from '../../componentes/AvatarChat'
import type { SalaViva } from '../sala'
import type { RecursosVivos } from './useRecursos'

/**
 * SESSAO-72 — o painel de quem está na chamada: quem fala, microfone e câmera
 * de cada um, as mãos levantadas EM ORDEM e a rede de cada um. Fixar alguém
 * em destaque (só para mim). Quem administra o grupo: silenciar alguém,
 * silenciar todos, abaixar todas as mãos e tirar alguém da chamada (isso não
 * tira da conversa) — a função do servidor confere de novo no banco.
 */
export const ID_PAINEL_PESSOAS = 'chamada-painel-pessoas'

function rede(q: ConnectionQuality) {
  if (q === ConnectionQuality.Excellent || q === ConnectionQuality.Good)
    return { icone: Signal, texto: q === ConnectionQuality.Excellent ? 'rede ótima' : 'rede boa', classe: 'text-perfeito-borda' }
  if (q === ConnectionQuality.Poor) return { icone: SignalLow, texto: 'rede fraca', classe: 'text-atencao-borda' }
  if (q === ConnectionQuality.Lost) return { icone: WifiOff, texto: 'sem rede', classe: 'text-danificado-borda' }
  return { icone: Signal, texto: 'medindo a rede', classe: 'text-grafite-400' }
}

export function PainelParticipantes({
  s,
  recursos,
  administra,
  fixado,
  aoFixar,
  moderar,
  aoFechar,
}: {
  s: SalaViva
  recursos: RecursosVivos
  administra: boolean
  /** A pessoa fixada (identidade) ou null. */
  fixado: string | null
  aoFixar: (identidade: string | null) => void
  moderar: (acao: 'silenciar' | 'remover' | 'silenciar_todos', alvo?: Participant) => Promise<void>
  aoFechar: () => void
}) {
  const eu = s.sala.localParticipant
  const pessoas: Participant[] = [eu, ...s.sala.remoteParticipants.values()]
  const ordemMao = new Map(recursos.maos.map((m, i) => [m.identidade, i + 1]))
  // quem levantou a mão primeiro aparece primeiro; depois quem fala; depois o resto
  pessoas.sort(
    (a, b) =>
      (ordemMao.get(a.identity) ?? 999) - (ordemMao.get(b.identity) ?? 999) ||
      Number(b.isSpeaking) - Number(a.isSpeaking),
  )
  const [confirmando, setConfirmando] = useState<Participant | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const agir = async (chave: string, f: () => Promise<void>) => {
    setOcupado(chave)
    try {
      await f()
    } finally {
      setOcupado(null)
    }
  }
  const algumComMicrofone = pessoas.some((p) => p !== eu && p.isMicrophoneEnabled)

  const botaoAcao =
    'toque-seguro inline-flex h-9 items-center justify-center gap-1 rounded-dm px-2 text-xs font-semibold text-grafite-100 hover:bg-grafite-700 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50'

  return (
    <section id={ID_PAINEL_PESSOAS} aria-label="Pessoas na chamada" className="flex h-full min-h-0 flex-col bg-grafite-900 text-texto-inverso">
      <header className="flex items-center gap-2 border-b border-grafite-700 px-3 py-2">
        <h2 className="flex-1 text-sm font-semibold">Pessoas na chamada ({pessoas.length})</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar o painel de pessoas" className="toque-seguro inline-flex size-9 items-center justify-center rounded-dm hover:bg-grafite-700">
          <X aria-hidden className="size-5" />
        </button>
      </header>

      {(recursos.maos.length > 0 || (administra && algumComMicrofone)) && (
        <div className="flex flex-wrap gap-1 border-b border-grafite-700 px-2 py-1.5">
          {administra && recursos.maos.length > 0 && (
            <button type="button" className={botaoAcao} onClick={recursos.abaixarTodas}>
              <Hand aria-hidden className="size-4" /> Abaixar todas as mãos
            </button>
          )}
          {administra && algumComMicrofone && (
            <button
              type="button"
              className={botaoAcao}
              disabled={ocupado !== null}
              onClick={() => void agir('todos', () => moderar('silenciar_todos'))}
            >
              <MicOff aria-hidden className="size-4" /> Silenciar todos
            </button>
          )}
          {!administra && recursos.maos.length > 0 && (
            <p className="px-1 py-1 text-xs text-grafite-300">
              {recursos.maos.length === 1 ? '1 mão levantada' : `${recursos.maos.length} mãos levantadas`}
            </p>
          )}
        </div>
      )}

      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {pessoas.map((p) => {
          const souEu = p === eu
          const nome = souEu ? 'Você' : p.name || 'Alguém'
          const mao = ordemMao.get(p.identity)
          const r = rede(p.connectionQuality)
          const Rede = r.icone
          const cam = p.getTrackPublication(Track.Source.Camera)
          const comCamera = Boolean(cam && !cam.isMuted)
          const estaFixado = fixado === p.identity
          return (
            <li key={p.identity} className="flex items-center gap-2 px-3 py-1.5" data-pessoa={p.identity}>
              <span className={cn('rounded-full', p.isSpeaking ? 'ring-2 ring-acao' : 'ring-2 ring-transparent')}>
                <AvatarChat tamanho="sm" nome={souEu ? 'Você' : p.name || '?'} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{nome}</span>
                <span className="flex items-center gap-1.5 text-xs text-grafite-300">
                  {p.isSpeaking ? <span className="text-acao">falando</span> : null}
                  <Rede aria-hidden className={cn('size-3.5', r.classe)} />
                  <span className="sr-only">{r.texto}</span>
                </span>
              </span>
              {mao && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-acao px-1.5 py-0.5 text-xs font-semibold text-acao-texto" title={`Levantou a mão (${mao}º)`}>
                  <Hand aria-hidden className="size-3.5" />
                  <span>{mao}º</span>
                  <span className="sr-only">mão levantada</span>
                </span>
              )}
              {p.isMicrophoneEnabled ? (
                <Mic aria-label="microfone ligado" className="size-4 text-grafite-200" />
              ) : (
                <MicOff aria-label="microfone desligado" className="size-4 text-danificado-borda" />
              )}
              {comCamera ? (
                <Video aria-label="câmera ligada" className="size-4 text-grafite-200" />
              ) : (
                <VideoOff aria-label="câmera desligada" className="size-4 text-grafite-400" />
              )}
              <button
                type="button"
                onClick={() => aoFixar(estaFixado ? null : p.identity)}
                aria-pressed={estaFixado}
                aria-label={estaFixado ? `Desafixar ${nome}` : `Fixar ${nome} em destaque (só para você)`}
                title={estaFixado ? 'Desafixar' : 'Fixar em destaque (só para você)'}
                className={cn('toque-seguro inline-flex size-9 items-center justify-center rounded-dm hover:bg-grafite-700', estaFixado && 'bg-acao text-acao-texto hover:bg-acao-hover')}
              >
                <Focus aria-hidden className="size-4" />
              </button>
              {administra && !souEu && (
                <>
                  <button
                    type="button"
                    disabled={!p.isMicrophoneEnabled || ocupado !== null}
                    onClick={() => void agir(p.identity, () => moderar('silenciar', p))}
                    aria-label={`Silenciar ${nome}`}
                    title={p.isMicrophoneEnabled ? 'Silenciar (a pessoa liga de novo quando quiser)' : 'Já está no mudo'}
                    className="toque-seguro inline-flex size-9 items-center justify-center rounded-dm hover:bg-grafite-700 disabled:opacity-40"
                  >
                    <MicOff aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    disabled={ocupado !== null}
                    onClick={() => setConfirmando(p)}
                    aria-label={`Tirar ${nome} da chamada`}
                    title="Tirar da chamada (continua na conversa)"
                    className="toque-seguro inline-flex size-9 items-center justify-center rounded-dm text-danificado-borda hover:bg-grafite-700 disabled:opacity-40"
                  >
                    <UserX aria-hidden className="size-4" />
                  </button>
                </>
              )}
            </li>
          )
        })}
      </ul>

      {confirmando && (
        <div role="alertdialog" aria-label="Tirar da chamada" className="border-t border-grafite-700 bg-grafite-950 px-3 py-2 text-sm">
          <p>
            Tirar <b>{confirmando.name || 'esta pessoa'}</b> da chamada? Ela continua no grupo e pode entrar de novo.
          </p>
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" className={botaoAcao} onClick={() => setConfirmando(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className={cn(botaoAcao, 'bg-danificado-forte text-white hover:brightness-110')}
              disabled={ocupado !== null}
              onClick={() =>
                void agir(confirmando.identity, async () => {
                  await moderar('remover', confirmando)
                  setConfirmando(null)
                })
              }
            >
              Tirar da chamada
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
