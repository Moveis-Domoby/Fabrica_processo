// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · o TERMÔMETRO do sistema — SESSAO-58
//
// Em 29/11 o servidor de dados da Supabase passou ~16 h recusando a chave de
// serviço (PGRST303 "JWT issued at future") e ninguém soube. Este termômetro
// testa as peças que caíram, uma requisição de cada, com tempo-limite curto:
//
//   dados   → uma leitura mínima pela chave de serviço (1 linha, 1 coluna)
//   login   → a saúde do servidor de login (/auth/v1/health)
//   relogio → a hora do banco × a hora da função (diferença > 60 s = falha)
//
// 200 se tudo está bem; 503 apontando a parte que falhou. A resposta diz só o
// essencial — nenhum dado de ninguém, nenhuma chave, nenhuma URL.
//
// Sem Deno e com as peças INJETADAS: o Vitest prova cada parte falhando, uma
// de cada vez (src/saude/termometro.test.ts). O index.ts só liga as peças.
// ============================================================================

export type Parte = 'dados' | 'login' | 'relogio'

type ErroSimples = { code?: string; message?: string } | null | undefined

export interface AmbienteSaude {
  /** A leitura mínima pela chave de serviço (o mesmo cliente das funções). */
  lerDados: (sinal: AbortSignal) => PromiseLike<{ error: ErroSimples }>
  /** A hora do banco (`now()`). */
  horaDoBanco: (sinal: AbortSignal) => PromiseLike<{ data: unknown; error: ErroSimples }>
  /** `GET /auth/v1/health`. */
  saudeDoLogin: (sinal: AbortSignal) => Promise<Response>
  /** O relógio da função (padrão: Date.now). */
  agora?: () => number
  /** O registro da função (padrão: console.error). */
  registro?: (linha: string) => void
  /** Tempo-limite de cada teste (padrão: 5 s). */
  tempoLimiteMs?: number
  /** Diferença máxima aceita entre o relógio do banco e o da função (padrão: 60 s). */
  toleranciaRelogioMs?: number
}

export interface Medicao {
  status: 200 | 503
  corpo: { ok: boolean; partes: Record<Parte, string>; hora: string }
}

class ForaDoTempo extends Error {}

/** Roda um teste com o seu tempo-limite: estourou, é "sem resposta". */
async function comTempo<T>(ms: number, teste: (sinal: AbortSignal) => PromiseLike<T>): Promise<T> {
  const controle = new AbortController()
  let relogio: ReturnType<typeof setTimeout> | undefined
  const estouro = new Promise<never>((_, falhar) => {
    relogio = setTimeout(() => {
      controle.abort()
      falhar(new ForaDoTempo())
    }, ms)
  })
  try {
    return await Promise.race([Promise.resolve(teste(controle.signal)), estouro])
  } finally {
    clearTimeout(relogio)
  }
}

/** O texto curto da falha: o código do erro, nunca o corpo inteiro. */
function falhou(e: ErroSimples): string {
  if (e?.code) return `falhou: ${e.code}`
  const msg = String(e?.message ?? 'erro sem descrição').replace(/https?:\/\/\S+/g, '').trim()
  return `falhou: ${msg.slice(0, 80)}`
}

function falhouExcecao(e: unknown, ms: number): string {
  if (e instanceof ForaDoTempo || (e instanceof Error && /abort|timeout/i.test(e.name + e.message))) {
    return `falhou: sem resposta em ${Math.round(ms / 1000)} s`
  }
  return falhou({ message: e instanceof Error ? e.message : String(e) })
}

export async function medirSaude(amb: AmbienteSaude): Promise<Medicao> {
  const agora = amb.agora ?? (() => Date.now())
  const ms = amb.tempoLimiteMs ?? 5_000
  const tolerancia = amb.toleranciaRelogioMs ?? 60_000

  const dados = (async (): Promise<string> => {
    try {
      const { error } = await comTempo(ms, amb.lerDados)
      return error ? falhou(error) : 'ok'
    } catch (e) {
      return falhouExcecao(e, ms)
    }
  })()

  const login = (async (): Promise<string> => {
    try {
      const r = await comTempo(ms, amb.saudeDoLogin)
      // o corpo não interessa (e não vai para a resposta); só consumir
      await r.body?.cancel().catch(() => {})
      return r.ok ? 'ok' : `falhou: HTTP ${r.status}`
    } catch (e) {
      return falhouExcecao(e, ms)
    }
  })()

  const relogio = (async (): Promise<string> => {
    try {
      const antes = agora()
      const { data, error } = await comTempo(ms, amb.horaDoBanco)
      const depois = agora()
      if (error) return falhou(error)
      const doBanco = Date.parse(String(data ?? ''))
      if (Number.isNaN(doBanco)) return 'falhou: hora do banco ilegível'
      const diferenca = Math.abs(doBanco - (antes + depois) / 2)
      return diferenca > tolerancia ? `falhou: diferença de ${Math.round(diferenca / 1000)} s` : 'ok'
    } catch (e) {
      return falhouExcecao(e, ms)
    }
  })()

  const partes: Record<Parte, string> = {
    dados: await dados,
    login: await login,
    relogio: await relogio,
  }
  const ok = Object.values(partes).every((p) => p === 'ok')
  if (!ok) {
    ;(amb.registro ?? ((l: string) => console.error(l)))(`saude: problema ${JSON.stringify(partes)}`)
  }
  return {
    status: ok ? 200 : 503,
    corpo: { ok, partes, hora: new Date(agora()).toISOString() },
  }
}
