// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  EnvioRetomavel,
  ErroFatal,
  lerRange,
  respostaDoN8n,
  transporteDireto,
} from './envioRetomavel'
import { GoogleSimulado, MULTIPLO } from './googleSimulado'

/**
 * SESSAO-64 — o envio em partes contra um Google SIMULADO que se comporta como
 * a sessão retomável do Drive (partes múltiplas de 256 kB, 308 + Range,
 * consulta "até onde chegou?", 200 com o id no fim).
 */
const KB = 1024
const semEspera = async () => undefined

/** Bytes que dá para conferir depois (cada posição tem um valor previsível). */
function bytes(de: number, n: number) {
  const b = new Uint8Array(n)
  for (let i = 0; i < n; i++) b[i] = (de + i) % 251
  return b
}

function montar(
  parte = 2 * MULTIPLO,
  opcoes: { tentativas?: number; memoriaMaxima?: number } = {},
) {
  const google = new GoogleSimulado()
  const sessao = google.abrir(
    '2026-12-01 10h00 · Teste · vídeo.mp4',
    'video/mp4',
    'http://localhost:5141',
  )
  const id = /upload_id=(\w+)/.exec(sessao)![1]
  const progresso: number[] = []
  const envio = new EnvioRetomavel(transporteDireto(sessao, google.buscar()), {
    parte,
    esperar: semEspera,
    aoProgresso: (c) => progresso.push(c),
    ...opcoes,
  })
  let escrito = 0
  const gravar = (n: number) => {
    envio.acrescentar(new Blob([bytes(escrito, n)]))
    escrito += n
  }
  return { google, id, envio, gravar, progresso, escrito: () => escrito }
}

/** Comparação rápida (o toEqual byte a byte de 1 MB é lento). */
const iguais = (a: Uint8Array, b: Uint8Array) =>
  a.byteLength === b.byteLength && a.every((v, i) => v === b[i])

const pausa = () => new Promise((r) => setTimeout(r, 0))
async function assentar() {
  for (let i = 0; i < 20; i++) await pausa()
}

describe('envio retomável (Google simulado)', () => {
  it('manda partes múltiplas de 256 kB DURANTE a gravação e fecha com o total', async () => {
    const t = montar()
    // o gravador entrega pedaços de 100 kB (como o MediaRecorder a cada segundo)
    for (let i = 0; i < 13; i++) t.gravar(100 * KB)
    await assentar()
    const s = t.google.sessoes.get(t.id)!
    expect(s.guardado).toBe(4 * MULTIPLO) // 1300 kB entregues → 2 partes de 512 kB já subiram DURANTE a gravação
    expect(s.pedidos.every((p) => p.faixa.endsWith('/*') && p.bytes % MULTIPLO === 0)).toBe(true)
    const fim = await t.envio.terminar()
    expect(fim.total).toBe(1300 * KB)
    expect(fim.arquivoId).toBe(`arquivoSimulado_${t.id}`)
    const arq = t.google.arquivo(t.id)
    expect(iguais(arq, bytes(0, 1300 * KB))).toBe(true) // byte a byte, na ordem
    const ultima = s.pedidos.at(-1)!
    expect(ultima.faixa).toBe(`bytes ${4 * MULTIPLO}-${1300 * KB - 1}/${1300 * KB}`)
    expect(t.progresso.at(-1)).toBe(1300 * KB)
  })

  it('total múltiplo exato da parte: fecha com "bytes */TOTAL" sem dados', async () => {
    const t = montar()
    t.gravar(2 * MULTIPLO)
    await assentar()
    const fim = await t.envio.terminar()
    const s = t.google.sessoes.get(t.id)!
    expect(fim.arquivoId).toBeTruthy()
    expect(s.pedidos.at(-1)!.faixa).toBe(`bytes */${2 * MULTIPLO}`)
    expect(t.google.arquivo(t.id).byteLength).toBe(2 * MULTIPLO)
  })

  it('a rede cai no meio: espera, pergunta "até onde chegou?" e continua de lá (nada duplicado, nada perdido)', async () => {
    const t = montar()
    t.gravar(600 * KB)
    await assentar()
    t.google.cair(3) // os próximos 3 pedidos (a parte e 2 consultas) caem
    t.gravar(600 * KB)
    await assentar()
    t.gravar(300 * KB)
    const fim = await t.envio.terminar()
    expect(fim.total).toBe(1500 * KB)
    expect(iguais(t.google.arquivo(t.id), bytes(0, 1500 * KB))).toBe(true)
    const s = t.google.sessoes.get(t.id)!
    expect(s.pedidos.some((p) => p.faixa === 'bytes */*')).toBe(true) // perguntou depois da queda
  })

  it('a parte CHEGOU mas a resposta se perdeu: a consulta descobre e não manda de novo', async () => {
    const t = montar()
    t.gravar(512 * KB)
    t.google.perderResposta(1)
    await assentar()
    const s = t.google.sessoes.get(t.id)!
    expect(s.guardado).toBe(512 * KB)
    t.gravar(10 * KB)
    const fim = await t.envio.terminar()
    expect(fim.total).toBe(522 * KB)
    expect(iguais(t.google.arquivo(t.id), bytes(0, 522 * KB))).toBe(true)
    // nenhuma parte foi recusada por estar fora de ordem (não reenviou o que já tinha)
    expect(s.pedidos.some((p) => p.status === 400)).toBe(false)
  })

  it('a pessoa caiu de vez (rede fora por muito tempo): desiste com erro, e o que subiu ficou guardado na sessão', async () => {
    const t = montar(2 * MULTIPLO, { tentativas: 3 })
    t.gravar(512 * KB)
    await assentar()
    t.google.cair(1000)
    t.gravar(512 * KB)
    await expect(t.envio.terminar()).rejects.toBeInstanceOf(ErroFatal)
    expect(t.google.sessoes.get(t.id)!.guardado).toBe(512 * KB)
  })

  it('sessão expirada (404) não fica tentando para sempre', async () => {
    const t = montar()
    t.google.sessoes.clear()
    t.gravar(600 * KB)
    await assentar()
    await expect(t.envio.terminar()).rejects.toThrow('sessao_expirou')
  })

  it('a memória tem teto: se a rede some e o que não subiu passa do limite, para (não trava o aparelho)', async () => {
    const t = montar(2 * MULTIPLO, { memoriaMaxima: 1024 * KB, tentativas: 50 })
    t.google.cair(1_000_000)
    for (let i = 0; i < 12; i++) t.gravar(100 * KB)
    expect(t.envio.erro?.message).toBe('memoria')
  })

  it('a parte tem de ser múltipla de 256 kB', () => {
    expect(() => new EnvioRetomavel(transporteDireto('x'), { parte: 300 * KB })).toThrow(/256 kB/)
  })
})

describe('leitura das respostas', () => {
  it('Range do Google', () => {
    expect(lerRange('bytes=0-524287')).toBe(524288)
    expect(lerRange(null)).toBeNull()
  })
  it('plano B (o n8n devolve o que o Google disse)', () => {
    expect(respostaDoN8n({ status: 308, recebido_ate: 10 }, null)).toEqual({
      tipo: 'continua',
      recebidoAte: 10,
    })
    expect(respostaDoN8n({ status: 200, arquivo_id: 'abc' }, null)).toEqual({
      tipo: 'pronto',
      arquivoId: 'abc',
    })
    expect(respostaDoN8n({ status: 410 }, null)).toEqual({ tipo: 'expirou' })
    expect(() => respostaDoN8n({ status: 503 }, null)).toThrow(/http_503/)
    expect(() => respostaDoN8n({ status: 400 }, null)).toThrow(ErroFatal)
  })
})

describe('SESSAO-72 · o envio anda DURANTE a gravação (parte mínima)', () => {
  const K = 256 * 1024
  it('com a parte máxima de 8 MB e a mínima de 256 kB: cada envio leva tudo o que já dá, em múltiplos de 256 kB', async () => {
    const g = new GoogleSimulado()
    const s = g.abrir('voz.webm', 'audio/webm')
    const progresso: number[] = []
    const e = new EnvioRetomavel(transporteDireto(s, g.buscar()), {
      parte: 32 * K,
      parteMinima: K,
      esperar: async () => undefined,
      aoProgresso: (c) => progresso.push(c),
    })
    // ~1 min de voz a 48 kbit/s = 360 kB, em pedaços de 1 s (6 kB)
    for (let i = 0; i < 60; i++) {
      e.acrescentar(new Blob([new Uint8Array(6 * 1024)]))
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(e.confirmado).toBe(K) // 256 kB já subiram antes de parar (antes: 0 até 8 MB)
    const fim = await e.terminar()
    expect(fim.total).toBe(360 * 1024)
    expect(g.arquivo('sessaoTeste1').byteLength).toBe(360 * 1024)
    expect(progresso[0]).toBe(K)
  })
  it('parte mínima que não é múltipla de 256 kB (ou maior que a parte) é recusada', () => {
    const t = transporteDireto('https://x', async () => new Response(null, { status: 308 }))
    expect(() => new EnvioRetomavel(t, { parte: 4 * K, parteMinima: 1000 })).toThrow(/256 kB/)
    expect(() => new EnvioRetomavel(t, { parte: 4 * K, parteMinima: 8 * K })).toThrow(/256 kB/)
  })
})
