import { createElement, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { PointerEvent as EventoPonteiro, ReactNode } from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  Pause,
  PhoneOff,
  Play,
  Signal,
  SignalLow,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  WifiOff,
} from 'lucide-react'
import { ConnectionQuality, Track } from 'livekit-client'
import type { LocalVideoTrack, Participant, RemoteTrack, VideoTrack } from 'livekit-client'

/** O navegador deixa escolher onde sai o som (alto-falante, fone)? Chrome/Edge sim; Safari do iPhone não. */
const escolheSaida = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype
import { cn } from '@/lib/cn'
import { AvatarChat } from '../componentes/AvatarChat'
import { useChamadas, useTela } from './contexto'
import type { NaChamada } from './contexto'
import { botaoGravarRegistrado, seloGravacaoRegistrado } from './encaixeGravacao'
import './gravacao/registrar'
import { QUADROS_POR_PAGINA, cronometro } from './regras'
import { avisosDosAparelhos } from './avisosAparelho'
import type { EstadoAparelhos } from './avisosAparelho'
import type { Captura } from './captura'
import { ehAparelhoDeToque, useSala } from './sala'
import type { EstadoPermissao, SalaViva } from './sala'
import { tocar } from './som'
import { useFocoDeVolta } from '../foco'

/**
 * A chamada (SESSAO-63) — pedaço próprio, com a biblioteca do LiveKit. Tela
 * cheia escura (o vídeo aparece melhor) ou janelinha arrastável (a pessoa
 * navega pela plataforma e a chamada segue). Sair desmonta tudo: a sala
 * desconecta e as faixas de câmera e microfone param (nenhuma luz acesa).
 */
export default function TelaChamada() {
  const ch = useChamadas()
  // SESSAO-68: cada tela sabe se é a ativa ou a em espera (as duas montadas)
  const tela = useTela()
  const c = tela?.chamada ?? ch?.chamada
  const esperando = tela?.emEspera === true
  // SESSAO-67 (auditoria): ao acabar a chamada, o foco volta para onde estava
  useFocoDeVolta(Boolean(c) && !esperando)
  if (!ch || !c) return null
  if (!c.conexao) return <Iniciando chamada={c} aoCancelar={esperando ? ch.encerrarEspera : ch.encerrar} />
  return <Conectada chamada={c} conexao={c.conexao} esperando={esperando} />
}

const FUNDO = 'fixed inset-0 z-[58] flex flex-col bg-grafite-950 text-texto-inverso'

/**
 * SESSAO-85: antes de a sala conectar, o estado dos aparelhos vem só da
 * captura (a pergunta já foi feita no clique).
 */
function useAparelhosDaCaptura(captura: Captura): EstadoAparelhos {
  const foto = useSyncExternalStore(captura.assinar, captura.foto)
  const de = (a: 'microfone' | 'camera'): EstadoPermissao =>
    foto.pedindo.has(a) ? 'esperando' : (foto.falhas[a] ?? (foto.prontas.has(a) ? 'ok' : 'desligado'))
  return { microfone: de('microfone'), camera: de('camera'), semResposta: foto.semResposta }
}

function Iniciando({ chamada, aoCancelar }: { chamada: NaChamada; aoCancelar: () => void }) {
  const aparelhos = useAparelhosDaCaptura(chamada.captura)
  const tentar = (a: 'microfone' | 'camera') => {
    chamada.captura.desejar(a, true)
    chamada.captura.pedir([a])
  }
  return (
    <div role="dialog" aria-modal="true" aria-label="Chamada" className={FUNDO}>
      <ListaDeAvisos linhas={avisosDosAparelhos(aparelhos, tentar, { computador: !ehAparelhoDeToque() })} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <AvatarGrande chamada={chamada} />
        <p className="text-xl font-semibold">{chamada.titulo}</p>
        <p className="text-sm text-grafite-300" aria-live="polite">
          {chamada.souQuemLigou ? 'Ligando…' : 'Entrando na chamada…'}
        </p>
      </div>
      <div className="flex justify-center pb-10">
        <Controle rotulo={chamada.souQuemLigou ? 'Cancelar' : 'Sair'} perigo focarAoAbrir onClick={aoCancelar}>
          <PhoneOff aria-hidden className="size-6" />
        </Controle>
      </div>
    </div>
  )
}

function AvatarGrande({ chamada }: { chamada: NaChamada }) {
  return (
    <span className="scale-[2.2] py-8">
      <AvatarChat
        tipo={chamada.tipoConversa === 'particular' ? 'particular' : 'canal'}
        nome={chamada.titulo}
        foto={chamada.foto}
      />
    </span>
  )
}

function Conectada({
  chamada,
  conexao,
  esperando,
}: {
  chamada: NaChamada
  conexao: NonNullable<NaChamada['conexao']>
  esperando: boolean
}) {
  const ch = useChamadas()!
  const s = useSala(conexao, {
    comCamera: chamada.comCamera,
    aoFalhar: esperando ? ch.falhouEspera : ch.falhou,
    emEspera: esperando,
    captura: chamada.captura,
  })
  const remotos = [...s.sala.remoteParticipants.values()]
  const chamando = chamada.situacao === 'tocando' && remotos.length === 0

  // o "tu… tu…" de quem liga, enquanto ninguém entrou
  useEffect(() => (chamando && chamada.souQuemLigou && s.estado === 'conectada' && !esperando ? tocar('chamando') : undefined), [
    chamando,
    chamada.souQuemLigou,
    s.estado,
    esperando,
  ])

  // SESSAO-68: a chamada em espera é só uma faixa (sem som, sem câmera)
  if (esperando) return <BarraEspera chamada={chamada} />

  return (
    <>
      <AudiosRemotos sala={s} />
      {chamada.minimizada ? (
        <Minimizada chamada={chamada} s={s} />
      ) : (
        <Cheia chamada={chamada} s={s} chamando={chamando} />
      )}
    </>
  )
}

// --------------------------------------------------------------------------
// O som dos outros: cada faixa de áudio recebida num <audio> escondido
// --------------------------------------------------------------------------
function AudiosRemotos({ sala: s }: { sala: SalaViva }) {
  const faixas: RemoteTrack[] = []
  for (const p of s.sala.remoteParticipants.values()) {
    for (const pub of p.audioTrackPublications.values()) if (pub.track) faixas.push(pub.track)
  }
  return (
    <div hidden>
      {faixas.map((t) => (
        <AudioDaFaixa key={t.sid} faixa={t} />
      ))}
    </div>
  )
}

function AudioDaFaixa({ faixa }: { faixa: RemoteTrack }) {
  const ref = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    faixa.attach(el)
    return () => {
      faixa.detach(el)
    }
  }, [faixa])
  return <audio ref={ref} autoPlay />
}

// --------------------------------------------------------------------------
// Quem aparece: quadros de vídeo (câmera e tela) e quem está só no áudio
// --------------------------------------------------------------------------
interface Quadro {
  chave: string
  pessoa: Participant
  faixa: VideoTrack
  tela: boolean
  local: boolean
}

function montarQuadros(s: SalaViva) {
  const todos: Participant[] = [s.sala.localParticipant, ...s.sala.remoteParticipants.values()]
  const quadros: Quadro[] = []
  const soAudio: Participant[] = []
  for (const p of todos) {
    const local = p === s.sala.localParticipant
    let temCamera = false
    for (const pub of p.videoTrackPublications.values()) {
      const faixa = pub.track as VideoTrack | undefined
      if (!faixa || pub.isMuted) continue
      const tela = pub.source === Track.Source.ScreenShare
      if (local && tela) continue // a própria tela não se mostra (efeito espelho)
      quadros.push({ chave: `${p.identity}:${pub.trackSid}`, pessoa: p, faixa, tela, local })
      if (!tela) temCamera = true
    }
    if (!temCamera) soAudio.push(p)
  }
  // tela compartilhada primeiro; depois quem fala; o resto na ordem de chegada
  quadros.sort((a, b) => Number(b.tela) - Number(a.tela) || Number(b.pessoa.isSpeaking) - Number(a.pessoa.isSpeaking))
  return { quadros, soAudio }
}

function nomeDe(p: Participant, local: boolean) {
  return local ? 'Você' : p.name || 'Alguém'
}

function QuadroVideo({ q, grande = false }: { q: Quadro; grande?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    q.faixa.attach(el)
    return () => {
      q.faixa.detach(el)
    }
  }, [q.faixa])
  const espelho = q.local && !q.tela && q.faixa.mediaStreamTrack?.getSettings?.().facingMode !== 'environment'
  return (
    <figure
      className={cn(
        'relative overflow-hidden rounded-dm bg-grafite-900',
        q.pessoa.isSpeaking && 'ring-4 ring-acao',
        grande ? 'h-full w-full' : 'aspect-video w-full',
      )}
    >
      <video
        ref={ref}
        muted={q.local}
        playsInline
        className={cn('h-full w-full', q.tela ? 'object-contain' : 'object-cover', espelho && '-scale-x-100')}
      />
      <figcaption className="absolute bottom-1 left-1 flex max-w-[90%] items-center gap-1 truncate rounded bg-grafite-950/70 px-1.5 py-0.5 text-xs">
        {!q.pessoa.isMicrophoneEnabled && !q.tela && <MicOff aria-label="Microfone desligado" className="size-3.5" />}
        <span className="truncate">{q.tela ? `Tela de ${nomeDe(q.pessoa, q.local)}` : nomeDe(q.pessoa, q.local)}</span>
        <IndicadorRede q={q.pessoa.connectionQuality} />
      </figcaption>
    </figure>
  )
}

function IndicadorRede({ q }: { q: ConnectionQuality }) {
  if (q === ConnectionQuality.Poor) return <SignalLow aria-label="rede fraca" className="size-3.5 text-atencao-borda" />
  if (q === ConnectionQuality.Lost) return <WifiOff aria-label="sem rede" className="size-3.5 text-danificado-borda" />
  return null
}

function colunas(n: number) {
  if (n <= 1) return 'grid-cols-1'
  if (n === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (n <= 4) return 'grid-cols-2'
  if (n <= 9) return 'grid-cols-2 md:grid-cols-3'
  return 'grid-cols-3 md:grid-cols-4'
}

function Grade({ s }: { s: SalaViva }) {
  const { quadros, soAudio } = montarQuadros(s)
  const [pagina, setPagina] = useState(0)
  const paginas = Math.max(1, Math.ceil(quadros.length / QUADROS_POR_PAGINA))
  const p = Math.min(pagina, paginas - 1)
  const visiveis = quadros.slice(p * QUADROS_POR_PAGINA, (p + 1) * QUADROS_POR_PAGINA)
  const remotosComVideo = quadros.filter((q) => !q.local)
  const dupla = quadros.length === 2 && remotosComVideo.length === 1 && s.sala.remoteParticipants.size === 1

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 px-2 pb-2 sm:px-4">
      {quadros.length === 0 ? (
        <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-6 p-4">
          {soAudio.map((pessoa) => (
            <PessoaSoAudio key={pessoa.identity} pessoa={pessoa} local={pessoa === s.sala.localParticipant} grande />
          ))}
        </div>
      ) : dupla ? (
        // 1:1 com vídeo: o outro na tela toda, eu no cantinho
        <div className="relative min-h-0 flex-1">
          <QuadroVideo q={remotosComVideo[0]} grande />
          {quadros
            .filter((q) => q.local)
            .map((q) => (
              <div key={q.chave} className="absolute right-2 bottom-2 w-28 sm:w-44">
                <QuadroVideo q={q} />
              </div>
            ))}
        </div>
      ) : (
        <div className={cn('grid min-h-0 flex-1 content-center gap-2 overflow-y-auto', colunas(visiveis.length))}>
          {visiveis.map((q) => (
            <QuadroVideo key={q.chave} q={q} />
          ))}
        </div>
      )}
      {paginas > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Controle pequeno rotulo="Quadros anteriores" onClick={() => setPagina(Math.max(0, p - 1))} disabled={p === 0}>
            <ChevronLeft aria-hidden className="size-5" />
          </Controle>
          <span className="tabular-nums">
            {p + 1} de {paginas}
          </span>
          <Controle
            pequeno
            rotulo="Próximos quadros"
            onClick={() => setPagina(Math.min(paginas - 1, p + 1))}
            disabled={p >= paginas - 1}
          >
            <ChevronRight aria-hidden className="size-5" />
          </Controle>
        </div>
      )}
      {quadros.length > 0 && soAudio.length > 0 && (
        <ul aria-label="Só no áudio" className="flex flex-wrap justify-center gap-2">
          {soAudio.map((pessoa) => (
            <li key={pessoa.identity}>
              <PessoaSoAudio pessoa={pessoa} local={pessoa === s.sala.localParticipant} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PessoaSoAudio({ pessoa, local, grande = false }: { pessoa: Participant; local: boolean; grande?: boolean }) {
  const nome = nomeDe(pessoa, local)
  if (grande) {
    return (
      <div className="flex w-36 flex-col items-center gap-2 text-center">
        <span className={cn('rounded-full p-1', pessoa.isSpeaking ? 'ring-4 ring-acao' : 'ring-4 ring-transparent')}>
          <span className="block scale-150 p-3">
            <AvatarChat nome={local ? 'Você' : pessoa.name || '?'} />
          </span>
        </span>
        <span className="flex max-w-full items-center gap-1 truncate text-sm">
          {!pessoa.isMicrophoneEnabled && <MicOff aria-label="Microfone desligado" className="size-4 shrink-0" />}
          <span className="truncate">{nome}</span>
        </span>
      </div>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex max-w-44 items-center gap-1.5 rounded-full bg-grafite-800 py-1 pr-3 pl-1 text-sm',
        pessoa.isSpeaking && 'ring-2 ring-acao',
      )}
    >
      <AvatarChat tamanho="sm" nome={local ? 'Você' : pessoa.name || '?'} />
      <span className="truncate">{nome}</span>
      {!pessoa.isMicrophoneEnabled && <MicOff aria-label="Microfone desligado" className="size-4 shrink-0" />}
    </span>
  )
}

// --------------------------------------------------------------------------
// A tela cheia
// --------------------------------------------------------------------------
function useCronometro(desde: number | null) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (desde === null) return
    const r = setInterval(() => setAgora(Date.now()), 1000) // relógio da TELA, não busca dado
    return () => clearInterval(r)
  }, [desde])
  return desde === null ? null : cronometro(agora - desde)
}

function Cheia({ chamada, s, chamando }: { chamada: NaChamada; s: SalaViva; chamando: boolean }) {
  const ch = useChamadas()!
  const tempo = useCronometro(chamada.atendidaEm)
  const [painelDados, setPainelDados] = useState(false)
  const botaoGravar = botaoGravarRegistrado()
  const seloGravacao = seloGravacaoRegistrado()
  const situacao =
    s.estado === 'reconectando'
      ? 'Rede instável: reconectando…'
      : s.estado === 'conectando'
        ? 'Conectando…'
        : chamando
          ? chamada.souQuemLigou
            ? 'Chamando…'
            : 'Esperando os outros entrarem…'
          : (tempo ?? 'Na chamada')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chamada: ${chamada.titulo}`}
      // SESSAO-68: a faixa da chamada em espera fica por cima, no alto
      className={cn(FUNDO, ch.emEspera && 'pt-16')}
    >
      <header className="flex flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{chamada.titulo}</p>
          <p className="flex items-center gap-1.5 text-sm text-grafite-300" aria-live="polite">
            {chamada.video ? <Video aria-hidden className="size-4" /> : <Mic aria-hidden className="size-4" />}
            <span className="tabular-nums">{situacao}</span>
          </p>
        </div>
        {seloGravacao && chamada.chamadaId !== null && (
          // no celular o selo desce para uma linha só dele (o nome não espreme)
          <div className="order-last flex min-w-0 basis-full sm:order-none sm:basis-auto">
            {createElement(seloGravacao, { sala: s.sala, chamadaId: chamada.chamadaId })}
          </div>
        )}
        <span
          className={cn(
            'hidden items-center gap-1 rounded-full px-2 py-1 text-xs sm:inline-flex',
            // SESSAO-67 (auditoria): o laranja forte com branco não tinha contraste
            s.redeFraca ? 'bg-atencao-fundo text-atencao-texto' : 'bg-grafite-800 text-grafite-200',
          )}
        >
          {s.redeFraca ? <SignalLow aria-hidden className="size-4" /> : <Signal aria-hidden className="size-4" />}
          {s.redeFraca ? 'Rede fraca' : 'Rede boa'}
        </span>
        <Controle pequeno rotulo="Dados da conexão" ativo={painelDados} interruptor onClick={() => setPainelDados((v) => !v)}>
          <Activity aria-hidden className="size-5" />
        </Controle>
        <Controle pequeno rotulo="Minimizar a chamada" onClick={() => ch.minimizar(true)}>
          <Minimize2 aria-hidden className="size-5" />
        </Controle>
      </header>

      <Avisos s={s} />
      <AvisoEsperaDosOutros s={s} />
      {painelDados && <PainelDados s={s} />}

      {chamando ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="relative">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-grafite-500/40" />
            <AvatarGrande chamada={chamada} />
          </span>
          <p className="text-xl font-semibold">{chamada.titulo}</p>
          <p className="text-sm text-grafite-300">{situacao}</p>
          <PreviaPropria s={s} />
        </div>
      ) : (
        <Grade s={s} />
      )}

      <nav aria-label="Controles da chamada" className="flex flex-wrap items-start justify-center gap-3 px-2 pt-2 pb-6 sm:gap-4">
        {/* SESSAO-67 (auditoria): interruptores com nome fixo + "pressionado" (ligado) */}
        <Controle
          rotulo={s.microfone === 'esperando' ? 'Microfone: esperando você permitir' : 'Microfone'}
          legenda={s.microfone === 'esperando' ? 'Esperando você permitir' : 'Microfone'}
          desligado={!s.sala.localParticipant.isMicrophoneEnabled}
          pressionado={s.sala.localParticipant.isMicrophoneEnabled}
          onClick={() => void s.alternarMicrofone()}
        >
          {s.sala.localParticipant.isMicrophoneEnabled ? <Mic aria-hidden className="size-6" /> : <MicOff aria-hidden className="size-6" />}
        </Controle>
        <Controle
          rotulo={s.camera === 'esperando' ? 'Câmera: esperando você permitir' : 'Câmera'}
          legenda={s.camera === 'esperando' ? 'Esperando você permitir' : 'Câmera'}
          desligado={!s.sala.localParticipant.isCameraEnabled}
          pressionado={s.sala.localParticipant.isCameraEnabled}
          onClick={() => void s.alternarCamera()}
        >
          {s.sala.localParticipant.isCameraEnabled ? <Video aria-hidden className="size-6" /> : <VideoOff aria-hidden className="size-6" />}
        </Controle>
        {s.sala.localParticipant.isCameraEnabled && s.cameras.length > 1 && (
          <Controle rotulo="Trocar de câmera" legenda="Virar" onClick={() => void s.trocarCamera()}>
            <SwitchCamera aria-hidden className="size-6" />
          </Controle>
        )}
        {!ehAparelhoDeToque() && typeof navigator.mediaDevices?.getDisplayMedia === 'function' && (
          <Controle
            rotulo="Mostrar a minha tela"
            legenda="Tela"
            ativo={s.sala.localParticipant.isScreenShareEnabled}
            interruptor
            onClick={() => void s.alternarTela()}
          >
            <MonitorUp aria-hidden className="size-6" />
          </Controle>
        )}
        {escolheSaida() && s.saidas.length > 1 && <EscolherSaida s={s} />}
        <Controle
          rotulo="Economia de dados (só áudio)"
          legenda="Economia"
          ativo={s.economia}
          interruptor
          onClick={() => s.definirEconomia(!s.economia)}
        >
          <WifiOff aria-hidden className="size-6" />
        </Controle>
        {botaoGravar && chamada.chamadaId !== null &&
          createElement(botaoGravar, { sala: s.sala, chamadaId: chamada.chamadaId, conversaId: chamada.conversaId })}
        <Controle
          rotulo={chamando && chamada.souQuemLigou ? 'Cancelar a chamada' : 'Sair da chamada'}
          legenda={chamando && chamada.souQuemLigou ? 'Cancelar' : 'Sair'}
          perigo
          focarAoAbrir
          onClick={ch.encerrar}
        >
          <PhoneOff aria-hidden className="size-6" />
        </Controle>
      </nav>
    </div>
  )
}

function PreviaPropria({ s }: { s: SalaViva }) {
  const pub = s.sala.localParticipant.getTrackPublication(Track.Source.Camera)
  const faixa = pub?.track as VideoTrack | undefined
  if (!faixa || pub?.isMuted) return null
  return (
    <div className="mt-2 w-40 sm:w-56">
      <QuadroVideo q={{ chave: 'previa', pessoa: s.sala.localParticipant, faixa, tela: false, local: true }} />
    </div>
  )
}

function EscolherSaida({ s }: { s: SalaViva }) {
  const atual = s.sala.getActiveDevice('audiooutput') ?? 'default'
  return (
    <label className="flex flex-col items-center gap-1 text-xs text-grafite-200">
      <span className="relative inline-flex size-14 items-center justify-center rounded-full bg-grafite-800">
        <Volume2 aria-hidden className="size-6" />
        <select
          aria-label="Onde ouvir (alto-falante ou fone)"
          value={atual}
          onChange={(e) => void s.escolherSaida(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        >
          {s.saidas.map((d, i) => (
            <option key={d.deviceId || i} value={d.deviceId}>
              {d.label || `Saída ${i + 1}`}
            </option>
          ))}
        </select>
      </span>
      <span aria-hidden>Ouvir em</span>
    </label>
  )
}

// SESSAO-67 (auditoria): o link dentro do aviso ganha a área de toque de 44 px
const LINK_DO_AVISO = 'toque-seguro underline'

/**
 * SESSAO-85: os avisos da tela. A pergunta do navegador aberta é a linha
 * FORTE (maior, em cima): ninguém fica sem saber por que não fala.
 */
function ListaDeAvisos({ linhas }: { linhas: { chave: string; forte?: boolean; conteudo: ReactNode }[] }) {
  if (linhas.length === 0) return null
  return (
    <div role="status" className="mx-2 mt-2 flex flex-col gap-1 sm:mx-4">
      {linhas.map((a) => (
        <p
          key={a.chave}
          className={cn(
            'rounded-dm bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto',
            a.forte && 'border-2 border-atencao-borda py-3 text-base font-semibold',
          )}
        >
          {a.conteudo}
        </p>
      ))}
    </div>
  )
}

function Avisos({ s }: { s: SalaViva }) {
  const avisos: ReactNode[] = []
  const linhas = avisosDosAparelhos(s, (a) => void s.tentarDeNovo(a), {
    computador: !ehAparelhoDeToque(),
    link: LINK_DO_AVISO,
  })
  if (s.economiaAutomatica) {
    avisos.push(
      <span key="eco">
        A rede ficou fraca: a chamada passou para <b>só áudio</b>. Quando melhorar, toque em “Economia” para voltar o vídeo.
      </span>,
    )
  }
  if (!s.sala.canPlaybackAudio) {
    avisos.push(
      <span key="som">
        O navegador segurou o som da chamada.{' '}
        <button type="button" className={cn(LINK_DO_AVISO, 'font-semibold')} onClick={s.ouvirAudio}>
          Toque aqui para ouvir
        </button>
        .
      </span>,
    )
  }
  return <ListaDeAvisos linhas={[...linhas, ...avisos.map((conteudo, i) => ({ chave: `outro-${i}`, conteudo }))]} />
}

// --------------------------------------------------------------------------
// "Dados da conexão": o que sobe e o que desce agora (para conferir a economia)
// --------------------------------------------------------------------------
interface LinhaDados {
  rotulo: string
  valor: string
}

function PainelDados({ s }: { s: SalaViva }) {
  const [linhas, setLinhas] = useState<LinhaDados[]>([])
  useEffect(() => {
    let vivo = true
    const ler = async () => {
      const novas: LinhaDados[] = []
      const lp = s.sala.localParticipant
      novas.push({ rotulo: 'Sua rede', valor: rotuloQualidade(lp.connectionQuality) })
      const mic = lp.getTrackPublication(Track.Source.Microphone)?.track
      if (mic) novas.push({ rotulo: 'Seu áudio (sobe)', valor: kbps(mic.currentBitrate) })
      const cam = lp.getTrackPublication(Track.Source.Camera)?.track as LocalVideoTrack | undefined
      if (cam) {
        const camadas = await cam.getSenderStats().catch(() => [])
        const ativas = camadas.filter((c) => c.frameWidth)
        novas.push({
          rotulo: 'Sua câmera (sobe)',
          valor: `${kbps(cam.currentBitrate)} · ${ativas.map((c) => `${c.frameWidth}×${c.frameHeight}`).join(' + ') || 'parada'}`,
        })
      } else {
        novas.push({ rotulo: 'Sua câmera (sobe)', valor: 'desligada' })
      }
      for (const p of s.sala.remoteParticipants.values()) {
        for (const pub of p.trackPublications.values()) {
          const t = pub.track
          const tipo = pub.source === Track.Source.Microphone ? 'áudio' : pub.source === Track.Source.ScreenShare ? 'tela' : 'vídeo'
          if (!t) {
            if (pub.kind === Track.Kind.Video) novas.push({ rotulo: `${p.name || 'Alguém'} · ${tipo} (desce)`, valor: 'não está vindo' })
            continue
          }
          let extra = ''
          if (t.kind === Track.Kind.Video) {
            const st = await (t as unknown as { getReceiverStats?: () => Promise<{ frameWidth?: number; frameHeight?: number } | undefined> })
              .getReceiverStats?.()
              .catch(() => undefined)
            if (st?.frameWidth) extra = ` · ${st.frameWidth}×${st.frameHeight}`
          }
          novas.push({ rotulo: `${p.name || 'Alguém'} · ${tipo} (desce)`, valor: `${kbps(t.currentBitrate)}${extra}` })
        }
      }
      novas.push({ rotulo: 'Economia de dados', valor: s.economia ? 'ligada (só áudio)' : 'desligada' })
      if (vivo) setLinhas(novas)
    }
    void ler()
    const r = setInterval(() => void ler(), 2000) // lê a própria conexão, não o servidor
    return () => {
      vivo = false
      clearInterval(r)
    }
  }, [s.sala, s.economia])
  return (
    <section aria-label="Dados da conexão" className="mx-2 rounded-dm bg-grafite-900 px-3 py-2 text-xs sm:mx-4">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5" data-dados-conexao>
        {linhas.map((l) => (
          <div key={l.rotulo} className="contents">
            <dt className="text-grafite-300">{l.rotulo}</dt>
            <dd className="tabular-nums">{l.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const kbps = (bps: number) => (bps > 0 ? `${Math.round(bps / 1000)} kbps` : '0 kbps')
function rotuloQualidade(q: ConnectionQuality) {
  if (q === ConnectionQuality.Excellent) return 'ótima'
  if (q === ConnectionQuality.Good) return 'boa'
  if (q === ConnectionQuality.Poor) return 'fraca'
  if (q === ConnectionQuality.Lost) return 'caindo'
  return 'medindo…'
}

// --------------------------------------------------------------------------
// A janelinha minimizada (arrastável): a chamada segue enquanto navega
// --------------------------------------------------------------------------
function Minimizada({ chamada, s }: { chamada: NaChamada; s: SalaViva }) {
  const ch = useChamadas()!
  const tempo = useCronometro(chamada.atendidaEm)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const arrasto = useRef<{ dx: number; dy: number } | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const { quadros } = useMemo(() => montarQuadros(s), [s])
  const destaque = quadros.find((q) => !q.local) ?? null
  const seloGravacao = seloGravacaoRegistrado()

  const inicio = (e: EventoPonteiro<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    const r = caixa.current?.getBoundingClientRect()
    if (!r) return
    arrasto.current = { dx: e.clientX - r.left, dy: e.clientY - r.top }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const mover = (e: EventoPonteiro<HTMLDivElement>) => {
    if (!arrasto.current || !caixa.current) return
    const w = caixa.current.offsetWidth
    const h = caixa.current.offsetHeight
    setPos({
      x: Math.min(Math.max(4, e.clientX - arrasto.current.dx), window.innerWidth - w - 4),
      y: Math.min(Math.max(4, e.clientY - arrasto.current.dy), window.innerHeight - h - 4),
    })
  }
  const soltar = () => {
    arrasto.current = null
  }

  return (
    <div
      ref={caixa}
      role="region"
      aria-label={`Chamada em andamento: ${chamada.titulo}`}
      onPointerDown={inicio}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      className={cn(
        'fixed z-[52] w-64 max-w-[calc(100vw-1.5rem)] touch-none overflow-hidden rounded-dm-lg bg-grafite-950 text-texto-inverso shadow-2xl select-none',
        // no alto, à direita: longe do balão do chat e dos botões de ação do rodapé
        !pos && 'top-16 right-3',
      )}
    >
      {destaque ? (
        <div className="h-32">
          <QuadroVideo q={destaque} grande />
        </div>
      ) : (
        <div className="flex h-20 items-center justify-center">
          <AvatarChat tipo={chamada.tipoConversa === 'particular' ? 'particular' : 'canal'} nome={chamada.titulo} foto={chamada.foto} />
        </div>
      )}
      <div className="flex items-center gap-1 px-2 py-1.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{chamada.titulo}</p>
          <p className="text-xs text-grafite-300 tabular-nums">{tempo ?? 'Chamando…'}</p>
          {/* SESSAO-85: a pergunta do navegador aberta aparece também na janelinha */}
          {s.semResposta && (s.microfone === 'esperando' || s.camera === 'esperando') && (
            <p role="status" className="text-xs font-semibold text-atencao-borda">
              Toque em Permitir, no alto da janela.
            </p>
          )}
          {s.esperandoPor.size > 0 && <p className="truncate text-xs text-grafite-200">{fraseEspera(s)}</p>}
          {seloGravacao && chamada.chamadaId !== null &&
            createElement(seloGravacao, { sala: s.sala, chamadaId: chamada.chamadaId, compacto: true })}
        </div>
        <Controle
          pequeno
          rotulo="Microfone"
          desligado={!s.sala.localParticipant.isMicrophoneEnabled}
          pressionado={s.sala.localParticipant.isMicrophoneEnabled}
          onClick={() => void s.alternarMicrofone()}
        >
          {s.sala.localParticipant.isMicrophoneEnabled ? <Mic aria-hidden className="size-5" /> : <MicOff aria-hidden className="size-5" />}
        </Controle>
        <Controle pequeno rotulo="Voltar à tela cheia" onClick={() => ch.minimizar(false)}>
          <Maximize2 aria-hidden className="size-5" />
        </Controle>
        <Controle pequeno perigo rotulo="Sair da chamada" onClick={ch.encerrar}>
          <PhoneOff aria-hidden className="size-5" />
        </Controle>
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------
// O botão redondo da chamada (alvo ≥ 44 px; 56 px na barra de baixo)
// --------------------------------------------------------------------------
function Controle({
  rotulo,
  legenda,
  onClick,
  children,
  perigo = false,
  ativo = false,
  desligado = false,
  pequeno = false,
  disabled = false,
  interruptor = false,
  pressionado,
  focarAoAbrir = false,
}: {
  rotulo: string
  legenda?: string
  onClick: () => void
  children: ReactNode
  perigo?: boolean
  ativo?: boolean
  desligado?: boolean
  pequeno?: boolean
  disabled?: boolean
  /** SESSAO-67 (auditoria): botão liga/desliga — anuncia "pressionado" (= ativo). */
  interruptor?: boolean
  /** SESSAO-67 (auditoria): o "pressionado" quando não é o mesmo que `ativo` (microfone, câmera). */
  pressionado?: boolean
  /** SESSAO-67 (auditoria): o foco vem para este botão quando a tela abre. */
  focarAoAbrir?: boolean
}) {
  const ref = useRef<HTMLButtonElement>(null)
  // SESSAO-68: no tablet do setor os botões da chamada têm 64 px (mão de galpão)
  const tablet = useChamadas()?.souTablet === true
  useEffect(() => {
    if (focarAoAbrir) ref.current?.focus()
  }, [focarAoAbrir])
  const botao = (
    <button
      ref={ref}
      type="button"
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={pressionado ?? (interruptor ? ativo : undefined)}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40',
        tablet ? 'size-16' : pequeno ? 'size-11' : 'size-14',
        perigo
          ? 'bg-danificado-forte text-white hover:brightness-110'
          : desligado
            ? 'bg-white text-grafite-950 hover:bg-grafite-200'
            : ativo
              ? 'bg-acao text-acao-texto hover:bg-acao-hover'
              : 'bg-grafite-800 text-white hover:bg-grafite-700',
      )}
    >
      {children}
    </button>
  )
  if (!legenda) return botao
  return (
    <span className={cn('flex flex-col items-center gap-1', tablet ? 'w-20' : 'w-16')}>
      {botao}
      <span aria-hidden className="text-center text-xs text-grafite-200">
        {legenda}
      </span>
    </span>
  )
}

// --------------------------------------------------------------------------
// SESSAO-68 · a chamada em espera (o dono, 02/12)
// --------------------------------------------------------------------------

/** "Ana colocou a chamada em espera" (ou "Ana e Bia colocaram…"). */
function fraseEspera(s: SalaViva): string {
  const nomes = [...s.esperandoPor].map((id) => {
    const p = s.sala.remoteParticipants.get(id)
    return p?.name || 'Alguém'
  })
  if (nomes.length === 0) return ''
  if (nomes.length === 1) return `${nomes[0]} colocou a chamada em espera`
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]} colocaram a chamada em espera`
}

function AvisoEsperaDosOutros({ s }: { s: SalaViva }) {
  if (s.esperandoPor.size === 0) return null
  return (
    <p role="status" className="mx-3 mb-2 flex items-center gap-2 rounded-dm bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto">
      <Pause aria-hidden className="size-4 shrink-0" />
      {fraseEspera(s)}
    </p>
  )
}

/** A faixa da chamada em espera: o nome, "Voltar" (troca com a ativa) e "Encerrar". */
function BarraEspera({ chamada }: { chamada: NaChamada }) {
  const ch = useChamadas()!
  return (
    <div className="pointer-events-none fixed inset-x-0 top-2 z-[59] flex justify-center px-3">
      <div
        role="region"
        aria-label={`Chamada em espera: ${chamada.titulo}`}
        className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-dm-lg bg-grafite-900 px-3 py-2 text-texto-inverso shadow-xl"
      >
        <Pause aria-hidden className="size-5 shrink-0 text-grafite-200" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{chamada.titulo}</p>
          <p className="text-xs text-grafite-300">Em espera — ninguém nela ouve você</p>
        </div>
        <Controle pequeno rotulo={`Voltar para a chamada com ${chamada.titulo}`} onClick={ch.alternar}>
          <Play aria-hidden className="size-5" />
        </Controle>
        <Controle pequeno perigo rotulo={`Encerrar a chamada em espera com ${chamada.titulo}`} onClick={ch.encerrarEspera}>
          <PhoneOff aria-hidden className="size-5" />
        </Controle>
      </div>
    </div>
  )
}
