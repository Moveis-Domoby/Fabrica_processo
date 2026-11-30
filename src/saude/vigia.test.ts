// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * SESSAO-58 — o vigia no n8n (fora da Supabase). O teste roda o MESMO código
 * do nó de decisão que está no arquivo do fluxo, rodada a rodada (5 em 5 min):
 * 2 falhas seguidas dão alarme, a volta avisa, sem repetir a cada 5 minutos —
 * e nenhum e-mail ou telefone gravado no arquivo.
 */
const ARQUIVO = fileURLToPath(new URL('../../_docs/Fabrica n8n/domoby-vigia-saude-plataforma.json', import.meta.url))
const texto = readFileSync(ARQUIVO, 'utf8')
const fluxo = JSON.parse(texto) as {
  nodes: { name: string; type: string; disabled?: boolean; parameters: Record<string, unknown> }[]
  connections: Record<string, { main: { node: string }[][] }>
}
const decidir = fluxo.nodes.find((n) => n.type === 'n8n-nodes-base.code')!
const codigo = String(decidir.parameters.jsCode)

type Saida = { json: { tipo: string; assunto: string; mensagem: string } }[]

function vigia(config: Record<string, unknown> = {}) {
  const memoria: Record<string, unknown> = {}
  const rodar = new Function('$getWorkflowStaticData', '$', '$input', codigo) as (
    a: () => Record<string, unknown>,
    b: (nome: string) => { first: () => { json: Record<string, unknown> } },
    c: { first: () => { json: unknown } },
  ) => Saida
  return {
    memoria,
    rodada(resposta: unknown): Saida {
      return rodar(
        () => memoria,
        () => ({ first: () => ({ json: { simular_falha: false, ...config } }) }),
        { first: () => ({ json: resposta }) },
      )
    },
  }
}

const BEM = { statusCode: 200, body: { ok: true, partes: { dados: 'ok', login: 'ok', relogio: 'ok' } } }
const MAL = { statusCode: 503, body: { ok: false, partes: { dados: 'falhou: PGRST303', login: 'ok', relogio: 'ok' } } }
const SEM_RESPOSTA = { error: { message: 'timeout' } }

const CINCO_MIN = 5 * 60 * 1000

afterEach(() => vi.useRealTimers())

describe('o vigia da plataforma (SESSAO-58)', () => {
  it('uma falha só não avisa; a 2ª seguida dá o alarme com a hora e a parte que falhou', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia()
    expect(v.rodada(MAL)).toEqual([])
    vi.advanceTimersByTime(CINCO_MIN)
    const saida = v.rodada(MAL)
    expect(saida).toHaveLength(1)
    expect(saida[0].json.tipo).toBe('alarme')
    expect(saida[0].json.mensagem).toBe(
      '⚠️ Plataforma Domoby com problema desde 08:35: dados falhou: PGRST303. Se ninguém consegue entrar: Supabase → projeto Fabrica → Settings → General → Restart project.',
    )
  })

  it('falha seguida de volta (sem alarme) não manda nada', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia()
    expect(v.rodada(MAL)).toEqual([])
    vi.advanceTimersByTime(CINCO_MIN)
    expect(v.rodada(BEM)).toEqual([])
    vi.advanceTimersByTime(CINCO_MIN)
    expect(v.rodada(MAL)).toEqual([]) // a contagem recomeçou
  })

  it('não repete a cada 5 min: no máximo 1 lembrete por hora enquanto durar', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia()
    const avisos: string[] = []
    // 3 horas fora: 36 rodadas
    for (let i = 0; i < 36; i += 1) {
      for (const s of v.rodada(SEM_RESPOSTA)) avisos.push(s.json.tipo)
      vi.advanceTimersByTime(CINCO_MIN)
    }
    expect(avisos).toEqual(['alarme', 'lembrete', 'lembrete'])
  })

  it('ao voltar, avisa a hora e quanto tempo ficou com problema', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia()
    v.rodada(MAL)
    vi.advanceTimersByTime(CINCO_MIN)
    v.rodada(MAL)
    vi.advanceTimersByTime(CINCO_MIN * 6) // 11:35 → 12:05
    const saida = v.rodada(BEM)
    expect(saida).toHaveLength(1)
    expect(saida[0].json.tipo).toBe('volta')
    expect(saida[0].json.mensagem).toBe('✅ Plataforma Domoby voltou ao normal às 09:10 (ficou 35 min com problema).')
    vi.advanceTimersByTime(CINCO_MIN)
    expect(v.rodada(BEM)).toEqual([]) // a volta avisa uma vez só
  })

  it('o termômetro sem resposta conta como falha', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia()
    v.rodada(SEM_RESPOSTA)
    vi.advanceTimersByTime(CINCO_MIN)
    expect(v.rodada(SEM_RESPOSTA)[0].json.mensagem).toContain('o termômetro não respondeu')
  })

  it('o "simular falha" da configuração serve para testar o alarme uma vez', () => {
    vi.useFakeTimers({ now: new Date('2026-11-29T11:35:00Z') })
    const v = vigia({ simular_falha: true })
    v.rodada(BEM)
    vi.advanceTimersByTime(CINCO_MIN)
    expect(v.rodada(BEM)[0].json.tipo).toBe('alarme')
  })

  it('o arquivo: a cada 5 min, e-mail ligado, WhatsApp pronto e DESLIGADO, sem e-mail ou telefone gravado', () => {
    const gatilho = fluxo.nodes.find((n) => n.type === 'n8n-nodes-base.scheduleTrigger')!
    expect(JSON.stringify(gatilho.parameters)).toContain('"minutesInterval":5')
    const email = fluxo.nodes.find((n) => n.type === 'n8n-nodes-base.emailSend')!
    expect(email.disabled).toBeFalsy()
    const whats = fluxo.nodes.find((n) => n.name.startsWith('WhatsApp'))!
    expect(whats.disabled).toBe(true)
    expect(fluxo.connections[decidir.name].main[0].map((c) => c.node).sort()).toEqual([email.name, whats.name].sort())
    expect(texto).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/)
    expect(texto).not.toMatch(/\d{8,}/)
  })
})
