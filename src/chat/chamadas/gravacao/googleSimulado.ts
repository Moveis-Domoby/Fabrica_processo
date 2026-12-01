/**
 * Um GOOGLE DRIVE SIMULADO (SESSAO-64) — só para os testes e para a vitrine
 * (o servidor local `vitrine-s64/servidorGoogleFalso.ts` usa este mesmo
 * miolo). Faz o papel da SESSÃO DE ENVIO RETOMÁVEL do Drive, com as regras
 * que importam (documentação do Drive, "resumable upload"):
 *
 *  · PUT com `Content-Range: bytes A-B/*`: a parte do meio TEM de ser
 *    múltipla de 256 kB (senão 400) e começar onde o guardado termina (senão
 *    400); responde 308 com `Range: bytes=0-N`;
 *  · `bytes A-B/TOTAL` (ou `bytes *\/TOTAL` sem dados) fecha o arquivo:
 *    responde 200 com `{ id, name, mimeType }`;
 *  · `bytes *\/*` sem dados: "até onde chegou?" → 308 (com Range se guardou algo);
 *  · sessão desconhecida → 404.
 *
 * Quedas programáveis: `cair(n)` faz os próximos n pedidos falharem como rede
 * fora do ar; `perderResposta(n)` GUARDA a parte mas a resposta se perde (o
 * caso mais traiçoeiro: o navegador não sabe que chegou — a consulta resolve).
 * Sem nada do Node: roda no Vitest e no Node (que lê TypeScript direto).
 */
export const MULTIPLO = 256 * 1024

export interface SessaoSimulada {
  id: string
  nome: string
  mime: string
  origem: string | null
  partes: Uint8Array[]
  guardado: number
  arquivoId: string | null
  pedidos: Array<{ faixa: string; bytes: number; status: number }>
}

export interface RespostaSimulada {
  status: number
  cabecalhos: Record<string, string>
  corpo: string | null
  /** true = a resposta "se perdeu na rede" (o chamador deve lançar erro de rede). */
  perdida?: boolean
}

export class GoogleSimulado {
  sessoes = new Map<string, SessaoSimulada>()
  private quedas = 0
  private perdas = 0
  private contador = 0
  base: string

  constructor(base = 'https://www.googleapis.com') {
    this.base = base
  }

  /** O que o n8n faz no "abrir": nasce a sessão com o nome e o tipo. */
  abrir(nome: string, mime: string, origem: string | null = null): string {
    this.contador += 1
    const id = `sessaoTeste${this.contador}`
    this.sessoes.set(id, {
      id,
      nome,
      mime,
      origem,
      partes: [],
      guardado: 0,
      arquivoId: null,
      pedidos: [],
    })
    return `${this.base}/upload/drive/v3/files?uploadType=resumable&upload_id=${id}`
  }

  cair(n: number) {
    this.quedas = n
  }
  perderResposta(n: number) {
    this.perdas = n
  }

  /** O arquivo final (todas as partes juntas). */
  arquivo(id: string): Uint8Array {
    const s = this.sessoes.get(id)
    if (!s) return new Uint8Array()
    const tudo = new Uint8Array(s.guardado)
    let i = 0
    for (const p of s.partes) {
      tudo.set(p, i)
      i += p.byteLength
    }
    return tudo
  }

  responder(
    metodo: string,
    url: string,
    cabecalhos: Record<string, string | null>,
    corpo: Uint8Array,
  ): RespostaSimulada {
    if (this.quedas > 0) {
      this.quedas -= 1
      return { status: 0, cabecalhos: {}, corpo: null, perdida: true }
    }
    const id = /upload_id=([^&]+)/.exec(url)?.[1] ?? ''
    const s = this.sessoes.get(id)
    if (metodo !== 'PUT' || !s) return { status: 404, cabecalhos: {}, corpo: '{"error":"sessao"}' }
    const faixa = cabecalhos['content-range'] ?? ''
    const r = this.aplicar(s, faixa, corpo)
    s.pedidos.push({ faixa, bytes: corpo.byteLength, status: r.status })
    if (this.perdas > 0 && r.status !== 400) {
      this.perdas -= 1
      return { ...r, perdida: true }
    }
    return r
  }

  private range(s: SessaoSimulada): Record<string, string> {
    return s.guardado > 0 ? { Range: `bytes=0-${s.guardado - 1}` } : {}
  }

  private aplicar(s: SessaoSimulada, faixa: string, corpo: Uint8Array): RespostaSimulada {
    if (s.arquivoId) {
      return {
        status: 200,
        cabecalhos: {},
        corpo: JSON.stringify({ id: s.arquivoId, name: s.nome, mimeType: s.mime }),
      }
    }
    const consulta = /^bytes \*\/\*$/.exec(faixa)
    if (consulta) {
      if (corpo.byteLength)
        return { status: 400, cabecalhos: {}, corpo: '{"error":"consulta com dados"}' }
      return { status: 308, cabecalhos: this.range(s), corpo: null }
    }
    const fechar = /^bytes \*\/(\d+)$/.exec(faixa)
    if (fechar) {
      if (corpo.byteLength || Number(fechar[1]) !== s.guardado)
        return { status: 400, cabecalhos: {}, corpo: '{"error":"total"}' }
      return this.concluir(s)
    }
    const m = /^bytes (\d+)-(\d+)\/(\d+|\*)$/.exec(faixa)
    if (!m) return { status: 400, cabecalhos: {}, corpo: '{"error":"faixa"}' }
    const ini = Number(m[1])
    const fim = Number(m[2])
    const total = m[3] === '*' ? null : Number(m[3])
    if (fim - ini + 1 !== corpo.byteLength)
      return { status: 400, cabecalhos: {}, corpo: '{"error":"tamanho"}' }
    if (ini !== s.guardado)
      return { status: 400, cabecalhos: {}, corpo: '{"error":"fora de ordem"}' }
    if (total === null && corpo.byteLength % MULTIPLO !== 0) {
      return { status: 400, cabecalhos: {}, corpo: '{"error":"parte nao multipla de 256 kB"}' }
    }
    s.partes.push(corpo.slice())
    s.guardado += corpo.byteLength
    if (total !== null) {
      if (total !== s.guardado) return { status: 400, cabecalhos: {}, corpo: '{"error":"total"}' }
      return this.concluir(s)
    }
    return { status: 308, cabecalhos: this.range(s), corpo: null }
  }

  private concluir(s: SessaoSimulada): RespostaSimulada {
    s.arquivoId = `arquivoSimulado_${s.id}`
    return {
      status: 200,
      cabecalhos: {},
      corpo: JSON.stringify({ id: s.arquivoId, name: s.nome, mimeType: s.mime }),
    }
  }

  /** Um `fetch` que fala com este Google (para o Vitest). */
  buscar(): typeof fetch {
    return (async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const url = String(entrada)
      const cab = new Headers(init?.headers)
      const corpo = init?.body
        ? new Uint8Array(await new Response(init.body as BodyInit).arrayBuffer())
        : new Uint8Array()
      const r = this.responder(
        init?.method ?? 'GET',
        url,
        { 'content-range': cab.get('Content-Range') },
        corpo,
      )
      if (r.perdida) throw new TypeError('Failed to fetch')
      return new Response(r.corpo, { status: r.status, headers: r.cabecalhos })
    }) as typeof fetch
  }
}
