/** O painel de gravação e o aviso do microfone (SESSAO-61) — no pedaço do gravador. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, Lock, Mic, Pause, Play, SendHorizontal, Trash2 } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { duracaoCurta } from '../mensagem/previa'
import type { PropsEncaixe } from '../compositor/contrato'
import type { Gravador } from './gravador'

const BARRAS_AO_VIVO = 36

/**
 * O painel por cima do compositor:
 *   segurando — o cronômetro, o ponto vermelho, "◀ deslize para cancelar" e o
 *     cadeado subindo;
 *   travado — Lixeira · cronômetro e onda · Pausar/Retomar · (pausado) ▶ Ouvir
 *     com a posição · Enviar.
 */
export function PainelGravacao({
  gravador,
  modo,
  deslize,
  avisar,
  aoDescartar,
  aoEnviar,
}: {
  gravador: Gravador | null
  modo: 'segurando' | 'travado' | 'inativo'
  deslize: { dx: number; dy: number }
  avisar: PropsEncaixe['avisar']
  aoDescartar: () => void
  aoEnviar: () => void
}) {
  const notificar = useNotificacao()
  const [tempo, setTempo] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [barras, setBarras] = useState<number[]>(() => Array(BARRAS_AO_VIVO).fill(0.05))
  const [ouvindo, setOuvindo] = useState<{ url: string; posicao: number; tocando: boolean; total: number } | null>(null)
  const [noLimite, setNoLimite] = useState(false)
  const ultimoAviso = useRef(0)
  const previa = useRef<HTMLAudioElement | null>(null)
  // SESSAO-69: o estado do gravador de verdade — "preparando" até o som entrar
  const ouvirGravador = useCallback((avisar: () => void) => (gravador ? gravador.ouvirEstado(avisar) : () => undefined), [gravador])
  const estado = useSyncExternalStore(ouvirGravador, () => gravador?.estado ?? 'preparando')
  const preparando = !gravador || estado === 'parado' || estado === 'preparando'

  // revisão r1: os 15 min e o aviso dos 14 vêm do PRÓPRIO gravador (temporizador
  // que vale com a aba escondida); a tela só mostra
  useEffect(() => {
    if (!gravador) return
    return gravador.ouvirPrazos((evento) => {
      if (evento === 'um_minuto') {
        notificar({ titulo: 'Falta 1 minuto', descricao: 'O áudio tem no máximo 15 minutos.', tom: 'atencao' })
        return
      }
      setPausado(true)
      setNoLimite(true)
      avisar('parou')
      notificar({ titulo: 'Chegou aos 15 minutos', descricao: 'A gravação parou. Ouça ou envie.', tom: 'atencao' })
    })
  }, [gravador, avisar, notificar])

  // o quadro a quadro: o cronômetro (só quando muda o segundo), a onda ao vivo e
  // o "gravando áudio…" (a cada ~3 s)
  useEffect(() => {
    if (!gravador) return
    let quadro = 0
    let ultimaBarra = 0
    let ultimoSegundo = -1
    const passo = (agora: number) => {
      const ms = gravador.duracaoMs()
      const segundo = Math.floor(ms / 1000)
      if (segundo !== ultimoSegundo) {
        ultimoSegundo = segundo
        setTempo(segundo * 1000)
      }
      const nivel = gravador.nivel()
      if (gravador.estado === 'gravando' && agora - ultimaBarra > 90) {
        ultimaBarra = agora
        setBarras((b) => [...b.slice(1), Math.max(0.05, nivel)])
      }
      if (gravador.estado === 'gravando' && agora - ultimoAviso.current > 2500) {
        ultimoAviso.current = agora
        avisar('gravando_audio')
      }
      quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [gravador, avisar])

  // a prévia ("ouvir") é solta ao retomar, enviar ou descartar
  const urlPrevia = ouvindo?.url ?? null
  useEffect(
    () => () => {
      if (urlPrevia) URL.revokeObjectURL(urlPrevia)
    },
    [urlPrevia],
  )

  function pausarOuRetomar() {
    if (!gravador) return
    if (gravador.estado === 'gravando') {
      gravador.pausar()
      setPausado(true)
      avisar('parou')
    } else if (!noLimite) {
      previa.current?.pause()
      setOuvindo(null)
      gravador.retomar()
      setPausado(false)
    }
  }

  async function ouvir() {
    if (!gravador) return
    if (ouvindo) {
      const a = previa.current
      if (!a) return
      if (a.paused) void a.play()
      else a.pause()
      return
    }
    const blob = await gravador.parcial()
    if (blob.size === 0) return
    setOuvindo({ url: URL.createObjectURL(blob), posicao: 0, tocando: true, total: gravador.duracaoMs() / 1000 })
  }

  const minutos = duracaoCurta(tempo / 1000)

  if (preparando) {
    // SESSAO-69: nunca mentir — o microfone ainda não entrega som
    return (
      <div
        data-gravacao="preparando"
        className="absolute inset-0 z-10 flex items-center gap-3 bg-superficie px-3"
        role="status"
        aria-live="polite"
      >
        <Mic aria-hidden className="size-5 shrink-0 animate-pulse text-texto-suave" />
        <span className="min-w-0 flex-1 truncate text-sm text-texto-suave">Preparando o microfone…</span>
        {modo === 'travado' && (
          <button type="button" onClick={aoDescartar} aria-label="Cancelar a gravação" className="toque-seguro inline-flex size-11 shrink-0 items-center justify-center rounded-full text-danificado-texto hover:bg-danificado-fundo">
            <Trash2 aria-hidden className="size-5" />
          </button>
        )}
      </div>
    )
  }

  if (modo === 'segurando') {
    const travaPerto = Math.min(1, -deslize.dy / 80)
    return (
      <div data-gravacao="gravando" className="absolute inset-0 z-10 flex items-center gap-3 bg-superficie px-3" role="status" aria-live="polite">
        <span aria-hidden className="size-3 shrink-0 animate-pulse rounded-full bg-danificado-forte" />
        <span className="w-12 shrink-0 text-sm font-semibold tabular-nums text-texto">{minutos}</span>
        <span
          className="flex min-w-0 flex-1 items-center justify-center gap-1 text-sm text-texto-suave"
          style={{ transform: `translateX(${deslize.dx}px)`, opacity: Math.max(0.2, 1 + deslize.dx / 110) }}
        >
          <ChevronLeft aria-hidden className="size-4 shrink-0" /> deslize para cancelar
        </span>
        <span
          aria-hidden
          className="absolute right-3 bottom-[calc(100%+0.5rem)] flex h-20 w-11 flex-col items-center justify-start gap-1 rounded-full border border-borda bg-superficie pt-2 text-texto-suave shadow-md"
          style={{ transform: `translateY(${deslize.dy * 0.5}px)` }}
        >
          <Lock className={cn('size-5', travaPerto >= 1 && 'text-texto')} />
          <span className="text-[10px] leading-none">▲</span>
        </span>
        <span className="sr-only">Gravando. Solte para enviar, deslize para a esquerda para cancelar ou para cima para travar.</span>
      </div>
    )
  }

  const tocou = ouvindo ? ouvindo.posicao / Math.max(0.1, ouvindo.total) : 0
  const botao = 'toque-seguro inline-flex size-11 shrink-0 items-center justify-center rounded-full'
  return (
    <div data-gravacao={pausado ? "pausado" : "gravando"} className="absolute inset-0 z-10 flex items-center gap-1.5 bg-superficie px-2" role="group" aria-label="Gravação de áudio">
      <button type="button" onClick={aoDescartar} aria-label="Descartar o áudio" className={cn(botao, 'text-danificado-texto hover:bg-danificado-fundo')}>
        <Trash2 aria-hidden className="size-5" />
      </button>
      {pausado ? (
        <button
          type="button"
          onClick={() => void ouvir()}
          aria-label={ouvindo?.tocando ? 'Pausar o que foi gravado' : 'Ouvir o que foi gravado'}
          className={cn(botao, 'text-texto hover:bg-superficie-sutil')}
        >
          {ouvindo?.tocando ? <Pause aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />}
        </button>
      ) : (
        <span aria-hidden className="mx-2 size-3 shrink-0 animate-pulse rounded-full bg-danificado-forte" />
      )}
      <span className="w-11 shrink-0 text-sm font-semibold tabular-nums text-texto" aria-label={`Duração ${minutos}`}>
        {ouvindo ? duracaoCurta(ouvindo.posicao) : minutos}
      </span>
      <span aria-hidden className="flex h-8 min-w-0 flex-1 items-center gap-[2px] overflow-hidden">
        {(pausado && gravador ? amostrasParaBarras(gravador.amostras, BARRAS_AO_VIVO) : barras).map((b, i, l) => (
          <span
            key={i}
            className={cn('w-[3px] shrink-0 rounded-full', ouvindo && i / l.length <= tocou ? 'bg-info-forte' : pausado ? 'bg-texto-fraco' : 'bg-danificado-forte')}
            style={{ height: `${Math.max(12, Math.round(b * 100))}%` }}
          />
        ))}
      </span>
      {noLimite ? (
        <span className="hidden shrink-0 text-xs text-atencao-texto sm:inline">Chegou aos 15 minutos</span>
      ) : (
        <button
          type="button"
          onClick={pausarOuRetomar}
          aria-label={pausado ? 'Continuar gravando' : 'Pausar a gravação'}
          className={cn(botao, 'text-danificado-texto hover:bg-danificado-fundo')}
        >
          {pausado ? <Mic aria-hidden className="size-5" /> : <Pause aria-hidden className="size-5" />}
        </button>
      )}
      <Botao
        type="button"
        onClick={aoEnviar}
        aria-label="Enviar o áudio"
        icone={<SendHorizontal />}
        className="h-toque-md w-toque-md shrink-0 px-0"
      />
      {ouvindo && (
        <audio
          ref={previa}
          src={ouvindo.url}
          autoPlay
          onTimeUpdate={(e) => {
            const pos = e.currentTarget.currentTime
            setOuvindo((o) => (o ? { ...o, posicao: pos } : o))
          }}
          onPlay={() => setOuvindo((o) => (o ? { ...o, tocando: true } : o))}
          onPause={() => setOuvindo((o) => (o ? { ...o, tocando: false } : o))}
          onEnded={() => setOuvindo((o) => (o ? { ...o, tocando: false, posicao: 0 } : o))}
          className="hidden"
        />
      )}
    </div>
  )
}

function amostrasParaBarras(amostras: number[], n: number): number[] {
  if (amostras.length === 0) return Array(n).fill(0.05)
  const maior = Math.max(...amostras, 0.0001)
  return Array.from({ length: n }, (_, i) => {
    const ini = Math.floor((i * amostras.length) / n)
    const fim = Math.max(ini + 1, Math.floor(((i + 1) * amostras.length) / n))
    let s = 0
    for (let j = ini; j < fim && j < amostras.length; j++) s += amostras[j]
    return Math.max(0.05, Math.sqrt(s / Math.max(1, fim - ini) / maior))
  })
}

/** O microfone bloqueado (ou ausente): o que fazer, em português de gente. */
export function AvisoMicrofone({ motivo, mensagem, aoFechar }: { motivo: string; mensagem: string; aoFechar: () => void }) {
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={motivo === 'negado' ? 'O microfone está bloqueado' : 'Não deu para gravar'}
      descricao={mensagem}
      rodape={<Botao onClick={aoFechar}>Entendi</Botao>}
    >
      {motivo === 'negado' ? (
        <div className="flex flex-col gap-3 text-sm text-texto">
          <p>Para gravar áudio, libere o microfone para este site:</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              <strong>Computador (Chrome ou Edge):</strong> clique no cadeado ao lado do endereço do site → <em>Microfone</em> →{' '}
              <em>Permitir</em>. Depois recarregue a página.
            </li>
            <li>
              <strong>Celular Android (Chrome):</strong> toque no cadeado ao lado do endereço → <em>Permissões</em> →{' '}
              <em>Microfone</em> → <em>Permitir</em>.
            </li>
            <li>
              <strong>iPhone (Safari):</strong> toque em <em>aA</em> ao lado do endereço → <em>Configurações do site</em> →{' '}
              <em>Microfone</em> → <em>Permitir</em>.
            </li>
          </ul>
          <p className="text-texto-suave">Se a plataforma estiver instalada como aplicativo, a permissão fica nas configurações do aparelho, no aplicativo do navegador.</p>
        </div>
      ) : motivo === 'sem_suporte' ? (
        <p className="text-sm text-texto">Abra a plataforma no Chrome, no Edge ou no Safari atualizados para gravar áudio. Enquanto isso, dá para mandar texto e arquivos normalmente.</p>
      ) : motivo === 'sem_microfone' ? (
        <p className="text-sm text-texto">Ligue um fone com microfone (ou use o celular) e toque no microfone de novo.</p>
      ) : motivo === 'ocupado' ? (
        <p className="text-sm text-texto">Feche outros programas que estejam usando o microfone (chamadas, gravadores) e toque no microfone de novo.</p>
      ) : (
        // SESSAO-67 (auditoria): o erro desconhecido não é "microfone ocupado"
        <p className="text-sm text-texto">Não deu para gravar agora. Tente de novo.</p>
      )}
    </Modal>
  )
}
