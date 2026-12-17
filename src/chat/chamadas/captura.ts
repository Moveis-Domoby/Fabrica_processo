/**
 * SESSAO-85 — o microfone e a câmera da ligação, pedidos NO CLIQUE.
 *
 * O defeito (15/12): a sala só pedia o microfone DEPOIS de conectar, e a câmera
 * só depois de o microfone responder. Se a pergunta do navegador não aparecia
 * (ou ficava sem resposta), a tela não dizia nada; o botão da câmera esperava
 * 10 s e desistia calado; qualquer falha virava "o navegador bloqueou".
 *
 * Agora:
 *  · ao tocar em Ligar ou Atender, UMA pergunta para os dois (a ligação segue
 *    enquanto isso); se a câmera falhar, o microfone é pedido sozinho —
 *    ninguém fica mudo por falta de câmera; "Só voz" nunca pede a câmera;
 *  · 2 s sem resposta → `semResposta` (a tela explica onde tocar);
 *  · o motivo certo de cada falha (bloqueado, Windows, sem aparelho, em uso,
 *    outro) — nunca "bloqueou" quando não bloqueou;
 *  · liberou no navegador, conectou o aparelho ou fechou o outro programa →
 *    pede de novo sozinho, SÓ o que a pessoa queria ligado;
 *  · `encerrar()` solta tudo na hora — e o que o navegador entregar depois
 *    (a pessoa permitiu com a ligação já encerrada) é desligado ao chegar;
 *  · cada falha vai uma vez para o registro de atividade (a ligação, o
 *    aparelho, o motivo e o navegador — nada de mídia nem nome do aparelho).
 *
 * Sem a biblioteca do LiveKit aqui: este arquivo vive no pedaço do motor das
 * chamadas; a sala (que tem a biblioteca) pega as faixas prontas.
 */
export type Aparelho = 'microfone' | 'camera'
/**
 * negado = bloqueado no navegador · sistema = bloqueado pelo sistema do
 * computador (Windows ou Mac — o texto da tela segue o computador da pessoa).
 */
export type Motivo = 'negado' | 'sistema' | 'sem_aparelho' | 'ocupado' | 'outro'
export type MotivoRegistro = Motivo | 'sem_resposta'
export type Navegador = 'Chrome' | 'Edge' | 'Opera' | 'Firefox' | 'Safari'
/** SESSAO-85 (adendo do Mac, 17/12): o sistema do computador da pessoa. */
export type Sistema = 'Windows' | 'Mac'

/** O que a pergunta do navegador pode demorar antes de a tela explicar. */
export const ESPERA_RESPOSTA_MS = 2_000

/** As mesmas da sala (o áudio de conversa; o vídeo pelo tamanho da tela). */
export const RESTRICOES_AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}
export function restricoesVideo(toque: boolean): MediaTrackConstraints {
  return toque ? { width: { ideal: 640 }, height: { ideal: 360 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }
}

export function nomeDoNavegador(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Navegador | null {
  if (/\bEdg(e|A|iOS)?\//.test(ua)) return 'Edge'
  if (/\bOPR\/|\bOpera\b/.test(ua)) return 'Opera'
  if (/\bFirefox\/|\bFxiOS\//.test(ua)) return 'Firefox'
  // "HeadlessChrome" e "Chromium" também são Chrome (Safari só quando nenhum deles aparece)
  if (/Chrome\/|CriOS\/|Chromium\//.test(ua)) return 'Chrome'
  if (/\bSafari\//.test(ua)) return 'Safari'
  return null
}

/**
 * O sistema do computador pelo texto de identificação do navegador. Mac =
 * "Macintosh"/"Mac OS X" (Safari, Chrome, Edge e Firefox no Mac dizem assim).
 * iPhone/iPad e Android não são "computador": null (a tela usa o texto geral).
 */
export function nomeDoSistema(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Sistema | null {
  if (/\bWindows\b/.test(ua)) return 'Windows'
  if (/iPhone|iPad|iPod|Android/.test(ua)) return null
  if (/Macintosh|Mac OS X/.test(ua)) return 'Mac'
  return null
}

/**
 * O motivo de verdade. `permissao` = o que o navegador diz da permissão do
 * site: "liberada" e mesmo assim recusou = quem bloqueou foi o sistema do
 * computador (as configurações de privacidade do Windows ou do Mac).
 */
export function motivoDaFalha(e: unknown, permissao?: PermissionState | null): Motivo {
  const nome = (e as { name?: string } | null)?.name ?? ''
  const texto = (e as { message?: string } | null)?.message ?? ''
  if (nome === 'NotAllowedError' || nome === 'PermissionDeniedError' || nome === 'SecurityError') {
    if (/system|sistema|operating/i.test(texto) || permissao === 'granted') return 'sistema'
    return 'negado'
  }
  if (nome === 'NotFoundError' || nome === 'DevicesNotFoundError') return 'sem_aparelho'
  if (nome === 'NotReadableError' || nome === 'TrackStartError') {
    // o Chrome e o Edge dizem "NotReadableError: Could not start video source" também
    // quando o aparelho está preso em outro programa — é o caso comum
    return 'ocupado'
  }
  return 'outro'
}

export interface RegistroAparelho {
  chamada_id: number
  aparelho: Aparelho
  motivo: MotivoRegistro
  navegador: string
  /** O sistema do computador (Windows, Mac ou outro) — SESSAO-85, adendo do Mac. */
  sistema: string
}

export interface FotoCaptura {
  /** Pedido aberto (a pergunta do navegador está na tela, ou o aparelho está acordando). */
  pedindo: ReadonlySet<Aparelho>
  /** A pergunta está aberta há mais de 2 s. */
  semResposta: boolean
  falhas: Readonly<Partial<Record<Aparelho, Motivo>>>
  /** Faixas prontas que a sala ainda não pegou. */
  prontas: ReadonlySet<Aparelho>
}

interface Dependencias {
  midia?: MediaDevices | null
  permissoes?: Permissions | null
  registrar?: (r: RegistroAparelho) => void
  navegador?: string
  sistema?: string
  /** Janela para ouvir o foco (a pessoa voltou do outro programa / do Windows). */
  janela?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null
}

const TIPO: Record<Aparelho, 'audio' | 'video'> = { microfone: 'audio', camera: 'video' }
/** O nome da permissão para o navegador (a API é em inglês). */
const PERMISSAO: Record<Aparelho, PermissionName> = { microfone: 'microphone' as PermissionName, camera: 'camera' as PermissionName }

export class Captura {
  private readonly midia: MediaDevices | null
  private readonly permissoes: Permissions | null
  private readonly registrar: (r: RegistroAparelho) => void
  private readonly navegador: string
  private readonly sistema: string
  private readonly janela: Dependencias['janela']
  private readonly toque: boolean
  private pedindo = new Set<Aparelho>()
  private falhas: Partial<Record<Aparelho, Motivo>> = {}
  private faixas: Partial<Record<Aparelho, MediaStreamTrack>> = {}
  private desejado: Record<Aparelho, boolean>
  private semResposta = false
  private relogio: ReturnType<typeof setTimeout> | null = null
  private encerrada = false
  private chamadaId: number | null = null
  private registrados = new Set<string>()
  private fila: Array<{ aparelho: Aparelho; motivo: MotivoRegistro }> = []
  private ouvintes = new Set<() => void>()
  private foto_: FotoCaptura
  private soltar: Array<() => void> = []

  constructor(opcoes: { video: boolean; toque?: boolean }, deps: Dependencias = {}) {
    this.midia = deps.midia !== undefined ? deps.midia : (typeof navigator !== 'undefined' ? navigator.mediaDevices ?? null : null)
    this.permissoes =
      deps.permissoes !== undefined ? deps.permissoes : (typeof navigator !== 'undefined' ? navigator.permissions ?? null : null)
    this.registrar = deps.registrar ?? (() => undefined)
    this.navegador = deps.navegador ?? nomeDoNavegador() ?? 'outro'
    this.sistema = deps.sistema ?? nomeDoSistema() ?? 'outro'
    this.janela = deps.janela !== undefined ? deps.janela : (typeof window !== 'undefined' ? window : null)
    this.toque = opcoes.toque === true
    this.desejado = { microfone: true, camera: opcoes.video }
    this.foto_ = this.montarFoto()
    this.vigiar()
    this.pedir(opcoes.video ? ['microfone', 'camera'] : ['microfone'])
  }

  // ---- leitura (para a tela: useSyncExternalStore)
  foto = (): FotoCaptura => this.foto_
  assinar = (fn: () => void): (() => void) => {
    this.ouvintes.add(fn)
    return () => this.ouvintes.delete(fn)
  }
  quer(a: Aparelho): boolean {
    return this.desejado[a]
  }
  get acabou(): boolean {
    return this.encerrada
  }

  /** A pessoa ligou ou desligou de propósito: quem desligou continua desligado. */
  desejar(a: Aparelho, sim: boolean) {
    this.desejado[a] = sim
    if (!sim && this.faixas[a]) {
      this.faixas[a]!.stop()
      delete this.faixas[a]
      this.avisar()
    }
  }

  /** A sala pega a faixa pronta (daí em diante ela é da sala). */
  pegar(a: Aparelho): MediaStreamTrack | null {
    const f = this.faixas[a]
    if (!f) return null
    delete this.faixas[a]
    this.avisar()
    return f
  }

  /** A sala falhou ao religar um aparelho que já era dela (ex.: câmera presa em outro programa). */
  falhou(a: Aparelho, e: unknown) {
    void this.lerPermissao(a).then((p) => {
      if (this.encerrada) return
      this.falhas[a] = motivoDaFalha(e, p)
      this.anotar(a, this.falhas[a]!)
      this.avisar()
    })
  }

  /** A sala religou o aparelho (a falha anterior some). */
  ligou(a: Aparelho) {
    if (this.falhas[a]) {
      delete this.falhas[a]
      this.avisar()
    }
  }

  /** O número da ligação chegou (o registro espera por ele). */
  definirChamada(id: number | null) {
    if (id === null || this.chamadaId === id) return
    this.chamadaId = id
    const fila = this.fila
    this.fila = []
    for (const r of fila) this.anotar(r.aparelho, r.motivo)
  }

  /**
   * Pede ao navegador (uma pergunta só para os dois). Já pedindo, ou já com a
   * faixa na mão, não pede de novo.
   */
  pedir(aparelhos: Aparelho[]) {
    if (this.encerrada) return
    const novos = aparelhos.filter((a) => this.desejado[a] && !this.pedindo.has(a) && !this.faixas[a])
    if (novos.length === 0) return
    for (const a of novos) {
      this.pedindo.add(a)
      delete this.falhas[a]
    }
    this.armarRelogio()
    this.avisar()
    void this.buscar(novos)
  }

  /** Cancelou, recusou, não atenderam, saiu: solta tudo na hora (nenhuma luz acesa). */
  encerrar() {
    if (this.encerrada) return
    this.encerrada = true
    for (const f of Object.values(this.faixas)) f?.stop()
    this.faixas = {}
    this.pedindo.clear()
    this.semResposta = false
    if (this.relogio) clearTimeout(this.relogio)
    this.relogio = null
    for (const s of this.soltar) s()
    this.soltar = []
    this.avisar()
    this.ouvintes.clear()
  }

  // ---- por dentro
  private async buscar(aparelhos: Aparelho[]) {
    const pedido = (lista: Aparelho[]): MediaStreamConstraints => ({
      audio: lista.includes('microfone') ? RESTRICOES_AUDIO : false,
      video: lista.includes('camera') ? restricoesVideo(this.toque) : false,
    })
    if (!this.midia?.getUserMedia) {
      // sem acesso à câmera no navegador (página sem cadeado, navegador antigo)
      for (const a of aparelhos) this.terminar(a, null, new Error('sem mediaDevices'))
      return
    }
    try {
      const fluxo = await this.midia.getUserMedia(pedido(aparelhos))
      for (const a of aparelhos) this.terminar(a, fluxo.getTracks().find((t) => t.kind === TIPO[a]) ?? null, null)
      return
    } catch (e) {
      if (aparelhos.length === 1 || this.encerrada) {
        for (const a of aparelhos) this.terminar(a, null, e)
        return
      }
      // os dois falharam juntos: a câmera fica com o motivo, o microfone tenta sozinho
      this.terminar('camera', null, e)
    }
    try {
      const fluxo = await this.midia.getUserMedia(pedido(['microfone']))
      this.terminar('microfone', fluxo.getAudioTracks()[0] ?? null, null)
    } catch (e2) {
      this.terminar('microfone', null, e2)
    }
  }

  private terminar(a: Aparelho, faixa: MediaStreamTrack | null, erro: unknown) {
    if (this.encerrada || !this.desejado[a]) {
      // a ligação acabou (ou a pessoa desligou) enquanto o navegador perguntava
      faixa?.stop()
      this.pedindo.delete(a)
      this.depoisDeResponder()
      return
    }
    this.pedindo.delete(a)
    if (faixa) {
      this.faixas[a] = faixa
      delete this.falhas[a]
      this.depoisDeResponder()
      return
    }
    void this.lerPermissao(a).then((p) => {
      if (this.encerrada) return
      const motivo = erro === null ? 'outro' : motivoDaFalha(erro, p)
      this.falhas[a] = motivo
      this.anotar(a, motivo)
      this.depoisDeResponder()
    })
    // o "esperando" sai já (a explicação do motivo chega logo em seguida)
    this.depoisDeResponder()
  }

  private depoisDeResponder() {
    if (this.pedindo.size === 0) {
      this.semResposta = false
      if (this.relogio) clearTimeout(this.relogio)
      this.relogio = null
    }
    this.avisar()
  }

  private armarRelogio() {
    if (this.relogio) return
    this.relogio = setTimeout(() => {
      this.relogio = null
      if (this.encerrada || this.pedindo.size === 0) return
      this.semResposta = true
      for (const a of this.pedindo) this.anotar(a, 'sem_resposta')
      this.avisar()
    }, ESPERA_RESPOSTA_MS)
  }

  private async lerPermissao(a: Aparelho): Promise<PermissionState | null> {
    try {
      const r = await this.permissoes?.query({ name: PERMISSAO[a] })
      return r?.state ?? null
    } catch {
      return null // o Firefox antigo não sabe responder pela câmera
    }
  }

  private anotar(aparelho: Aparelho, motivo: MotivoRegistro) {
    if (this.chamadaId === null) {
      if (!this.fila.some((r) => r.aparelho === aparelho && r.motivo === motivo)) this.fila.push({ aparelho, motivo })
      return
    }
    const chave = `${aparelho}:${motivo}`
    if (this.registrados.has(chave)) return
    this.registrados.add(chave)
    try {
      this.registrar({ chamada_id: this.chamadaId, aparelho, motivo, navegador: this.navegador, sistema: this.sistema })
    } catch {
      /* o registro nunca derruba a ligação */
    }
  }

  /**
   * "Liberou, ligou": a permissão do site mudou para liberada, um aparelho foi
   * conectado, ou a pessoa voltou para a janela (fechou o outro programa,
   * mexeu no Windows) → pede de novo SÓ o que ela queria e falhou.
   */
  private vigiar() {
    const tentar = (motivos: Motivo[], so?: Aparelho) => {
      if (this.encerrada) return
      const quais = (['microfone', 'camera'] as const).filter(
        (a) => (!so || a === so) && this.desejado[a] && this.falhas[a] && motivos.includes(this.falhas[a]!),
      )
      if (quais.length) this.pedir(quais)
    }
    for (const a of ['microfone', 'camera'] as const) {
      void this.permissoes
        ?.query({ name: PERMISSAO[a] })
        .then((status) => {
          if (this.encerrada) return
          const mudou = () => {
            if (status.state === 'granted') tentar(['negado', 'sistema', 'outro'], a)
          }
          status.addEventListener?.('change', mudou)
          this.soltar.push(() => status.removeEventListener?.('change', mudou))
        })
        .catch(() => undefined)
    }
    if (this.midia?.addEventListener) {
      const aparelhosMudaram = () => tentar(['sem_aparelho', 'ocupado', 'outro'])
      this.midia.addEventListener('devicechange', aparelhosMudaram)
      this.soltar.push(() => this.midia?.removeEventListener('devicechange', aparelhosMudaram))
    }
    if (this.janela) {
      // (o Windows/Mac liberado volta pelo foco) bloqueado no navegador NÃO entra aqui: no Firefox isso perguntaria de novo a cada clique na janela
      const voltou = () => tentar(['ocupado', 'sistema', 'outro'])
      this.janela.addEventListener('focus', voltou)
      this.soltar.push(() => this.janela?.removeEventListener('focus', voltou))
    }
  }

  private montarFoto(): FotoCaptura {
    return {
      pedindo: new Set(this.pedindo),
      semResposta: this.semResposta,
      falhas: { ...this.falhas },
      prontas: new Set(Object.keys(this.faixas) as Aparelho[]),
    }
  }

  private avisar() {
    this.foto_ = this.montarFoto()
    for (const fn of [...this.ouvintes]) fn()
  }
}
