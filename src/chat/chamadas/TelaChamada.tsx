import { createElement, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { PointerEvent as EventoPonteiro, ReactNode } from 'react'
import {
  Activity,
  BellOff,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Hand,
  Focus,
  Grid2x2,
  Keyboard,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MoreHorizontal,
  Pause,
  PhoneOff,
  Play,
  Signal,
  SignalLow,
  SmilePlus,
  Square,
  SwitchCamera,
  UserRound,
  Users,
  Video,
  VideoOff,
  Volume2,
  WifiOff,
} from 'lucide-react'
import { ConnectionQuality, RoomEvent, Track } from 'livekit-client'
import type { LocalVideoTrack, Participant, RemoteTrack, VideoTrack } from 'livekit-client'
import { useQueryClient } from '@tanstack/react-query'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { AvatarChat } from '../componentes/AvatarChat'
import { acharConversa } from '../cache'
import type { CacheConversas } from '../cache'
import { chaveConversa, chaveConversas } from '../consultas'
import { ponteChat } from '../contexto'
import type { ConversaResumo } from '../tipos'
import { useChamadas, useTela } from './contexto'
import type { NaChamada } from './contexto'
import { Controle } from './controle'
import { botaoGravarRegistrado, seloGravacaoRegistrado } from './encaixeGravacao'
import './gravacao/registrar'
import { useMeuGravador } from './gravacao/estado'
import { QUADROS_POR_PAGINA, cronometro } from './regras'
import { avisosDosAparelhos } from './avisosAparelho'
import { textoDaFalhaDaTela } from './recursos/falhaDaTela'
import type { EstadoAparelhos } from './avisosAparelho'
import type { Captura } from './captura'
import { ehAparelhoDeToque, useSala } from './sala'
import type { EstadoPermissao, SalaViva } from './sala'
import { tocar } from './som'
import { useFocoDeVolta } from '../foco'
import { AjudaChamada } from './recursos/AjudaChamada'
import { useAtalhos, useAtalhosEsperando, useAvisoNoMudo } from './recursos/atalhos'
import { PainelParticipantes, ID_PAINEL_PESSOAS } from './recursos/PainelParticipantes'
import { CamadaRabiscos } from './recursos/CamadaRabiscos'
import { PalcoTela } from './recursos/PalcoTela'
import { mudarPreferencia, usePreferencias } from './recursos/preferencias'
import { BarraReacoes, ReacoesSubindo } from './recursos/Reacoes'
import { useRecursos } from './recursos/useRecursos'
import type { RecursosVivos } from './recursos/useRecursos'
import './recursos/recursos.css'

/** O navegador deixa escolher onde sai o som (alto-falante, fone)? Chrome/Edge sim; Safari do iPhone não. */
const escolheSaida = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype

// SESSAO-72: o chat da chamada é a conversa de sempre — pedaço próprio, só baixa no clique
const ChatDaChamada = lazy(() => import('./recursos/ChatDaChamada'))
const ID_CHAT_CHAMADA = 'chamada-painel-chat'

/**
 * A chamada (SESSAO-63) — pedaço próprio, com a biblioteca do LiveKit. Tela
 * cheia escura (o vídeo aparece melhor) ou janelinha arrastável (a pessoa
 * navega pela plataforma e a chamada segue). Sair desmonta tudo: a sala
 * desconecta e as faixas de câmera e microfone param (nenhuma luz acesa).
 *
 * ↩️ SESSAO-72 (o dono, 04/12, depois do primeiro teste real):
 *  · quem apresenta NÃO vê a própria tela grande: ela vira o quadradinho
 *    "Você está apresentando" (com Parar e Ver grande) e a chamada segue na
 *    grade; e o navegador não pula para a tela compartilhada;
 *  · quem assiste vê a tela INTEIRA ajustada à área (sem rolar), com zoom e
 *    tela cheia;
 *  · dentro da chamada: chat (a conversa de sempre), reações, levantar a mão,
 *    rabiscos na tela compartilhada, o painel de pessoas (com silenciar e
 *    tirar para quem administra o grupo), fixar, Grade × Quem fala, atalhos,
 *    sons discretos e o aviso "Você está no mudo".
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

const FUNDO = 'fixed inset-0 flex flex-col bg-grafite-950 text-texto-inverso'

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
  useAtalhosEsperando()
  const aparelhos = useAparelhosDaCaptura(chamada.captura)
  const tentar = (a: 'microfone' | 'camera') => {
    chamada.captura.desejar(a, true)
    chamada.captura.pedir([a])
  }
  return (
    <div role="dialog" aria-modal="true" aria-label="Chamada" className={cn(FUNDO, 'z-[58]')}>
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

/** O que a conversa da chamada sabe na lista do chat (sem ler nada: o cache que já existe). */
function useDaConversa(eu: string, conversaId: number): ConversaResumo | undefined {
  const qc = useQueryClient()
  const ler = useCallback(
    () =>
      acharConversa(qc.getQueryData<CacheConversas>(chaveConversas(eu)), conversaId) ??
      qc.getQueryData<ConversaResumo>(chaveConversa(eu, conversaId)),
    [qc, eu, conversaId],
  )
  return useSyncExternalStore(useCallback((o: () => void) => qc.getQueryCache().subscribe(o), [qc]), ler)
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
  const notificar = useNotificacao()
  const s = useSala(conexao, {
    comCamera: chamada.comCamera,
    aoFalhar: esperando ? ch.falhouEspera : ch.falhou,
    emEspera: esperando,
    captura: chamada.captura,
  })
  const remotos = [...s.sala.remoteParticipants.values()]
  const chamando = chamada.situacao === 'tocando' && remotos.length === 0
  const avisar = useCallback((titulo: string) => notificar({ titulo, tom: 'informativo' }), [notificar])
  // SESSAO-72: os recursos passageiros (reações, mão, rabiscos) vivem enquanto a sala vive
  // (minimizar não perde a mão levantada nem os rabiscos liberados)
  const recursos = useRecursos(s.sala, {
    eu: s.sala.localParticipant.identity || ch.eu,
    avisar,
    // SESSAO-72b: silenciado pelo administrador continua no mudo (nem a permissão que chegar depois reabre)
    aoSerSilenciado: s.silenciadoPorAdministrador,
  })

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
        <Minimizada chamada={chamada} s={s} recursos={recursos} />
      ) : (
        <Cheia chamada={chamada} s={s} chamando={chamando} recursos={recursos} />
      )}
    </>
  )
}

// --------------------------------------------------------------------------
// O som dos outros: cada faixa de áudio RECEBIDA num <audio> escondido.
// SESSAO-72 (o dono: "minha voz está dando retorno no meu fone"): o MEU
// microfone nunca entra aqui — só as faixas de quem está do outro lado
// (`remoteParticipants`). Nenhum elemento que toca recebe a faixa local; o
// microfone é pedido com cancelamento de eco, supressão de ruído e ganho
// automático (sala.ts); e o "Ouvir em" troca a saída dos MESMOS elementos
// (um por faixa), nunca cria uma segunda saída. Provado em TelaChamada.test.tsx
// e na vitrine (nenhum <audio> com a faixa local). O retorno do teste de 04/12
// era o mesmo PC: a outra aba tocava a voz do dono no mesmo fone.
// --------------------------------------------------------------------------
export function AudiosRemotos({ sala: s }: { sala: SalaViva }) {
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
  return <audio ref={ref} autoPlay data-audio-remoto={faixa.sid} />
}

// --------------------------------------------------------------------------
// Quem aparece: um quadro por PESSOA (câmera ou foto/inicial) e as telas
// compartilhadas
// --------------------------------------------------------------------------
interface Quadro {
  chave: string
  pessoa: Participant
  /** null = câmera desligada (aparece a foto ou a inicial). */
  faixa: VideoTrack | null
  tela: boolean
  local: boolean
}

function montarQuadros(s: SalaViva) {
  const todos: Participant[] = [s.sala.localParticipant, ...s.sala.remoteParticipants.values()]
  const pessoas: Quadro[] = []
  const telas: Quadro[] = []
  for (const p of todos) {
    const local = p === s.sala.localParticipant
    const cam = p.getTrackPublication(Track.Source.Camera)
    const faixaCam = cam && !cam.isMuted ? ((cam.track as VideoTrack | undefined) ?? null) : null
    pessoas.push({ chave: `${p.identity}:cam`, pessoa: p, faixa: faixaCam, tela: false, local })
    const tela = p.getTrackPublication(Track.Source.ScreenShare)
    const faixaTela = tela && !tela.isMuted ? (tela.track as VideoTrack | undefined) : undefined
    if (faixaTela) telas.push({ chave: `${p.identity}:tela`, pessoa: p, faixa: faixaTela, tela: true, local })
  }
  // quem fala primeiro; depois quem tem câmera; o resto na ordem de chegada
  pessoas.sort((a, b) => Number(b.pessoa.isSpeaking) - Number(a.pessoa.isSpeaking) || Number(!!b.faixa) - Number(!!a.faixa))
  return { pessoas, telas }
}

function nomeDe(p: Participant, local: boolean) {
  return local ? 'Você' : p.name || 'Alguém'
}

function QuadroVideo({
  q,
  grande = false,
  foto,
  mao,
  fixado,
  aoFixar,
}: {
  q: Quadro
  grande?: boolean
  /** A foto de quem não está com a câmera (na particular, a da outra pessoa). */
  foto?: string | null
  /** A posição na fila das mãos (1º, 2º…). */
  mao?: number
  fixado?: boolean
  aoFixar?: () => void
}) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !q.faixa) return
    q.faixa.attach(el)
    const f = q.faixa
    return () => {
      f.detach(el)
    }
  }, [q.faixa])
  const espelho = q.local && !q.tela && q.faixa?.mediaStreamTrack?.getSettings?.().facingMode !== 'environment'
  const nome = q.tela ? `Tela de ${nomeDe(q.pessoa, q.local)}` : nomeDe(q.pessoa, q.local)
  return (
    <figure
      className={cn(
        'group relative h-full w-full overflow-hidden rounded-dm bg-grafite-900',
        q.pessoa.isSpeaking && !q.tela && 'ring-4 ring-acao',
        !grande && 'min-h-0',
      )}
      data-quadro={q.chave}
    >
      {q.faixa ? (
        <video
          ref={ref}
          muted
          playsInline
          className={cn('h-full w-full', q.tela ? 'object-contain' : 'object-cover', espelho && '-scale-x-100')}
        />
      ) : (
        // câmera desligada: a foto (quando há) ou a inicial
        <div className="flex h-full w-full items-center justify-center">
          <span className={cn('block p-2', grande ? 'scale-[2.2]' : 'scale-150')}>
            <AvatarChat nome={q.local ? 'Você' : q.pessoa.name || '?'} foto={foto ?? null} />
          </span>
        </div>
      )}
      <figcaption className="absolute bottom-1 left-1 flex max-w-[90%] items-center gap-1 truncate rounded bg-grafite-950/70 px-1.5 py-0.5 text-xs">
        {!q.pessoa.isMicrophoneEnabled && !q.tela && <MicOff aria-label="Microfone desligado" className="size-3.5 shrink-0" />}
        <span className="truncate">{nome}</span>
        <IndicadorRede q={q.pessoa.connectionQuality} />
      </figcaption>
      {mao && (
        <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 rounded-full bg-acao px-1.5 py-0.5 text-xs font-semibold text-acao-texto">
          <Hand aria-hidden className="size-3.5" />
          {mao}º<span className="sr-only"> mão levantada</span>
        </span>
      )}
      {aoFixar && (
        // a posição mora no elemento de fora: `toque-seguro` é `relative` e vencia o `absolute`
        <span className="absolute top-1 right-1">
          <button
            type="button"
            onClick={aoFixar}
            aria-pressed={fixado}
            aria-label={fixado ? `Desafixar ${nome}` : `Fixar ${nome} em destaque (só para você)`}
            className={cn(
              'toque-seguro inline-flex size-8 items-center justify-center rounded-full text-white transition focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white',
              fixado ? 'bg-acao text-acao-texto opacity-100' : 'bg-grafite-950/70 opacity-0 group-hover:opacity-100 [@media(pointer:coarse)]:opacity-100',
            )}
          >
            <Focus aria-hidden className="size-4" />
          </button>
        </span>
      )}
    </figure>
  )
}

function IndicadorRede({ q }: { q: ConnectionQuality }) {
  if (q === ConnectionQuality.Poor) return <SignalLow aria-label="rede fraca" className="size-3.5 shrink-0 text-atencao-borda" />
  if (q === ConnectionQuality.Lost) return <WifiOff aria-label="sem rede" className="size-3.5 shrink-0 text-danificado-borda" />
  return null
}

/** SESSAO-72: a própria tela compartilhada — um quadradinho, nunca a tela grande (o dono, 04/12). */
function MinhaTelaMini({
  q,
  s,
  recursos,
  aoVer,
}: {
  q: Quadro
  s: SalaViva
  recursos: RecursosVivos
  aoVer: () => void
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [proporcao, setProporcao] = useState(16 / 9)
  useEffect(() => {
    const el = ref.current
    if (!el || !q.faixa) return
    q.faixa.attach(el)
    const f = q.faixa
    const medir = () => el.videoWidth > 0 && setProporcao(el.videoWidth / el.videoHeight)
    el.addEventListener('resize', medir)
    el.addEventListener('loadedmetadata', medir)
    return () => {
      el.removeEventListener('resize', medir)
      el.removeEventListener('loadedmetadata', medir)
      f.detach(el)
    }
  }, [q.faixa])
  const liberado = recursos.liberados.has(q.pessoa.identity)
  const botao =
    'toque-seguro inline-flex h-8 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-white'
  return (
    <figure
      className="relative h-full w-full overflow-hidden rounded-dm border-2 border-acao bg-grafite-900"
      data-minha-tela
      aria-label="Você está apresentando"
    >
      {/* a caixa com a proporção do vídeo: os rabiscos que os outros fazem caem no lugar */}
      <div className="flex h-full w-full items-center justify-center">
        <div className="relative max-h-full max-w-full" style={{ aspectRatio: proporcao, height: '100%' }}>
          <video ref={ref} muted playsInline className="h-full w-full object-fill opacity-60" />
          <CamadaRabiscos quadro={recursos.quadro} de={q.pessoa.identity} desenhando={false} cor={0} aoDesenhar={recursos.desenhar} />
        </div>
      </div>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-1 text-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-grafite-950/80 px-2 py-0.5 text-xs font-semibold">
          <MonitorUp aria-hidden className="size-3.5" /> Você está apresentando
        </span>
        <span className="flex flex-wrap items-center justify-center gap-1">
          <button type="button" onClick={() => void s.alternarTela()} className={cn(botao, 'bg-danificado-forte text-white hover:brightness-110')}>
            <Square aria-hidden className="size-3 fill-current" /> Parar
          </button>
          <button type="button" onClick={aoVer} className={cn(botao, 'bg-grafite-800 text-white hover:bg-grafite-700')}>
            <Maximize2 aria-hidden className="size-3.5" /> Ver grande
          </button>
        </span>
        {liberado && <span className="rounded-full bg-grafite-950/80 px-2 py-0.5 text-[11px]">Rabiscos liberados</span>}
      </figcaption>
    </figure>
  )
}

function colunas(n: number) {
  if (n <= 1) return 'grid-cols-1'
  if (n === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (n <= 4) return 'grid-cols-2'
  if (n <= 9) return 'grid-cols-2 md:grid-cols-3'
  return 'grid-cols-3 md:grid-cols-4'
}

/**
 * O que ocupa a área da chamada. ↩️ SESSAO-72:
 *  · fixado (só para mim) > a tela de quem apresenta > (Quem fala) quem fala;
 *  · sem destaque: a GRADE de todos (câmera ou foto/inicial), 16 por página;
 *  · com destaque: o palco + a faixa dos outros embaixo;
 *  · a MINHA tela compartilhada é sempre um quadradinho (Ver grande = palco).
 */
function Area({
  chamada,
  s,
  recursos,
  fixado,
  aoFixar,
  verMinhaTela,
  aoVerMinhaTela,
  ultimoQueFalou,
}: {
  chamada: NaChamada
  s: SalaViva
  recursos: RecursosVivos
  fixado: string | null
  aoFixar: (chave: string | null) => void
  verMinhaTela: boolean
  aoVerMinhaTela: (sim: boolean) => void
  ultimoQueFalou: string | null
}) {
  const prefs = usePreferencias()
  const { pessoas, telas } = montarQuadros(s)
  const [pagina, setPagina] = useState(0)
  const ordemMao = new Map(recursos.maos.map((m, i) => [m.identidade, i + 1]))
  const minhaTela = telas.find((t) => t.local) ?? null
  const telaDeOutro = telas.find((t) => !t.local) ?? null
  const fotoDe = (q: Quadro) => (chamada.tipoConversa === 'particular' && !q.local ? chamada.foto : null)
  const fixar = (q: Quadro) => () => aoFixar(fixado === q.chave ? null : q.chave)

  const todos = [...pessoas, ...telas]
  // "Ver grande" (pedido na hora) vence o fixado; a minha tela nunca se fixa
  let destaque: Quadro | null = (verMinhaTela ? minhaTela : null) ?? todos.find((q) => q.chave === fixado) ?? null
  if (!destaque && telaDeOutro) destaque = telaDeOutro
  if (!destaque && prefs.layout === 'quem_fala' && pessoas.length > 1) {
    const remotas = pessoas.filter((q) => !q.local)
    destaque = remotas.find((q) => q.pessoa.isSpeaking) ?? remotas.find((q) => q.pessoa.identity === ultimoQueFalou) ?? remotas[0] ?? null
  }

  const quadroDaPessoa = (q: Quadro, pequeno = false) => (
    <QuadroVideo
      key={q.chave}
      q={q}
      grande={!pequeno}
      foto={fotoDe(q)}
      mao={ordemMao.get(q.pessoa.identity)}
      fixado={fixado === q.chave}
      aoFixar={fixar(q)}
    />
  )
  const miniMinha = minhaTela && destaque !== minhaTela && (
    <MinhaTelaMini key="minha-tela" q={minhaTela} s={s} recursos={recursos} aoVer={() => aoVerMinhaTela(true)} />
  )

  // ---- com destaque: o palco e a faixa embaixo
  if (destaque) {
    const resto = [...(miniMinha ? [{ chave: 'minha-tela', no: miniMinha }] : [])]
    for (const q of pessoas) if (q !== destaque) resto.push({ chave: q.chave, no: quadroDaPessoa(q, true) })
    for (const q of telas) if (q !== destaque && !q.local) resto.push({ chave: q.chave, no: quadroDaPessoa(q, true) })
    // celular deitado (pouca altura): a faixa dos outros vai para a lateral
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2 px-2 pb-2 sm:px-4 [@media(max-height:500px)]:flex-row">
        <div className="relative min-h-0 min-w-0 flex-1">
          {destaque.tela && destaque.faixa ? (
            <PalcoTela
              faixa={destaque.faixa}
              de={destaque.pessoa.identity}
              nome={nomeDe(destaque.pessoa, destaque.local)}
              souEu={destaque.local}
              recursos={recursos}
              eu={s.sala.localParticipant.identity}
              fixado={fixado === destaque.chave}
              aoFixar={fixar(destaque)}
              aoVoltar={destaque.local ? () => aoVerMinhaTela(false) : undefined}
            />
          ) : (
            quadroDaPessoa(destaque)
          )}
        </div>
        {resto.length > 0 && (
          <ul
            aria-label="Outras pessoas na chamada"
            className="flex h-24 shrink-0 gap-2 overflow-x-auto sm:h-28 [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:w-32 [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:overflow-x-hidden [@media(max-height:500px)]:overflow-y-auto"
          >
            {resto.map((r) => (
              <li key={r.chave} className="aspect-video h-full shrink-0 [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:w-full">
                {r.no}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  // ---- 1:1 sem destaque: o outro na tela toda, eu no cantinho
  if (pessoas.length === 2 && !miniMinha) {
    const outro = pessoas.find((q) => !q.local)!
    const eu = pessoas.find((q) => q.local)!
    return (
      <div className="relative min-h-0 flex-1 px-2 pb-2 sm:px-4">
        {quadroDaPessoa(outro)}
        <div className="absolute right-4 bottom-4 aspect-video w-28 sm:right-6 sm:w-44">{quadroDaPessoa(eu, true)}</div>
      </div>
    )
  }

  // ---- a grade (16 por página)
  const itens: Array<{ chave: string; no: ReactNode }> = [
    ...(miniMinha ? [{ chave: 'minha-tela', no: miniMinha }] : []),
    ...pessoas.map((q) => ({ chave: q.chave, no: quadroDaPessoa(q, pessoas.length > 4) })),
  ]
  const paginas = Math.max(1, Math.ceil(itens.length / QUADROS_POR_PAGINA))
  const p = Math.min(pagina, paginas - 1)
  const visiveis = itens.slice(p * QUADROS_POR_PAGINA, (p + 1) * QUADROS_POR_PAGINA)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 px-2 pb-2 sm:px-4">
      <ul
        aria-label="Pessoas na chamada"
        className={cn('grid min-h-0 flex-1 auto-rows-fr gap-2', colunas(visiveis.length))}
      >
        {visiveis.map((i) => (
          <li key={i.chave} className="min-h-0">
            {i.no}
          </li>
        ))}
      </ul>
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
    </div>
  )
}

// --------------------------------------------------------------------------
// A tela cheia
// --------------------------------------------------------------------------
/**
 * SESSAO-72b: o tempo da chamada é uma peça PEQUENA, separada — o segundo
 * redesenha só este texto, nunca a chamada inteira (com o chat junto: o chat
 * da chamada perdia letras — a revisão 3 da 72).
 */
export function Cronometro({ desde, senao }: { desde: number | null; senao: string }) {
  const tempo = useCronometro(desde)
  return <>{tempo ?? senao}</>
}

function useCronometro(desde: number | null) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (desde === null) return
    const r = setInterval(() => setAgora(Date.now()), 1000) // relógio da TELA, não busca dado
    return () => clearInterval(r)
  }, [desde])
  return desde === null ? null : cronometro(agora - desde)
}

type Painel = 'chat' | 'pessoas' | null

function Cheia({
  chamada,
  s,
  chamando,
  recursos,
}: {
  chamada: NaChamada
  s: SalaViva
  chamando: boolean
  recursos: RecursosVivos
}) {
  const ch = useChamadas()!
  const notificar = useNotificacao()
  const prefs = usePreferencias()
  const [painelDados, setPainelDados] = useState(false)
  const [painel, setPainel] = useState<Painel>(null)
  // SESSAO-72b: estável — o chat da chamada (memo) não se redesenha com a chamada
  const fecharPainel = useCallback(() => setPainel(null), [])
  const [fixado, setFixado] = useState<string | null>(null)
  const [verMinhaTela, setVerMinhaTela] = useState(false)
  const [reagindo, setReagindo] = useState(false)
  const [emojisAbertos, setEmojisAbertos] = useState(false)
  const [mais, setMais] = useState(false)
  const [ajuda, setAjuda] = useState(false)
  const [ultimoQueFalou, setUltimoQueFalou] = useState<string | null>(null)
  const botaoGravar = botaoGravarRegistrado()
  const seloGravacao = seloGravacaoRegistrado()
  const meuGravador = useMeuGravador()
  // gravando (ou terminando de enviar): o "Parar" sai do "Mais" e vai para a barra
  // (enquanto abre, o botão fica onde a janela "Gravar" foi aberta — o erro aparece nela)
  const gravandoAqui =
    meuGravador.chamadaId === chamada.chamadaId && (meuGravador.fase === 'gravando' || meuGravador.fase === 'terminando')
  const lp = s.sala.localParticipant
  const microfoneLigado = lp.isMicrophoneEnabled
  // SESSAO-72b: "Você está no mudo" só para quem TEM o microfone e o desligou — sem
  // permissão ou sem aparelho, o aviso certo é o dos aparelhos (o da 85)
  const noMudo = useAvisoNoMudo(s.sala, microfoneLigado) && s.microfone === 'desligado'
  // SESSAO-72b: Espaço ou o atalho com a pergunta do navegador aberta → "Esperando você permitir"
  const [lembrarPermissao, setLembrarPermissao] = useState(false)
  if (lembrarPermissao && s.microfone !== 'esperando') setLembrarPermissao(false)
  const resumo = useDaConversa(ch.eu, chamada.conversaId)
  const administra = chamada.tipoConversa !== 'particular' && resumo?.administra === true
  const temChat = Boolean(ponteChat.v) && !ch.souTablet
  const naoLidas = painel === 'chat' ? 0 : (resumo?.nao_lidas ?? 0)
  const compartilhando = lp.isScreenShareEnabled
  const podeTela = !ehAparelhoDeToque() && typeof navigator.mediaDevices?.getDisplayMedia === 'function'

  // "Quem fala": guarda quem falou por último (o destaque não pisca no silêncio)
  useEffect(() => {
    const aoFalar = (falando: Participant[]) => {
      const outro = falando.find((p) => p !== s.sala.localParticipant)
      if (outro) setUltimoQueFalou(outro.identity)
    }
    s.sala.on(RoomEvent.ActiveSpeakersChanged, aoFalar)
    return () => {
      s.sala.off(RoomEvent.ActiveSpeakersChanged, aoFalar)
    }
  }, [s.sala])
  // parou de compartilhar (por qualquer caminho): a visão grande da própria tela
  // fecha DE VEZ — a próxima apresentação começa no quadradinho
  if (verMinhaTela && !compartilhando) setVerMinhaTela(false)
  const fecharReacoes = () => {
    setReagindo(false)
    setEmojisAbertos(false)
  }

  const situacao =
    s.estado === 'reconectando'
      ? 'Rede instável: reconectando…'
      : s.estado === 'conectando'
        ? 'Conectando…'
        : chamando
          ? chamada.souQuemLigou
            ? 'Chamando…'
            : 'Esperando os outros entrarem…'
          : null
  // o tempo corre numa peça própria (o segundo não redesenha a chamada)
  const textoSituacao = situacao ?? <Cronometro desde={chamada.atendidaEm} senao="Na chamada" />

  // começou a gravar pelo "Mais": o menu fecha (o "Parar" está na barra)
  const [estavaGravando, setEstavaGravando] = useState(gravandoAqui)
  if (estavaGravando !== gravandoAqui) {
    setEstavaGravando(gravandoAqui)
    if (gravandoAqui) setMais(false)
  }
  const alternarPainel = (p: Exclude<Painel, null>) => setPainel((atual) => (atual === p ? null : p))
  const moderar = useCallback(
    async (acao: 'silenciar' | 'remover' | 'silenciar_todos', alvo?: Participant) => {
      // "silenciar todos": o recado vai a TODOS (SESSAO-72b: quem ainda nem permitiu o
      // microfone também fica no mudo); o aviso na tela só aparece para quem estava
      // com o microfone ligado ou ia ligar — quem decide é o aparelho de cada um
      const todos = [...s.sala.remoteParticipants.values()].map((p) => p.identity)
      try {
        await ch.moderar(acao, alvo?.identity)
        const meuNome = lp.name || 'O administrador'
        if (acao === 'silenciar' && alvo) {
          recursos.mandar({ t: 'moderacao', acao: 'silenciou', por: meuNome }, [alvo.identity])
          notificar({ titulo: `${alvo.name || 'A pessoa'} foi silenciada.`, tom: 'informativo' })
        } else if (acao === 'silenciar_todos') {
          if (todos.length > 0) recursos.mandar({ t: 'moderacao', acao: 'silenciou', por: meuNome }, todos)
          notificar({ titulo: 'Todos foram silenciados.', tom: 'informativo' })
        } else if (alvo) {
          notificar({ titulo: `${alvo.name || 'A pessoa'} saiu da chamada (continua no grupo).`, tom: 'informativo' })
        }
      } catch (e) {
        notificar({ titulo: e instanceof Error ? e.message : 'Não deu para fazer isso agora.', tom: 'danificado' })
      }
    },
    [ch, lp, s.sala, recursos, notificar],
  )

  // Espaço segurado: fala enquanto segura (o microfone volta ao mudo ao soltar)
  useAtalhos(true, {
    microfone: () => {
      if (s.microfone === 'esperando') setLembrarPermissao(true)
      void s.alternarMicrofone()
    },
    camera: () => void s.alternarCamera(),
    mao: () => recursos.levantarMao(!recursos.minhaMao),
    chat: () => temChat && alternarPainel('chat'),
    ajuda: () => setAjuda(true),
    microfoneLigado: s.microfoneVaiFicar,
    falarSegurando: (sim) => {
      if (sim && s.microfone === 'esperando') setLembrarPermissao(true)
      void s.definirMicrofone(sim)
    },
  })

  const painelAberto = painel !== null
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chamada: ${chamada.titulo}`}
      // SESSAO-68: a faixa da chamada em espera fica por cima, no alto.
      // SESSAO-72: com o chat aberto, a chamada desce para baixo das janelas do
      // chat (encaminhar, enquete…) — elas abrem por cima dela
      className={cn(FUNDO, painel === 'chat' || emojisAbertos ? 'z-[45]' : 'z-[58]', ch.emEspera && 'pt-16')}
    >
      <header className="flex flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap sm:px-4 [@media(max-height:500px)]:py-1">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{chamada.titulo}</p>
          <p className="flex items-center gap-1.5 text-sm text-grafite-300" aria-live="polite">
            {chamada.video ? <Video aria-hidden className="size-4" /> : <Mic aria-hidden className="size-4" />}
            <span className="tabular-nums">{textoSituacao}</span>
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
        <Controle pequeno rotulo="Minimizar a chamada" onClick={() => ch.minimizar(true)}>
          <Minimize2 aria-hidden className="size-5" />
        </Controle>
      </header>

      <Avisos s={s} />
      <AvisoEsperaDosOutros s={s} />
      {noMudo && (
        <p role="status" className="mx-2 mb-1 flex items-center gap-2 rounded-dm bg-grafite-800 px-3 py-2 text-sm sm:mx-4">
          <MicOff aria-hidden className="size-4 shrink-0 text-danificado-borda" />
          Você está no mudo. Toque no microfone{!ehAparelhoDeToque() && ' (ou segure Espaço)'} para falar.
        </p>
      )}
      {lembrarPermissao && s.microfone === 'esperando' && (
        <p role="status" className="mx-2 mb-1 flex items-center gap-2 rounded-dm bg-atencao-fundo px-3 py-2 text-sm font-semibold text-atencao-texto sm:mx-4">
          <MicOff aria-hidden className="size-4 shrink-0" />
          Esperando você permitir o microfone. Toque em Permitir, no alto da janela.
        </p>
      )}
      {painelDados && <PainelDados s={s} />}

      <div className="relative flex min-h-0 flex-1">
        <div className={cn('relative flex min-h-0 min-w-0 flex-1 flex-col', painelAberto && 'max-sm:hidden')}>
          {chamando ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <span className="relative">
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-grafite-500/40" />
                <AvatarGrande chamada={chamada} />
              </span>
              <p className="text-xl font-semibold">{chamada.titulo}</p>
              <p className="text-sm text-grafite-300">{textoSituacao}</p>
              <PreviaPropria s={s} />
            </div>
          ) : (
            <Area
              chamada={chamada}
              s={s}
              recursos={recursos}
              fixado={fixado}
              aoFixar={setFixado}
              verMinhaTela={verMinhaTela}
              aoVerMinhaTela={setVerMinhaTela}
              ultimoQueFalou={ultimoQueFalou}
            />
          )}
          <ReacoesSubindo reacoes={recursos.reacoes} />
        </div>
        {painelAberto && (
          <aside className="flex min-h-0 w-full shrink-0 flex-col overflow-hidden border-grafite-700 sm:w-80 sm:border-l lg:w-96">
            {painel === 'pessoas' ? (
              <PainelParticipantes
                s={s}
                recursos={recursos}
                administra={administra}
                fixado={fixado?.endsWith(':cam') ? fixado.slice(0, -4) : null}
                aoFixar={(id) => setFixado(id ? `${id}:cam` : null)}
                moderar={moderar}
                aoFechar={fecharPainel}
              />
            ) : (
              <Suspense fallback={<p className="p-6 text-center text-sm text-grafite-300">Abrindo o chat…</p>}>
                <ChatDaChamada conversaId={chamada.conversaId} aoFechar={fecharPainel} />
              </Suspense>
            )}
          </aside>
        )}
      </div>

      <nav aria-label="Controles da chamada" className="relative flex flex-wrap items-start justify-center gap-3 px-2 pt-2 pb-5 sm:gap-4 sm:pb-6 [@media(max-height:500px)]:pt-1 [@media(max-height:500px)]:pb-2">
        {/* SESSAO-67 (auditoria): interruptores com nome fixo + "pressionado" (ligado) */}
        <Controle
          rotulo={s.microfone === 'esperando' ? 'Microfone: esperando você permitir' : 'Microfone'}
          legenda={s.microfone === 'esperando' ? 'Esperando você permitir' : 'Microfone'}
          desligado={!microfoneLigado}
          pressionado={microfoneLigado}
          onClick={() => void s.alternarMicrofone()}
        >
          {microfoneLigado ? <Mic aria-hidden className="size-6" /> : <MicOff aria-hidden className="size-6" />}
        </Controle>
        <Controle
          rotulo={s.camera === 'esperando' ? 'Câmera: esperando você permitir' : 'Câmera'}
          legenda={s.camera === 'esperando' ? 'Esperando você permitir' : 'Câmera'}
          desligado={!lp.isCameraEnabled}
          pressionado={lp.isCameraEnabled}
          onClick={() => void s.alternarCamera()}
        >
          {lp.isCameraEnabled ? <Video aria-hidden className="size-6" /> : <VideoOff aria-hidden className="size-6" />}
        </Controle>
        {podeTela && (
          <span className="hidden sm:contents">
            <Controle
              rotulo={compartilhando ? 'Parar de mostrar a minha tela' : 'Mostrar a minha tela'}
              legenda="Tela"
              ativo={compartilhando}
              interruptor
              onClick={() => void s.alternarTela()}
            >
              <MonitorUp aria-hidden className="size-6" />
            </Controle>
          </span>
        )}
        <span className="hidden sm:contents" data-abre-reacoes>
          <Controle
            rotulo="Reagir"
            legenda="Reagir"
            ativo={reagindo}
            expandido={reagindo}
            onClick={() => (reagindo ? fecharReacoes() : setReagindo(true))}
          >
            <SmilePlus aria-hidden className="size-6" />
          </Controle>
        </span>
        <Controle
          rotulo={recursos.minhaMao ? 'Abaixar a mão' : 'Levantar a mão'}
          legenda="Mão"
          ativo={recursos.minhaMao}
          interruptor
          onClick={() => recursos.levantarMao(!recursos.minhaMao)}
        >
          <Hand aria-hidden className="size-6" />
        </Controle>
        {botaoGravar && chamada.chamadaId !== null && gravandoAqui && (
          // gravando: o "Parar gravação" fica sempre à mão
          createElement(botaoGravar, { sala: s.sala, chamadaId: chamada.chamadaId, conversaId: chamada.conversaId })
        )}
        {temChat && (
          <Controle
            rotulo="Chat da chamada"
            legenda="Chat"
            ativo={painel === 'chat'}
            expandido={painel === 'chat'}
            controla={ID_CHAT_CHAMADA}
            selo={naoLidas}
            onClick={() => alternarPainel('chat')}
          >
            <MessageSquare aria-hidden className="size-6" />
          </Controle>
        )}
        <span className="hidden sm:contents">
          <Controle
            rotulo="Pessoas na chamada"
            legenda="Pessoas"
            ativo={painel === 'pessoas'}
            expandido={painel === 'pessoas'}
            controla={ID_PAINEL_PESSOAS}
            selo={recursos.maos.length || undefined}
            onClick={() => alternarPainel('pessoas')}
          >
            <Users aria-hidden className="size-6" />
          </Controle>
        </span>
        <span className="relative">
          <Controle rotulo="Mais opções" legenda="Mais" ativo={mais} expandido={mais} onClick={() => setMais((v) => !v)}>
            <MoreHorizontal aria-hidden className="size-6" />
          </Controle>
        </span>
        <Controle
          rotulo={chamando && chamada.souQuemLigou ? 'Cancelar a chamada' : 'Sair da chamada'}
          legenda={chamando && chamada.souQuemLigou ? 'Cancelar' : 'Sair'}
          perigo
          focarAoAbrir
          onClick={ch.encerrar}
        >
          <PhoneOff aria-hidden className="size-6" />
        </Controle>

        {/* a barra de reações (uma só: no celular ela abre pelo "Mais") */}
        {reagindo && (
          <span className="absolute bottom-full left-1/2">
            <BarraReacoes eu={ch.eu} aoReagir={recursos.reagir} aoFechar={fecharReacoes} aoAbrirTodos={setEmojisAbertos} />
          </span>
        )}
        {mais && (
          <MenuMais aoFechar={() => setMais(false)}>
            <span className="contents sm:hidden">
              <Controle legendaSempre rotulo="Reagir" legenda="Reagir" onClick={() => { setMais(false); setReagindo(true) }}>
                <SmilePlus aria-hidden className="size-6" />
              </Controle>
              <Controle
                legendaSempre
                rotulo="Pessoas na chamada"
                legenda="Pessoas"
                selo={recursos.maos.length || undefined}
                onClick={() => { setMais(false); alternarPainel('pessoas') }}
              >
                <Users aria-hidden className="size-6" />
              </Controle>
            </span>
            {lp.isCameraEnabled && s.cameras.length > 1 && (
              <Controle legendaSempre rotulo="Trocar de câmera" legenda="Virar câmera" onClick={() => void s.trocarCamera()}>
                <SwitchCamera aria-hidden className="size-6" />
              </Controle>
            )}
            {botaoGravar && chamada.chamadaId !== null && !gravandoAqui && (
              <span className="flex w-20 justify-center">
                {createElement(botaoGravar, { sala: s.sala, chamadaId: chamada.chamadaId, conversaId: chamada.conversaId })}
              </span>
            )}
            <Controle
              legendaSempre
              rotulo={prefs.layout === 'grade' ? 'Mudar para Quem fala' : 'Mudar para Grade'}
              legenda={prefs.layout === 'grade' ? 'Quem fala' : 'Grade'}
              onClick={() => mudarPreferencia('layout', prefs.layout === 'grade' ? 'quem_fala' : 'grade')}
            >
              {prefs.layout === 'grade' ? <UserRound aria-hidden className="size-6" /> : <Grid2x2 aria-hidden className="size-6" />}
            </Controle>
            <Controle
              legendaSempre
              rotulo="Economia de dados (só áudio)"
              legenda="Economia"
              ativo={s.economia}
              interruptor
              onClick={() => s.definirEconomia(!s.economia)}
            >
              <WifiOff aria-hidden className="size-6" />
            </Controle>
            {escolheSaida() && s.saidas.length > 1 && <EscolherSaida s={s} />}
            <Controle
              legendaSempre
              rotulo="Sons da chamada (alguém entra, sai ou levanta a mão)"
              legenda={prefs.sons ? 'Sons ligados' : 'Sons desligados'}
              ativo={prefs.sons}
              interruptor
              onClick={() => mudarPreferencia('sons', !prefs.sons)}
            >
              {prefs.sons ? <BellRing aria-hidden className="size-6" /> : <BellOff aria-hidden className="size-6" />}
            </Controle>
            <Controle
              legendaSempre
              rotulo="Abaixar a mão sozinha quando eu falar"
              legenda="Mão abaixa ao falar"
              ativo={prefs.abaixarAoFalar}
              interruptor
              onClick={() => mudarPreferencia('abaixarAoFalar', !prefs.abaixarAoFalar)}
            >
              <Hand aria-hidden className="size-6" />
            </Controle>
            <Controle legendaSempre rotulo="Dados da conexão" legenda="Conexão" ativo={painelDados} interruptor onClick={() => setPainelDados((v) => !v)}>
              <Activity aria-hidden className="size-6" />
            </Controle>
            <Controle legendaSempre rotulo="Atalhos e ajuda" legenda="Atalhos e ajuda" onClick={() => { setMais(false); setAjuda(true) }}>
              <Keyboard aria-hidden className="size-6" />
            </Controle>
          </MenuMais>
        )}
      </nav>
      {ajuda && <AjudaChamada aoFechar={() => setAjuda(false)} />}
    </div>
  )
}

/** SESSAO-72: o menu "Mais" (uma grade de botões redondos; Esc ou toque fora fecha). */
function MenuMais({ children, aoFechar }: { children: ReactNode; aoFechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fora = (e: PointerEvent) => {
      const alvo = e.target as HTMLElement
      // uma janela aberta a partir do menu (ex.: "Gravar esta chamada?") não fecha o menu
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      if (!caixa.current?.contains(alvo) && !alvo.closest?.('[aria-label="Mais opções"]')) aoFechar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"][data-state="open"]')) {
        e.preventDefault()
        aoFechar()
      }
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aoFechar])
  return (
    <div
      ref={caixa}
      role="group"
      aria-label="Mais opções da chamada"
      className="absolute right-2 bottom-full z-20 mb-2 grid max-h-[60dvh] w-[min(22rem,calc(100vw-1rem))] grid-cols-3 gap-x-1 gap-y-3 overflow-y-auto rounded-dm-lg bg-grafite-900 p-3 shadow-2xl sm:grid-cols-4 sm:right-4"
    >
      {children}
    </div>
  )
}

function PreviaPropria({ s }: { s: SalaViva }) {
  const pub = s.sala.localParticipant.getTrackPublication(Track.Source.Camera)
  const faixa = pub?.track as VideoTrack | undefined
  if (!faixa || pub?.isMuted) return null
  return (
    <div className="mt-2 aspect-video w-40 sm:w-56">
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
  if (s.falhaTela) {
    // SESSAO-72b (Frente 4): o Mac sem "Gravação de Tela" (antes: nada aparecia)
    avisos.push(
      <span key="tela">
        {textoDaFalhaDaTela(s.falhaTela)}{' '}
        <button type="button" className={LINK_DO_AVISO} onClick={s.fecharFalhaTela}>
          Fechar
        </button>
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
function Minimizada({ chamada, s, recursos }: { chamada: NaChamada; s: SalaViva; recursos: RecursosVivos }) {
  const ch = useChamadas()!
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const arrasto = useRef<{ dx: number; dy: number } | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const { pessoas, telas } = useMemo(() => montarQuadros(s), [s])
  // a tela de outra pessoa primeiro; depois quem tem câmera (nunca a minha própria tela)
  const destaque = telas.find((q) => !q.local) ?? pessoas.find((q) => !q.local && q.faixa) ?? null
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
          <p className="text-xs text-grafite-300 tabular-nums"><Cronometro desde={chamada.atendidaEm} senao="Chamando…" /></p>
          {/* SESSAO-85: a pergunta do navegador aberta aparece também na janelinha */}
          {s.semResposta && (s.microfone === 'esperando' || s.camera === 'esperando') && (
            <p role="status" className="text-xs font-semibold text-atencao-borda">
              Toque em Permitir, no alto da janela.
            </p>
          )}
          {s.esperandoPor.size > 0 && <p className="truncate text-xs text-grafite-200">{fraseEspera(s)}</p>}
          {s.sala.localParticipant.isScreenShareEnabled && <p className="truncate text-xs text-acao">Você está apresentando</p>}
          {recursos.maos.length > 0 && (
            <p className="truncate text-xs text-grafite-200">
              ✋ {recursos.maos.length === 1 ? `${recursos.maos[0].nome} levantou a mão` : `${recursos.maos.length} mãos levantadas`}
            </p>
          )}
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
      <ReacoesSubindo reacoes={recursos.reacoes} />
    </div>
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
