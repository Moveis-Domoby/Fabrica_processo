import { RoomEvent } from 'livekit-client'
import type { RemoteParticipant, Room } from 'livekit-client'
import { criarCompositor } from './compositor'
import type { Compositor } from './compositor'
import { EnvioRetomavel } from './envioRetomavel'
import { algumaCameraLigada, anunciarNaSala, atualizarGravador, definirAtiva, estadoDoGravador } from './estado'
import type { MensagemSala } from './estado'
import { criarMisturador, criarSilencioVivo } from './misturador'
import type { Misturador } from './misturador'
import {
  AUDIO_BITS,
  MSG_ENVIO_FALHOU,
  MSG_GRAVADOR_FALHOU,
  PARTE_DIRETO,
  PARTE_MINIMA,
  PARTE_PELO_SERVIDOR,
  VIDEO_BITS,
  formatosAceitos,
  porqueNaoGrava,
} from './regras'
import type { FormatoEscolhido } from './regras'
import { ErroDaFuncao, servicoGravacao } from './servico'

/**
 * O GRAVADOR (SESSAO-64) — pedaço próprio, só baixa ao tocar "Gravar".
 *
 * Grava NO NAVEGADOR de quem apertou (MediaRecorder): o áudio de todos
 * misturado e, na chamada de vídeo, a grade composta num canvas. A cada
 * segundo o gravador entrega um pedaço; o envio retomável junta em partes de
 * 8 MB e manda DIRETO ao Google Drive durante a chamada (nada passa pela
 * Supabase). Parar (ou sair da chamada) = termina de enviar; o n8n arruma a
 * pasta, compartilha e manda o e-mail.
 *
 * Uma gravação por aba. Vive fora do React: minimizar a chamada não para nada;
 * sair da chamada para o gravador e o envio continua até o fim (com o "sair
 * mesmo?" do navegador se a pessoa tentar fechar a aba antes).
 */
export type Avisar = (
  titulo: string,
  tom?: 'informativo' | 'perfeito' | 'atencao' | 'danificado',
) => void

export interface OpcoesGravacao {
  sala: Room
  chamadaId: number
  video: boolean
  destino: string
  eu: string
  avisar: Avisar
}

/** Fábricas trocáveis (os testes usam falsos: o jsdom não tem áudio nem canvas). */
export interface Fabricas {
  misturador: (sala: Room) => Misturador
  compositor: (sala: Room, eu: string) => Compositor
  gravador: (fluxo: MediaStream, opcoes: MediaRecorderOptions) => MediaRecorder
  esperar: (ms: number) => Promise<void>
  /** O formato que grava DE VERDADE neste aparelho (testado uma vez). */
  formato: (video: boolean) => Promise<FormatoEscolhido | null>
}

/**
 * O navegador às vezes DIZ que grava um formato e falha ao começar (ex.: o
 * Chromium sem o codificador H.264 aceita "MP4 com H.264" e dá erro no 1º
 * quadro). Antes de gravar, um teste de ~0,4 s num canvas e num silêncio, sem
 * câmera nem microfone, acha o primeiro formato que grava mesmo. Fica guardado
 * para a página inteira (o teste roda uma vez).
 */
// SESSAO-72: guarda a PROMESSA (a janela pré-aquece e o "Começar" espera o mesmo teste)
const testados = new Map<boolean, Promise<FormatoEscolhido | null>>()
function formatoTestado(video: boolean): Promise<FormatoEscolhido | null> {
  let p = testados.get(video)
  if (!p) {
    p = testarFormato(video)
    testados.set(video, p)
  }
  return p
}
async function testarFormato(video: boolean): Promise<FormatoEscolhido | null> {
  const ctx = new AudioContext()
  const silencio = ctx.createMediaStreamDestination()
  const pararSilencio = criarSilencioVivo(ctx, silencio)
  void ctx.resume().catch(() => undefined)
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 720
  const g = canvas.getContext('2d')
  const fluxoVideo = video ? canvas.captureStream(24) : null
  const relogio = setInterval(() => g?.fillRect(Math.random() * 100, 0, 8, 8), 40) // o teste precisa de quadros novos
  let achado: FormatoEscolhido | null = null
  try {
    for (const f of formatosAceitos(video)) {
      const ok = await new Promise<boolean>((pronto) => {
        let bytes = 0
        let rec: MediaRecorder
        try {
          rec = new MediaRecorder(
            new MediaStream([
              ...(fluxoVideo?.getVideoTracks() ?? []),
              ...silencio.stream.getAudioTracks(),
            ]),
            {
              mimeType: f.mime,
              ...(video ? { videoBitsPerSecond: VIDEO_BITS } : {}),
              audioBitsPerSecond: AUDIO_BITS,
            },
          )
        } catch {
          return pronto(false)
        }
        const fim = setTimeout(() => {
          try {
            if (rec.state !== 'inactive') rec.stop()
          } catch {
            /* já parou */
          }
        }, 400)
        // trava de segurança: gravador que nem para nem dá erro conta como falha
        const limite = setTimeout(() => pronto(false), 2000)
        rec.ondataavailable = (e) => (bytes += e.data.size)
        rec.onerror = () => {
          clearTimeout(fim)
          clearTimeout(limite)
          pronto(false)
        }
        rec.onstop = () => {
          clearTimeout(limite)
          pronto(bytes > 0)
        }
        rec.start(100)
      })
      if (ok) {
        achado = f
        break
      }
    }
  } finally {
    clearInterval(relogio)
    pararSilencio()
    for (const t of [...(fluxoVideo?.getTracks() ?? []), ...silencio.stream.getTracks()]) t.stop()
    canvas.width = 0
    void ctx.close().catch(() => undefined)
  }
  return achado
}

/**
 * SESSAO-72: o teste do formato roda quando a janela "Gravar esta chamada?"
 * abre — no "Começar", o gravador já sabe o formato e liga na hora.
 */
export function prepararFormato(video: boolean) {
  void fabricas.formato(video).catch(() => undefined)
}

// SESSAO-72: estas moram aqui (e não nas regras) para não pesar no pacote
// inicial — as regras da gravação também servem à tela de Configurações.
/**
 * O MÍNIMO que sobe por vez durante a gravação (o envio andava só a cada 8 MB:
 * numa chamada de voz isso é ~11 min — no teste do dono, "enviado 0 kB" com
 * 1:08 gravado). Voz: 256 kB (~43 s); vídeo: 1 MB (~11 s).
 */
export const PARTE_MINIMA_VIDEO = 4 * PARTE_MINIMA
/** A câmera ligou no meio de uma gravação só de áudio. */
export const MSG_CAMERA_NO_MEIO =
  'Uma câmera ligou: a gravação continua só com áudio. Para gravar o vídeo, pare e grave de novo.'

const fabricasReais: Fabricas = {
  misturador: criarMisturador,
  compositor: criarCompositor,
  gravador: (fluxo, opcoes) => new MediaRecorder(fluxo, opcoes),
  esperar: (ms) => new Promise((r) => setTimeout(r, ms)),
  formato: formatoTestado,
}
let fabricas = fabricasReais
export function trocarFabricas(f: Partial<Fabricas> | null) {
  fabricas = f ? { ...fabricasReais, ...f } : fabricasReais
}

interface Sessao {
  o: OpcoesGravacao
  gravacaoId: number
  sessao: string
  destino: string
  porNome: string
  inicio: number
  mix: Misturador
  comp: Compositor | null
  rec: MediaRecorder
  envio: EnvioRetomavel
  parando: boolean
  encerrada: boolean
  soltarOuvintes: () => void
}

let atual: Sessao | null = null

const antesDeFechar = (e: BeforeUnloadEvent) => {
  // só enquanto grava ou termina de enviar: o navegador pergunta "sair mesmo?"
  e.preventDefault()
  e.returnValue = ''
}

function soltarMidia(s: Sessao) {
  s.mix.soltar()
  s.comp?.soltar()
}

function encerrar(s: Sessao) {
  if (s.encerrada) return
  s.encerrada = true
  s.soltarOuvintes()
  if (atual === s) atual = null
  atualizarGravador(null)
}

export async function comecarGravacao(o: OpcoesGravacao): Promise<void> {
  if (atual || estadoDoGravador().fase !== 'ocioso') throw new Error('Você já está gravando.')
  const clique = Date.now()
  atualizarGravador({ fase: 'abrindo', chamadaId: o.chamadaId })
  const fmt = await fabricas.formato(o.video)
  if (!fmt) {
    atualizarGravador(null)
    throw new Error(
      porqueNaoGrava(o.video) ??
        'Este navegador não consegue gravar chamadas. Use o Chrome ou o Edge (no computador ou no Android).',
    )
  }
  const servico = servicoGravacao()

  // SESSAO-72 (o dono, 04/12: a gravação começava ~5 s depois do clique — o
  // tempo do n8n abrir a sessão no Drive): o gravador COMEÇA AQUI, na hora; o
  // que ele entrega fica guardado até a sessão abrir e sobe junto, na ordem.
  // Todos na chamada são avisados JÁ (um número provisório; o de verdade troca
  // por cima sem um segundo aviso).
  let mix: Misturador | null = null
  let comp: Compositor | null = null
  let rec: MediaRecorder
  try {
    mix = fabricas.misturador(o.sala)
    comp = o.video ? fabricas.compositor(o.sala, o.eu) : null
    rec = fabricas.gravador(new MediaStream([...(comp ? [comp.faixa] : []), mix.faixa]), {
      mimeType: fmt.mime,
      audioBitsPerSecond: AUDIO_BITS,
      ...(o.video ? { videoBitsPerSecond: VIDEO_BITS } : {}),
    })
  } catch {
    mix?.soltar()
    comp?.soltar()
    atualizarGravador(null)
    throw new Error(MSG_GRAVADOR_FALHOU)
  }
  const guardados: Blob[] = []
  let envio: EnvioRetomavel | null = null
  let falhouCedo = false
  rec.ondataavailable = (e: BlobEvent) => {
    if (!e.data || e.data.size === 0) return
    if (envio) envio.acrescentar(e.data)
    else guardados.push(e.data)
  }
  rec.onerror = () => {
    falhouCedo = true
  }
  rec.start(1000)
  const comecouEm = Date.now()
  const provisorio = -o.chamadaId
  const meuNome = o.sala.localParticipant.name || 'Alguém'
  anunciarNaSala(o.sala, { acao: 'comecou', gravacao_id: provisorio, por: o.eu, por_nome: meuNome, video: o.video })
  definirAtiva(o.chamadaId, { gravacaoId: provisorio, por: o.eu, porNome: meuNome, video: o.video })

  const desistir = (motivo: Error): never => {
    try {
      if (rec.state !== 'inactive') rec.stop()
    } catch {
      /* já parou */
    }
    mix?.soltar()
    comp?.soltar()
    guardados.length = 0
    if (o.sala.state !== 'disconnected')
      anunciarNaSala(o.sala, { acao: 'parou', gravacao_id: provisorio, por: o.eu, por_nome: meuNome, video: o.video })
    definirAtiva(o.chamadaId, null)
    atualizarGravador(null)
    throw motivo
  }

  let r: Awaited<ReturnType<typeof servico.iniciar>>
  try {
    r = await servico.iniciar({
      chamada_id: o.chamadaId,
      destino: o.destino,
      formato: fmt.formato,
      video: o.video,
    })
  } catch (e) {
    return desistir(e instanceof Error ? e : new Error(MSG_GRAVADOR_FALHOU))
  }
  const gravacaoId = r.gravacao.gravacao_id

  // a pessoa saiu da chamada enquanto o envio abria: não grava nada
  if (o.sala.state === 'disconnected') {
    await servico.falhar(gravacaoId, r.sessao).catch(() => undefined)
    try {
      desistir(new Error('saiu'))
    } catch {
      /* já avisado pela saída da chamada */
    }
    return
  }
  try {
    const transporte = await servico.transporte(r.modo, r.sessao, gravacaoId)
    envio = new EnvioRetomavel(transporte, {
      parte: r.parte_bytes ?? (r.modo === 'n8n' ? PARTE_PELO_SERVIDOR : PARTE_DIRETO),
      // SESSAO-72: o envio anda DURANTE a gravação — sobe assim que houver o
      // mínimo que o Google aceita (no vídeo, um pouco mais por vez)
      parteMinima: r.parte_bytes ?? (o.video ? PARTE_MINIMA_VIDEO : PARTE_MINIMA),
      esperar: fabricas.esperar,
      aoProgresso: (enviado, gravado) => atualizarGravador({ enviado, gravado }),
    })
  } catch {
    await servico.falhar(gravacaoId, r.sessao).catch(() => undefined)
    return desistir(new Error(MSG_GRAVADOR_FALHOU))
  }
  if (falhouCedo) {
    await servico.falhar(gravacaoId, r.sessao).catch(() => undefined)
    return desistir(new Error(MSG_GRAVADOR_FALHOU))
  }
  // o que gravou enquanto a sessão abria sobe primeiro, na ordem
  for (const b of guardados.splice(0)) envio.acrescentar(b)

  const mensagem = (acao: MensagemSala['acao']): MensagemSala => ({
    acao,
    gravacao_id: gravacaoId,
    por: o.eu,
    por_nome: r.gravacao.eu_nome,
    video: o.video,
  })
  // quem entra depois fica sabendo (o canal pessoal não repete o passado)
  const entrou = (p: RemoteParticipant) => anunciarNaSala(o.sala, mensagem('comecou'), [p.identity])
  // sair da chamada (botão, queda, outro aparelho) = para e termina de enviar
  const caiu = () => {
    if (atual && !atual.parando)
      o.avisar(
        'Você saiu da chamada: terminando de enviar a gravação. Não feche esta aba.',
        'informativo',
      )
    void pararGravacao()
  }
  const aoFechar = () => {
    const s = atual
    if (s && !s.encerrada) servico.falharAoSair(s.gravacaoId, s.sessao)
  }
  // SESSAO-72: gravação só de áudio e alguém liga a câmera — um aviso discreto,
  // uma vez (o arquivo não vira vídeo no meio sem pesar)
  let avisouCamera = false
  const cameraLigou = () => {
    if (o.video || avisouCamera || !algumaCameraLigada(o.sala)) return
    avisouCamera = true
    o.avisar(MSG_CAMERA_NO_MEIO, 'informativo')
  }
  const eventosCamera = [
    RoomEvent.TrackSubscribed,
    RoomEvent.TrackUnmuted,
    RoomEvent.LocalTrackPublished,
  ] as const
  o.sala.on(RoomEvent.ParticipantConnected, entrou)
  o.sala.on(RoomEvent.Disconnected, caiu)
  for (const ev of eventosCamera) o.sala.on(ev, cameraLigou)
  window.addEventListener('beforeunload', antesDeFechar)
  window.addEventListener('pagehide', aoFechar)

  const s: Sessao = {
    o,
    gravacaoId,
    sessao: r.sessao,
    destino: r.gravacao.destino,
    porNome: r.gravacao.eu_nome,
    inicio: comecouEm,
    mix,
    comp,
    rec,
    envio,
    parando: false,
    encerrada: false,
    soltarOuvintes: () => {
      o.sala.off(RoomEvent.ParticipantConnected, entrou)
      o.sala.off(RoomEvent.Disconnected, caiu)
      for (const ev of eventosCamera) o.sala.off(ev, cameraLigou)
      window.removeEventListener('beforeunload', antesDeFechar)
      window.removeEventListener('pagehide', aoFechar)
    },
  }
  atual = s
  const envioDaSessao = envio
  rec.ondataavailable = (e: BlobEvent) => {
    if (!e.data || e.data.size === 0) return
    envioDaSessao.acrescentar(e.data)
    atualizarGravador({ gravado: envioDaSessao.total })
    if (envioDaSessao.erro && !s.parando) void interromper(s, MSG_ENVIO_FALHOU)
  }
  rec.onerror = () => {
    if (!s.parando) void interromper(s, MSG_GRAVADOR_FALHOU)
  }

  anunciarNaSala(o.sala, mensagem('comecou'))
  definirAtiva(o.chamadaId, { gravacaoId, por: o.eu, porNome: r.gravacao.eu_nome, video: o.video })
  atualizarGravador({
    fase: 'gravando',
    gravacaoId,
    destino: s.destino,
    inicio: s.inicio,
    enviado: 0,
    gravado: envio.total,
    // SESSAO-72: quanto o começo esperou (o clique → o gravador; o clique → a sessão do Drive)
    atrasoInicioMs: comecouEm - clique,
    atrasoSessaoMs: Date.now() - clique,
  })
  o.avisar('Gravação começou. Todos na chamada foram avisados.', 'informativo')
}

/** O último pedaço do gravador (com tempo-limite: gravador travado não segura). */
function pararGravador(rec: MediaRecorder): Promise<void> {
  if (rec.state === 'inactive') return Promise.resolve()
  return new Promise<void>((pronto) => {
    const t = setTimeout(pronto, 3000)
    rec.addEventListener(
      'stop',
      () => {
        clearTimeout(t)
        // o ondataavailable final chega antes do stop; deixa ele terminar
        setTimeout(pronto, 0)
      },
      { once: true },
    )
    try {
      rec.stop()
    } catch {
      clearTimeout(t)
      pronto()
    }
  })
}

export async function pararGravacao(): Promise<void> {
  const s = atual
  if (!s || s.parando) return
  s.parando = true
  const servico = servicoGravacao()
  await pararGravador(s.rec)
  const duracao = (Date.now() - s.inicio) / 1000
  soltarMidia(s)
  if (s.o.sala.state !== 'disconnected')
    anunciarNaSala(s.o.sala, {
      acao: 'parou',
      gravacao_id: s.gravacaoId,
      por: s.o.eu,
      por_nome: s.porNome,
      video: s.o.video,
    })
  definirAtiva(s.o.chamadaId, null)
  atualizarGravador({ fase: 'terminando' })
  void servico.parar(s.gravacaoId).catch(() => undefined)

  let fim: { arquivoId: string | null; total: number }
  try {
    fim = await s.envio.terminar()
  } catch {
    await servico.falhar(s.gravacaoId, s.sessao).catch(() => undefined)
    s.o.avisar(MSG_ENVIO_FALHOU, 'danificado')
    encerrar(s)
    return
  }

  // concluir: o n8n arruma a pasta, compartilha e manda o e-mail (tenta de novo se ele demorar)
  for (let tentativa = 0; ; tentativa++) {
    try {
      const r = await servico.concluir({
        gravacao_id: s.gravacaoId,
        tamanho: fim.total,
        duracao_s: Math.round(duracao),
        arquivo_id: fim.arquivoId,
        sessao: s.sessao,
      })
      if (r.aviso) s.o.avisar(r.aviso, 'atencao')
      else s.o.avisar(`Gravação enviada para ${s.destino} ✓`, 'perfeito')
      break
    } catch (e) {
      const deNovo = e instanceof ErroDaFuncao && e.tentarDeNovo && tentativa < 3
      if (deNovo) {
        await fabricas.esperar(2000 * 2 ** tentativa)
        continue
      }
      s.o.avisar(
        'A gravação subiu para o Drive da empresa, mas não consegui terminar de organizar e mandar o e-mail. Avise o administrador.',
        'atencao',
      )
      break
    }
  }
  encerrar(s)
}

/** Algo deu errado no meio (o gravador do aparelho, a rede por tempo demais). */
async function interromper(s: Sessao, mensagem: string) {
  if (s.parando) return
  s.parando = true
  try {
    if (s.rec.state !== 'inactive') s.rec.stop()
  } catch {
    /* já parado */
  }
  soltarMidia(s)
  s.envio.cancelar()
  if (s.o.sala.state !== 'disconnected') {
    anunciarNaSala(s.o.sala, {
      acao: 'parou',
      gravacao_id: s.gravacaoId,
      por: s.o.eu,
      por_nome: s.porNome,
      video: s.o.video,
    })
  }
  definirAtiva(s.o.chamadaId, null)
  await servicoGravacao()
    .falhar(s.gravacaoId, s.sessao)
    .catch(() => undefined)
  s.o.avisar(mensagem, 'danificado')
  encerrar(s)
}
