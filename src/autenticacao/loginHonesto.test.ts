// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  CODIGO_INDISPONIVEL,
  FRASE_INSTABILIDADE,
  FRASE_INSTABILIDADE_PIN,
  criarAtendimento,
  ehErroDaRegra,
} from '../../supabase/functions/autenticacao/nucleo'

/**
 * SESSAO-58 — o login honesto. Em 29/11 o servidor de dados recusou a chave de
 * serviço por ~16 h (PGRST303) e a tela dizia "Usuário ou senha incorretos."
 * com a senha certa. Aqui o banco é de mentira: cada consulta passa por uma
 * REGRA do teste, que decide o que o "banco" devolve — inclusive recusar.
 */

type Filtro = [string, ...unknown[]]
interface Consulta {
  tabela: string
  op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' | 'rpc'
  filtros: Filtro[]
  valores?: unknown
}
type Resposta = { data?: unknown; error?: unknown; count?: number | null }
type Regra = (c: Consulta) => Resposta | undefined

const RECUSA = { code: 'PGRST303', message: 'JWT issued at future' }

function bancoDeMentira(regra: Regra) {
  const consultas: Consulta[] = []
  function construtor(c: Consulta) {
    const eu: Record<string, unknown> = {}
    const filtro =
      (nome: string) =>
      (...args: unknown[]) => {
        c.filtros.push([nome, ...args])
        return eu
      }
    for (const nome of ['eq', 'neq', 'is', 'not', 'in', 'contains', 'limit', 'order']) eu[nome] = filtro(nome)
    eu.select = () => eu
    eu.maybeSingle = () => eu
    eu.single = () => eu
    eu.abortSignal = () => eu
    for (const op of ['insert', 'update', 'upsert'] as const) {
      eu[op] = (valores: unknown) => {
        c.op = op
        c.valores = valores
        return eu
      }
    }
    eu.delete = () => {
      c.op = 'delete'
      return eu
    }
    eu.then = (ok: (r: unknown) => unknown, falha: (e: unknown) => unknown) => {
      consultas.push(c)
      const r = regra(c) ?? {}
      return Promise.resolve({ data: r.data ?? null, error: r.error ?? null, count: r.count ?? null }).then(ok, falha)
    }
    return eu
  }
  const usuarioDoToken = { value: { data: { user: { id: 'auth-1' } }, error: null } as unknown }
  const servidor = {
    from: (tabela: string) => construtor({ tabela, op: 'select', filtros: [] }),
    rpc: (nome: string, valores: unknown) => construtor({ tabela: nome, op: 'rpc', filtros: [], valores }),
    auth: {
      getUser: async () => usuarioDoToken.value,
      admin: {
        updateUserById: async () => ({ data: {}, error: null }),
        createUser: async () => ({ data: { user: { id: 'auth-nova' } }, error: null }),
        deleteUser: async () => ({ data: {}, error: null }),
      },
    },
  }
  return { servidor, consultas, usuarioDoToken }
}

/** Monta a função com o banco, a rede e o registro de mentira. */
function montar(regra: Regra, rede?: (url: string, opcoes?: RequestInit) => Promise<Response>) {
  const b = bancoDeMentira(regra)
  const registro: string[] = []
  const chamadas: string[] = []
  const atender = criarAtendimento({
    servidor: b.servidor,
    urlSupabase: 'https://exemplo.supabase.co',
    chaveServico: 'chave-de-servico-de-teste',
    chaveAnon: 'chave-anon-de-teste',
    segredo: (nome) => (nome === 'PLT_SENHA_PADRAO' ? 'padrao-de-teste' : undefined),
    registro: (linha) => registro.push(linha),
    fetch: (async (url: string, opcoes?: RequestInit) => {
      chamadas.push(String(url))
      if (rede) return rede(String(url), opcoes)
      return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })
    }) as typeof fetch,
  })
  async function chamar(corpo: Record<string, unknown>) {
    const r = await atender(
      new Request('https://exemplo.supabase.co/functions/v1/autenticacao', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-de-teste', 'x-forwarded-for': '10.0.0.1' },
        body: JSON.stringify(corpo),
      }),
    )
    return { status: r.status, corpo: (await r.json()) as Record<string, unknown> }
  }
  const contouTentativa = () => b.consultas.some((c) => c.tabela === 'plt_pin_tentativas' && c.op === 'upsert')
  return { ...b, registro, chamadas, chamar, contouTentativa }
}

const tudoRecusado: Regra = () => ({ error: RECUSA })

/** Um banco "bom": a chave de busca do PIN, a pessoa logada e o resto vazio. */
function bancoBom(extra?: Regra): Regra {
  return (c) => {
    const r = extra?.(c)
    if (r) return r
    if (c.tabela === 'plt_webhooks') return { data: { segredo: 'segredo-da-busca' } }
    if (c.tabela === 'plt_usuarios' && c.filtros.some((f) => f[1] === 'auth_user_id'))
      return {
        data: { id: 'pessoa-1', auth_user_id: 'auth-1', nome: 'Pessoa', papel: 'admin', ativo: true, senha_padrao: false },
      }
    return undefined
  }
}

const NEGADO = 'Usuário ou senha incorretos.'

describe('entrar — o banco recusando (SESSAO-58)', () => {
  it('responde 503 com a frase de instabilidade, não conta tentativa e nem chega a conferir a senha', async () => {
    const m = montar(tudoRecusado)
    const r = await m.chamar({ acao: 'entrar', identificador: 'wallace', senha: 'senha-certa-123' })
    expect(r.status).toBe(503)
    expect(r.corpo).toEqual({ erro: FRASE_INSTABILIDADE, codigo: CODIGO_INDISPONIVEL })
    expect(String(r.corpo.erro)).not.toMatch(/incorret/i)
    expect(m.contouTentativa()).toBe(false)
    expect(m.chamadas.some((u) => u.includes('/auth/v1/token'))).toBe(false)
  })

  it('a trava lida, mas a busca da pessoa recusada: 503 e nenhuma tentativa contada', async () => {
    const m = montar((c) => (c.tabela === 'plt_usuarios' ? { error: RECUSA } : undefined))
    const r = await m.chamar({ acao: 'entrar', identificador: 'wallace', senha: 'senha-certa-123' })
    expect(r.status).toBe(503)
    expect(r.corpo.codigo).toBe(CODIGO_INDISPONIVEL)
    expect(m.contouTentativa()).toBe(false)
  })

  it('o erro de verdade vai para o registro numa linha: ação, onde e código — nunca a senha', async () => {
    const m = montar(tudoRecusado)
    await m.chamar({ acao: 'entrar', identificador: 'wallace', senha: 'senha-certa-123' })
    expect(m.registro).toHaveLength(1)
    const linha = m.registro[0]
    expect(linha).toContain('"acao":"entrar"')
    expect(linha).toContain('"codigo":"PGRST303"')
    expect(linha).toContain('JWT issued at future')
    expect(linha).not.toContain('senha-certa-123')
    expect(linha).not.toContain('token-de-teste')
  })

  it('o servidor de login com erro 5xx: 503, sem contar tentativa', async () => {
    const m = montar(
      bancoBom((c) =>
        c.tabela === 'plt_usuarios' ? { data: { id: 'p', email: 'p@x.com', usuario: 'p', ativo: true, conta_tablet: false } } : undefined,
      ),
      async () => new Response('upstream error', { status: 502 }),
    )
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'qualquer-uma' })
    expect(r.status).toBe(503)
    expect(r.corpo.erro).toBe(FRASE_INSTABILIDADE)
    expect(m.contouTentativa()).toBe(false)
  })

  it('o servidor de login sem resposta (fora do tempo): 503, sem contar tentativa', async () => {
    const m = montar(
      bancoBom((c) =>
        c.tabela === 'plt_usuarios' ? { data: { id: 'p', email: 'p@x.com', usuario: 'p', ativo: true, conta_tablet: false } } : undefined,
      ),
      async () => {
        throw new DOMException('The operation timed out.', 'TimeoutError')
      },
    )
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'qualquer-uma' })
    expect(r.status).toBe(503)
    expect(m.contouTentativa()).toBe(false)
  })
})

describe('entrar — o que já era continua igual', () => {
  const pessoa = { id: 'p', email: 'p@x.com', usuario: 'p', ativo: true, conta_tablet: false }

  it('senha errada de verdade (o 400 do servidor de login): "Usuário ou senha incorretos." e conta tentativa', async () => {
    const m = montar(bancoBom((c) => (c.tabela === 'plt_usuarios' && c.op === 'select' ? { data: pessoa } : undefined)))
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'errada' })
    expect(r.status).toBe(401)
    expect(r.corpo).toEqual({ erro: NEGADO })
    expect(m.contouTentativa()).toBe(true)
  })

  it('quem não existe: o mesmo "incorretos" e conta tentativa', async () => {
    const m = montar(bancoBom())
    const r = await m.chamar({ acao: 'entrar', identificador: 'ninguem', senha: 'errada' })
    expect(r.status).toBe(401)
    expect(r.corpo.erro).toBe(NEGADO)
    expect(m.contouTentativa()).toBe(true)
  })

  it('a trava das 5 tentativas: o 5º erro na janela bloqueia, e o bloqueado ouve "muitas tentativas"', async () => {
    const janela = new Date(Date.now() - 60_000).toISOString()
    const m = montar(
      bancoBom((c) => (c.tabela === 'plt_pin_tentativas' && c.op === 'select' ? { data: { erros: 4, janela_inicio: janela, bloqueado_ate: null } } : undefined)),
    )
    await m.chamar({ acao: 'entrar', identificador: 'ninguem', senha: 'errada' })
    const gravada = m.consultas.find((c) => c.tabela === 'plt_pin_tentativas' && c.op === 'upsert')
    expect(gravada?.valores).toMatchObject({ erros: 5 })
    expect((gravada?.valores as { bloqueado_ate: string | null }).bloqueado_ate).not.toBeNull()

    const bloqueado = montar(
      bancoBom((c) =>
        c.tabela === 'plt_pin_tentativas' ? { data: { bloqueado_ate: new Date(Date.now() + 60_000).toISOString() } } : undefined,
      ),
    )
    const r = await bloqueado.chamar({ acao: 'entrar', identificador: 'ninguem', senha: 'errada' })
    expect(r.status).toBe(429)
    expect(String(r.corpo.erro)).toMatch(/muitas tentativas/i)
  })

  it('senha certa: entra (as chaves da sessão e o nome de usuário)', async () => {
    const m = montar(
      bancoBom((c) => (c.tabela === 'plt_usuarios' && c.op === 'select' ? { data: pessoa } : undefined)),
      async () => new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r' }), { status: 200 }),
    )
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'certa' })
    expect(r.status).toBe(200)
    expect(r.corpo).toEqual({ access_token: 'a', refresh_token: 'r', usuario: 'p' })
  })

  it('a trilha que falha depois do acerto não derruba a entrada (fica no registro)', async () => {
    const m = montar(
      bancoBom((c) => {
        if (c.tabela === 'plt_usuarios' && c.op === 'select') return { data: pessoa }
        if (c.tabela === 'plt_logs_atividade') return { error: RECUSA }
        return undefined
      }),
      async () => new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r' }), { status: 200 }),
    )
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'certa' })
    expect(r.status).toBe(200)
    expect(m.registro.join('\n')).toContain('plt_logs_atividade')
  })

  it('a regra do DESATIVADO continua: senha certa de quem foi desativado ouve que o acesso está desativado', async () => {
    const DESATIVADO = 'Seu acesso à plataforma está desativado. Fale com a liderança para voltar a entrar.'
    const m = montar(
      bancoBom((c) => (c.tabela === 'plt_usuarios' && c.op === 'select' ? { data: { ...pessoa, ativo: false } } : undefined)),
      async () => new Response(JSON.stringify({ msg: DESATIVADO }), { status: 403 }),
    )
    const r = await m.chamar({ acao: 'entrar', identificador: 'p', senha: 'certa' })
    expect(r.status).toBe(403)
    expect(r.corpo.erro).toBe(DESATIVADO)
  })
})

describe('as outras ações de entrada com o banco recusando: 503, nunca "incorreto" ou "não encontrado"', () => {
  const casos: [string, Record<string, unknown>][] = [
    ['pin-verificar', { identificador: 'pessoa', pin: '1234' }],
    ['pin-identificar', { pin: '1234' }],
    ['entrar-pin', { identificador: 'pessoa', pin: '1234' }],
    ['tablet-entrar', { pin: '12' }],
    ['setor-pin-conferir', { pin: '12' }],
    ['convite-info', { token: '0f8c6a4e-1b2c-4d3e-8f9a-0b1c2d3e4f5a' }],
    ['trocar-senha', { senha_nova: 'nova-senha-123' }],
    ['alterar-senha', { senha_atual: 'atual-123', senha_nova: 'nova-senha-123' }],
  ]
  it.each(casos)('%s', async (acao, dados) => {
    const m = montar(tudoRecusado)
    const r = await m.chamar({ acao, ...dados })
    expect(r.status).toBe(503)
    expect(r.corpo.codigo).toBe(CODIGO_INDISPONIVEL)
    expect(String(r.corpo.erro)).toMatch(/instabilidade/)
    expect(String(r.corpo.erro)).not.toMatch(/incorret|não encontrad|inválid|não confere/i)
    expect(m.contouTentativa()).toBe(false)
  })

  it('a sessão confere, a trava lê, mas a busca do PIN recusada: 503 sem contar tentativa (pin-identificar)', async () => {
    const m = montar(bancoBom((c) => (c.tabela === 'plt_usuarios' && c.filtros.some((f) => f[1] === 'pin_busca') ? { error: RECUSA } : undefined)))
    const r = await m.chamar({ acao: 'pin-identificar', pin: '1234' })
    expect(r.status).toBe(503)
    expect(m.contouTentativa()).toBe(false)
  })

  it('a trava lê, mas a busca do PIN do setor recusada: 503 sem contar tentativa (tablet-entrar)', async () => {
    const m = montar(bancoBom((c) => (c.tabela === 'plt_setor_pins' ? { error: RECUSA } : undefined)))
    const r = await m.chamar({ acao: 'tablet-entrar', pin: '12' })
    expect(r.status).toBe(503)
    expect(m.contouTentativa()).toBe(false)
  })

  it('a trava lê, mas a busca do usuário recusada: 503 sem contar tentativa (entrar-pin)', async () => {
    const m = montar(bancoBom((c) => (c.tabela === 'plt_usuarios' ? { error: RECUSA } : undefined)))
    const r = await m.chamar({ acao: 'entrar-pin', identificador: 'pessoa', pin: '1234' })
    expect(r.status).toBe(503)
    expect(m.contouTentativa()).toBe(false)
  })

  it('a troca obrigatória: a senha mudou, mas marcar "senha trocada" falhou — 503 (antes passava calado)', async () => {
    const m = montar(bancoBom((c) => (c.tabela === 'plt_usuarios' && c.op === 'update' ? { error: RECUSA } : undefined)))
    const r = await m.chamar({ acao: 'trocar-senha', senha_nova: 'nova-senha-123' })
    expect(r.status).toBe(503)
  })

  it('as ações de PIN dizem que o PIN não foi recusado', async () => {
    const m = montar(tudoRecusado)
    const r = await m.chamar({ acao: 'tablet-entrar', pin: '12' })
    expect(r.corpo.erro).toBe(FRASE_INSTABILIDADE_PIN)
  })

  it('o servidor de login fora do ar ao conferir a sessão: 503, não "sessão inválida"', async () => {
    const m = montar(bancoBom())
    m.usuarioDoToken.value = { data: { user: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'fetch failed' } }
    const r = await m.chamar({ acao: 'pin-identificar', pin: '1234' })
    expect(r.status).toBe(503)
  })

  it('o token recusado de verdade continua "sessão inválida"', async () => {
    const m = montar(bancoBom())
    m.usuarioDoToken.value = { data: { user: null }, error: { name: 'AuthApiError', status: 403, message: 'token expired' } }
    const r = await m.chamar({ acao: 'pin-identificar', pin: '1234' })
    expect(r.status).toBe(401)
    expect(String(r.corpo.erro)).toMatch(/sessão inválida/i)
  })

  it('a senha atual errada no Meu Perfil continua "não confere"; o servidor de login fora, 503', async () => {
    const errada = montar(bancoBom((c) => (c.tabela === 'plt_usuarios' && c.filtros.some((f) => f[1] === 'id') ? { data: { email: 'p@x.com' } } : undefined)))
    const r1 = await errada.chamar({ acao: 'alterar-senha', senha_atual: 'errada-1', senha_nova: 'nova-senha-123' })
    expect(r1.status).toBe(401)
    expect(r1.corpo.erro).toBe('A senha atual não confere.')

    const fora = montar(
      bancoBom((c) => (c.tabela === 'plt_usuarios' && c.filtros.some((f) => f[1] === 'id') ? { data: { email: 'p@x.com' } } : undefined)),
      async () => new Response('', { status: 503 }),
    )
    const r2 = await fora.chamar({ acao: 'alterar-senha', senha_atual: 'certa-1', senha_nova: 'nova-senha-123' })
    expect(r2.status).toBe(503)
  })
})

describe('as ações de PIN e tablet — o erro de verdade continua contando', () => {
  it('tablet-entrar com PIN que não existe: "PIN não encontrado" e conta tentativa (aparelho e geral)', async () => {
    const m = montar(bancoBom())
    const r = await m.chamar({ acao: 'tablet-entrar', pin: '12' })
    expect(r.status).toBe(401)
    expect(String(r.corpo.erro)).toMatch(/PIN não encontrado/)
    const travas = m.consultas.filter((c) => c.tabela === 'plt_pin_tentativas' && c.op === 'upsert')
    expect(travas.map((c) => (c.valores as { chave: string }).chave)).toEqual(['ip:10.0.0.1', 'tablet:geral'])
  })

  it('pin-verificar com PIN errado: "incorretos" e conta tentativa', async () => {
    const m = montar(
      bancoBom((c) =>
        c.tabela === 'plt_usuarios' && c.filtros.some((f) => f[1] === 'usuario')
          ? { data: { id: 'x', nome: 'X', matricula: 'MDM-1', papel: 'operador', pin_hash: 'pbkdf2$1$AAAA$AAAA', ativo: true } }
          : undefined,
      ),
    )
    const r = await m.chamar({ acao: 'pin-verificar', identificador: 'x', pin: '1234' })
    expect(r.status).toBe(401)
    expect(String(r.corpo.erro)).toMatch(/incorretos/)
    expect(m.contouTentativa()).toBe(true)
  })

  it('convite que não existe continua "Convite não encontrado." (404)', async () => {
    const m = montar(bancoBom())
    const r = await m.chamar({ acao: 'convite-info', token: '0f8c6a4e-1b2c-4d3e-8f9a-0b1c2d3e4f5a' })
    expect(r.status).toBe(404)
  })
})

describe('erro da regra × erro do servidor', () => {
  it('único repetido, dado fora do formato e a regra do banco são da REGRA; o resto é queda', () => {
    expect(ehErroDaRegra({ code: '23505' })).toBe(true)
    expect(ehErroDaRegra({ code: '22P02' })).toBe(true)
    expect(ehErroDaRegra({ code: 'P0001' })).toBe(true)
    expect(ehErroDaRegra({ code: 'PGRST303' })).toBe(false)
    expect(ehErroDaRegra({ message: 'TypeError: fetch failed' })).toBe(false)
    expect(ehErroDaRegra({ code: '42501' })).toBe(false)
  })
})
