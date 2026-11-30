// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { medirSaude } from '../../supabase/functions/saude/termometro'
import type { AmbienteSaude } from '../../supabase/functions/saude/termometro'

/**
 * SESSAO-58 — o termômetro do sistema: 200 com tudo bem; 503 apontando a parte
 * que falhou. Cada parte falha sozinha, uma de cada vez.
 */
const AGORA = Date.parse('2026-11-30T12:00:00.000Z')

function ambiente(troca: Partial<AmbienteSaude> = {}): AmbienteSaude & { registro: (l: string) => void; linhas: string[] } {
  const linhas: string[] = []
  return {
    lerDados: async () => ({ error: null }),
    horaDoBanco: async () => ({ data: new Date(AGORA).toISOString(), error: null }),
    saudeDoLogin: async () => new Response('{"name":"GoTrue"}', { status: 200 }),
    agora: () => AGORA,
    tempoLimiteMs: 50,
    ...troca,
    registro: (l: string) => linhas.push(l),
    linhas,
  }
}

describe('termômetro do sistema (SESSAO-58)', () => {
  it('tudo bem: 200, as três partes "ok" e a hora', async () => {
    const m = await medirSaude(ambiente())
    expect(m.status).toBe(200)
    expect(m.corpo).toEqual({
      ok: true,
      partes: { dados: 'ok', login: 'ok', relogio: 'ok' },
      hora: '2026-11-30T12:00:00.000Z',
    })
  })

  it('os DADOS recusados (o caso de 29/11): 503 com o código, o resto ok', async () => {
    const a = ambiente({ lerDados: async () => ({ error: { code: 'PGRST303', message: 'JWT issued at future' } }) })
    const m = await medirSaude(a)
    expect(m.status).toBe(503)
    expect(m.corpo.ok).toBe(false)
    expect(m.corpo.partes).toEqual({ dados: 'falhou: PGRST303', login: 'ok', relogio: 'ok' })
    expect(a.linhas.join('\n')).toContain('PGRST303')
  })

  it('o LOGIN fora: 503 apontando o login', async () => {
    const m = await medirSaude(ambiente({ saudeDoLogin: async () => new Response('', { status: 503 }) }))
    expect(m.status).toBe(503)
    expect(m.corpo.partes).toEqual({ dados: 'ok', login: 'falhou: HTTP 503', relogio: 'ok' })
  })

  it('o RELÓGIO do banco 2 minutos fora: 503 apontando o relógio', async () => {
    const m = await medirSaude(
      ambiente({ horaDoBanco: async () => ({ data: new Date(AGORA + 120_000).toISOString(), error: null }) }),
    )
    expect(m.status).toBe(503)
    expect(m.corpo.partes).toEqual({ dados: 'ok', login: 'ok', relogio: 'falhou: diferença de 120 s' })
  })

  it('o relógio dentro dos 60 s continua ok', async () => {
    const m = await medirSaude(
      ambiente({ horaDoBanco: async () => ({ data: new Date(AGORA - 59_000).toISOString(), error: null }) }),
    )
    expect(m.status).toBe(200)
  })

  it('sem resposta (fora do tempo): falha a parte, sem travar o termômetro', async () => {
    const m = await medirSaude(ambiente({ lerDados: () => new Promise(() => {}) }))
    expect(m.status).toBe(503)
    expect(m.corpo.partes.dados).toMatch(/^falhou: sem resposta/)
    expect(m.corpo.partes.login).toBe('ok')
  })

  it('a hora não lida (a função do banco ainda não ligada) aponta o relógio', async () => {
    const m = await medirSaude(
      ambiente({ horaDoBanco: async () => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }) }),
    )
    expect(m.corpo.partes.relogio).toBe('falhou: PGRST202')
  })

  it('a resposta nunca leva endereço nem corpo de erro inteiro', async () => {
    const m = await medirSaude(
      ambiente({ lerDados: async () => ({ error: { message: 'TypeError: fetch failed to https://exemplo.supabase.co/rest/v1/x' } }) }),
    )
    expect(JSON.stringify(m.corpo)).not.toContain('https://')
  })
})
