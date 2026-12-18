import { MEMORIA_MAXIMA, PARTE_MINIMA } from './regras'

/**
 * O ENVIO RETOMÁVEL do Google Drive (SESSAO-64), do lado do navegador.
 *
 * O protocolo (documentação do Drive, "resumable upload"):
 *  · o n8n abre a SESSÃO (um endereço único, válido por uma semana) já com o
 *    nome e a pasta do arquivo;
 *  · o navegador manda PARTES com `Content-Range: bytes INICIO-FIM/*` (o total
 *    ainda não se sabe: a chamada continua). Toda parte do meio é múltipla de
 *    256 kB; o Google responde 308 com `Range: bytes=0-N` (até onde guardou);
 *  · a última parte leva o total (`bytes INICIO-FIM/TOTAL`, ou `bytes *\/TOTAL`
 *    sem dados) e o Google responde 200/201 com o arquivo criado (o id);
 *  · caiu a rede? pergunta "até onde chegou?" (`bytes *\/*`, sem dados) e
 *    continua de lá — nada se manda duas vezes, nada se perde.
 *
 * O que ainda não subiu fica na memória (pedaços do gravador, sem cópia: o
 * Blob só referencia). O transporte é injetável: DIRETO ao Google (padrão) ou
 * pela função do servidor + n8n (plano B) — e, nos testes, um Google simulado.
 */
export type RespostaEnvio =
  | { tipo: 'continua'; recebidoAte: number }
  | { tipo: 'pronto'; arquivoId: string | null }
  | { tipo: 'expirou' }

export class ErroDeRede extends Error {
  constructor(motivo: string) {
    super(motivo)
    this.name = 'ErroDeRede'
  }
}
export class ErroFatal extends Error {
  constructor(motivo: string) {
    super(motivo)
    this.name = 'ErroFatal'
  }
}

export interface Transporte {
  /** Uma parte (ou a última, com o total). ErroDeRede = tentar de novo. */
  enviar(inicio: number, dados: Blob, total: number | null): Promise<RespostaEnvio>
  /** "Até onde o Google guardou?" */
  consultar(): Promise<RespostaEnvio>
}

export interface OpcoesEnvio {
  /** Tamanho MÁXIMO da parte (múltiplo de 256 kB). */
  parte: number
  /**
   * SESSAO-72: o mínimo para mandar uma parte (múltiplo de 256 kB; padrão = a
   * parte). Com o mínimo menor, cada envio leva tudo o que já dá (em múltiplos
   * de 256 kB, até a parte máxima) — o "enviado" anda durante a gravação.
   */
  parteMinima?: number
  esperar?: (ms: number) => Promise<void>
  aoProgresso?: (confirmado: number, recebido: number) => void
  /** Quantas vezes seguidas tenta depois de uma queda antes de desistir (≈ 5 min). */
  tentativas?: number
  memoriaMaxima?: number
}

const esperarDeVerdade = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export class EnvioRetomavel {
  private pedacos: Blob[] = []
  /** Bytes antes do primeiro pedaço guardado (já confirmados pelo Google). */
  private base = 0
  /** Tudo que o gravador entregou até agora. */
  private recebido = 0
  /** O que o Google confirmou. */
  private confirmadoAte = 0
  private terminando = false
  private terminou: { arquivoId: string | null } | null = null
  private falha: Error | null = null
  private rodando: Promise<void> | null = null
  private cancelado = false
  private readonly parte: number
  private readonly parteMinima: number
  private readonly esperar: (ms: number) => Promise<void>
  private readonly tentativas: number
  private readonly memoriaMaxima: number
  private readonly transporte: Transporte
  private readonly opcoes: OpcoesEnvio

  constructor(transporte: Transporte, opcoes: OpcoesEnvio) {
    this.transporte = transporte
    this.opcoes = opcoes
    if (opcoes.parte <= 0 || opcoes.parte % PARTE_MINIMA !== 0)
      throw new Error('A parte tem de ser múltipla de 256 kB.')
    this.parte = opcoes.parte
    this.parteMinima = opcoes.parteMinima ?? opcoes.parte
    if (this.parteMinima <= 0 || this.parteMinima % PARTE_MINIMA !== 0 || this.parteMinima > this.parte)
      throw new Error('A parte mínima tem de ser múltipla de 256 kB e caber na parte.')
    this.esperar = opcoes.esperar ?? esperarDeVerdade
    this.tentativas = opcoes.tentativas ?? 12
    this.memoriaMaxima = opcoes.memoriaMaxima ?? MEMORIA_MAXIMA
  }

  get confirmado() {
    return this.confirmadoAte
  }
  get total() {
    return this.recebido
  }
  get erro() {
    return this.falha
  }

  /** Um pedaço novo do gravador. Junta até dar uma parte e manda. */
  acrescentar(pedaco: Blob) {
    if (this.terminando || this.cancelado || this.falha || pedaco.size === 0) return
    this.pedacos.push(pedaco)
    this.recebido += pedaco.size
    if (this.recebido - this.confirmadoAte > this.memoriaMaxima) {
      this.falha = new ErroFatal('memoria')
      return
    }
    this.bombear()
  }

  /** Não vem mais nada: manda o resto com o total e espera o arquivo. */
  async terminar(): Promise<{ arquivoId: string | null; total: number }> {
    this.terminando = true
    this.bombear()
    while (this.rodando) await this.rodando
    if (this.falha) throw this.falha
    if (!this.terminou) throw new ErroFatal('sem_fim')
    return { arquivoId: this.terminou.arquivoId, total: this.recebido }
  }

  cancelar() {
    this.cancelado = true
    this.pedacos = []
  }

  private bombear() {
    if (this.rodando) return
    this.rodando = this.laco().finally(() => {
      this.rodando = null
      // chegou mais coisa enquanto terminava a volta anterior
      if (!this.falha && !this.cancelado && !this.terminou && this.temTrabalho()) this.bombear()
    })
  }

  private temTrabalho() {
    const pendente = this.recebido - this.confirmadoAte
    return this.terminando ? !this.terminou : pendente >= this.parteMinima
  }

  private fatia(de: number, ate: number): Blob {
    return new Blob(this.pedacos).slice(de - this.base, ate - this.base)
  }

  /** Solta da memória o que o Google já guardou. */
  private confirmar(ate: number) {
    if (ate < this.confirmadoAte) return // o Google nunca volta para trás; ignora resposta velha
    this.confirmadoAte = Math.min(ate, this.recebido)
    const resto = new Blob(this.pedacos).slice(this.confirmadoAte - this.base)
    this.pedacos = resto.size ? [resto] : []
    this.base = this.confirmadoAte
    this.opcoes.aoProgresso?.(this.confirmadoAte, this.recebido)
  }

  private async laco() {
    let quedas = 0
    while (!this.cancelado && !this.falha && !this.terminou && this.temTrabalho()) {
      const inicio = this.confirmadoAte
      const pendente = this.recebido - inicio
      const ultima = this.terminando && pendente <= this.parte
      // tudo o que já dá, em múltiplos de 256 kB (o Google só aceita assim no meio)
      const tamanho = ultima ? pendente : Math.min(this.parte, Math.floor(pendente / PARTE_MINIMA) * PARTE_MINIMA)
      try {
        const r = await this.transporte.enviar(
          inicio,
          this.fatia(inicio, inicio + tamanho),
          ultima ? this.recebido : null,
        )
        quedas = 0
        if (r.tipo === 'expirou') throw new ErroFatal('sessao_expirou')
        if (r.tipo === 'pronto') {
          this.confirmar(this.recebido)
          this.terminou = { arquivoId: r.arquivoId }
          return
        }
        this.confirmar(r.recebidoAte)
      } catch (e) {
        if (e instanceof ErroFatal || !(e instanceof ErroDeRede)) {
          this.falha = e instanceof Error ? e : new ErroFatal(String(e))
          return
        }
        // caiu: espera crescente (1 s, 2 s, 4 s… até 30 s) e pergunta até onde chegou
        quedas += 1
        if (quedas > this.tentativas) {
          this.falha = new ErroFatal('rede')
          return
        }
        await this.esperar(Math.min(30_000, 1000 * 2 ** (quedas - 1)))
        if (this.cancelado) return
        try {
          const c = await this.transporte.consultar()
          if (c.tipo === 'expirou') throw new ErroFatal('sessao_expirou')
          if (c.tipo === 'pronto') {
            this.confirmar(this.recebido)
            this.terminou = { arquivoId: c.arquivoId }
            return
          }
          this.confirmar(c.recebidoAte)
        } catch (e2) {
          if (e2 instanceof ErroFatal) {
            this.falha = e2
            return
          }
          // a consulta também caiu: a próxima volta tenta de novo (conta como queda)
        }
      }
    }
  }
}

// ----------------------------------------------------------------------------
// Leitura das respostas do Google (as mesmas no envio direto e no plano B)
// ----------------------------------------------------------------------------

/** "bytes=0-1048575" → 1048576 (até onde guardou); sem o cabeçalho → null. */
export function lerRange(valor: string | null): number | null {
  const m = /bytes=0-(\d+)/.exec(valor ?? '')
  return m ? Number(m[1]) + 1 : null
}

/** O envio DIRETO ao Google, pelo navegador (padrão). */
export function transporteDireto(
  sessao: string,
  buscar: typeof fetch = (...a) => fetch(...a),
): Transporte {
  const pedir = async (
    cabecalho: string,
    corpo: Blob | null,
    esperado: number | null,
  ): Promise<RespostaEnvio> => {
    let r: Response
    try {
      r = await buscar(sessao, {
        method: 'PUT',
        headers: { 'Content-Range': cabecalho },
        body: corpo,
      })
    } catch {
      throw new ErroDeRede('rede')
    }
    if (r.status === 308) {
      // sem o Range: na consulta, nada guardado; depois de uma parte, a parte inteira
      const ate = lerRange(r.headers.get('Range'))
      return { tipo: 'continua', recebidoAte: ate ?? esperado ?? 0 }
    }
    if (r.status === 200 || r.status === 201) {
      let id: string | null = null
      try {
        id = ((await r.json()) as { id?: string }).id ?? null
      } catch {
        /* o corpo não veio legível: o n8n acha o arquivo pela sessão */
      }
      return { tipo: 'pronto', arquivoId: id }
    }
    if (r.status === 404 || r.status === 410) return { tipo: 'expirou' }
    if (r.status >= 500 || r.status === 408 || r.status === 429)
      throw new ErroDeRede(`http_${r.status}`)
    throw new ErroFatal(`http_${r.status}`)
  }
  return {
    enviar: (inicio, dados, total) => {
      const fim = inicio + dados.size - 1
      const cabecalho =
        dados.size === 0 ? `bytes */${total}` : `bytes ${inicio}-${fim}/${total ?? '*'}`
      return pedir(
        cabecalho,
        dados.size === 0 ? null : dados,
        total === null ? inicio + dados.size : null,
      )
    },
    consultar: () => pedir('bytes */*', null, null),
  }
}

/** A resposta do n8n no plano B: { status, recebido_ate?, arquivo_id? } */
export function respostaDoN8n(
  d: { status?: number; recebido_ate?: number | null; arquivo_id?: string | null },
  esperado: number | null,
): RespostaEnvio {
  if (d.status === 308) return { tipo: 'continua', recebidoAte: d.recebido_ate ?? esperado ?? 0 }
  if (d.status === 200 || d.status === 201)
    return { tipo: 'pronto', arquivoId: d.arquivo_id ?? null }
  if (d.status === 404 || d.status === 410) return { tipo: 'expirou' }
  if (
    typeof d.status === 'number' &&
    d.status >= 400 &&
    d.status < 500 &&
    d.status !== 408 &&
    d.status !== 429
  ) {
    throw new ErroFatal(`http_${d.status}`)
  }
  throw new ErroDeRede(`http_${d.status ?? '?'}`)
}
