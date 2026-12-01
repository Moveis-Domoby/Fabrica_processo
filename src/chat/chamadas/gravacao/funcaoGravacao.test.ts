// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import {
  MSG_EMAIL_NAO_SAIU,
  MSG_N8N_FORA,
  MSG_SEM_LOGIN,
  MSG_SEM_N8N,
  limparTitulo,
  nomeDoArquivo,
  resumoDaSessao,
  sessaoDoGoogle,
  tratarPedido,
  zerarDisjuntor,
} from '../../../../supabase/functions/chat-gravacao/nucleo.ts'
import type { AmbienteGravacao } from '../../../../supabase/functions/chat-gravacao/nucleo.ts'
import { EnvioRetomavel, respostaDoN8n, ErroDeRede } from './envioRetomavel'
import type { Transporte } from './envioRetomavel'
import { GoogleSimulado, MULTIPLO } from './googleSimulado'

/**
 * SESSAO-64 — a função do servidor `chat-gravacao`, sem Deno: o token
 * (simulado), o banco (simulado), o n8n (SIMULADO, com os 3 fluxos: abrir,
 * concluir, parte) e o Google (o simulado da sessão retomável). Nenhum valor
 * de conta de verdade.
 */
const EU = '11111111-2222-3333-4444-555555555555'
const N8N = { url: 'https://n8n.teste/webhook/plt-gravacao', segredo: 'segredo-de-teste' }
const ORIGEM = 'https://sistema-domoby.vercel.app'

interface PedidoN8n {
  caminho: string
  segredo: string | null
  corpo: Record<string, unknown> | null
  cabecalhos: Headers
  bytes: number
}

const LINHA = {
  gravacao_id: 42,
  chamada_id: 7,
  conversa_id: 3,
  video: true,
  destino: 'contato@domoby.com.br',
  externo: false,
  email_padrao: 'contato@domoby.com.br',
  iniciada_em: '2026-12-01T17:05:09Z',
  titulo: 'Ana Souza e Bia Lima',
  eu_nome: 'Ana Souza',
}
const DADOS = {
  gravacao_id: 42,
  chamada_id: 7,
  video: true,
  destino: 'fulano@gmail.com',
  situacao: 'enviando',
  iniciada_em: '2026-12-01T17:05:09Z',
  parou_em: '2026-12-01T17:17:09Z',
  drive_arquivo_id: null,
  email_padrao: 'contato@domoby.com.br',
  titulo: 'Ana Souza e Bia Lima',
  gravada_por_nome: 'Ana Souza',
  participantes: ['Ana Souza', 'Bia Lima'],
}

function montar(troca: Partial<AmbienteGravacao> = {}, banco: Record<string, unknown> = {}) {
  const google = new GoogleSimulado()
  const rpcs: Array<{ nome: string; args: Record<string, unknown> }> = []
  const n8n: PedidoN8n[] = []
  let n8nFora = 0
  let n8nLento = false
  // SESSAO-67 (auditoria): o resumo da sessão que o banco guardou para a gravação
  let resumoLigado: string | null = null
  const buscarN8n = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada)
    const cab = new Headers(init?.headers)
    const caminho = url.split('/').at(-1)!
    if (n8nLento) {
      await new Promise((_, rej) =>
        init?.signal?.addEventListener('abort', () =>
          rej(Object.assign(new Error('t'), { name: 'TimeoutError' })),
        ),
      )
    }
    if (n8nFora > 0) {
      n8nFora -= 1
      throw new TypeError('fetch failed')
    }
    if (cab.get('x-plt-segredo') !== N8N.segredo)
      return new Response('{"erro":"segredo"}', { status: 403 })
    if (caminho === 'parte') {
      const bytes = new Uint8Array(await new Response(init!.body as BodyInit).arrayBuffer())
      n8n.push({
        caminho,
        segredo: cab.get('x-plt-segredo'),
        corpo: null,
        cabecalhos: cab,
        bytes: bytes.byteLength,
      })
      // o fluxo "repassar parte" faz o PUT no Google e devolve o que ele disse
      const r = google.responder(
        'PUT',
        cab.get('x-plt-sessao')!,
        { 'content-range': cab.get('x-plt-faixa') },
        bytes,
      )
      if (r.perdida) return new Response(null, { status: 502 })
      const ate = /bytes=0-(\d+)/.exec(r.cabecalhos.Range ?? '')
      return Response.json({
        status: r.status,
        recebido_ate: ate ? Number(ate[1]) + 1 : null,
        arquivo_id: r.corpo ? ((JSON.parse(r.corpo) as { id?: string }).id ?? null) : null,
      })
    }
    const corpo = JSON.parse(String(init?.body)) as Record<string, unknown>
    n8n.push({ caminho, segredo: cab.get('x-plt-segredo'), corpo, cabecalhos: cab, bytes: 0 })
    if (caminho === 'abrir') {
      return Response.json({
        sessao: google.abrir(
          String(corpo.nome_arquivo),
          String(corpo.mime),
          (corpo.origem as string) ?? null,
        ),
      })
    }
    if (caminho === 'concluir') {
      const id = (corpo.arquivo_id as string) ?? `arquivoAchadoPelaSessao_${n8n.length}`
      return Response.json({ arquivo_id: id, link: `https://drive.google.com/file/d/${id}/view` })
    }
    return new Response(null, { status: 404 })
  }) as typeof fetch
  const amb: AmbienteGravacao = {
    conferirToken: async (t) => (t === 'token-bom' ? EU : null),
    rpc: async (nome, args) => {
      rpcs.push({ nome, args })
      const r = banco[nome]
      if (r && typeof r === 'object' && 'erro' in (r as object))
        return { data: null, error: (r as { erro: never }).erro }
      if (r !== undefined) return { data: r, error: null }
      if (nome === 'plt_fn_chat_gravacao_iniciar') return { data: LINHA, error: null }
      if (nome === 'plt_fn_chat_gravacao_dados') return { data: { ...DADOS, sessao_resumo: resumoLigado }, error: null }
      if (nome === 'plt_fn_chat_gravacao_sessao') {
        resumoLigado = String(args.p_resumo)
        return { data: null, error: null }
      }
      return {
        data: { gravacao_id: 42, situacao: nome.endsWith('concluir') ? 'concluida' : 'falhou' },
        error: null,
      }
    },
    n8n: N8N,
    modo: 'direto',
    buscar: buscarN8n,
    esperar: async () => undefined,
    agoraMs: () => Date.parse('2026-12-01T17:00:00Z'),
    ...troca,
  }
  const pedir = (corpo: unknown, cab: Record<string, string> = {}) =>
    tratarPedido(
      'POST',
      'https://x.supabase.co/functions/v1/chat-gravacao',
      new Headers({ Authorization: 'Bearer token-bom', Origin: ORIGEM, ...cab }),
      JSON.stringify(corpo),
      amb,
    )
  return {
    google,
    rpcs,
    n8n,
    amb,
    pedir,
    foraDoAr: (n: number) => (n8nFora = n),
    /** liga a sessão à gravação, como o "iniciar" faz no banco */
    ligar: async (sessao: string) => {
      resumoLigado = await resumoDaSessao(sessao)
      return sessao
    },
    lento: () => (n8nLento = true),
  }
}

beforeEach(() => zerarDisjuntor())

describe('chat-gravacao · iniciar', () => {
  it('sem token: 401 com mensagem humana; sem os segredos do n8n: 503 sem tocar no banco', async () => {
    const t = montar()
    const r = await tratarPedido(
      'POST',
      'https://x/f',
      new Headers({ Authorization: 'Bearer ruim' }),
      '{}',
      t.amb,
    )
    expect(r).toEqual({ status: 401, corpo: { erro: MSG_SEM_LOGIN } })
    const s = montar({ n8n: null })
    const r2 = await s.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r2.status).toBe(503)
    expect((r2.corpo as { erro: string }).erro).toBe(MSG_SEM_N8N)
    expect(s.rpcs).toHaveLength(0)
  })

  it('confere no banco, pede a sessão ao n8n com a ORIGEM do site e o nome do arquivo; devolve a sessão do Google', async () => {
    const t = montar()
    const r = await t.pedir({
      acao: 'iniciar',
      chamada_id: 7,
      destino: 'Fulano@Gmail.com',
      confirmou_externo: true,
      formato: 'mp4',
    })
    expect(r.status).toBe(200)
    expect(t.rpcs[0]).toEqual({
      nome: 'plt_fn_chat_gravacao_iniciar',
      args: {
        p_auth: EU,
        p_chamada_id: 7,
        p_destino: 'Fulano@Gmail.com',
        p_confirmou_externo: true,
      },
    })
    const abrir = t.n8n[0]
    expect(abrir.caminho).toBe('abrir')
    expect(abrir.segredo).toBe(N8N.segredo) // o webhook é protegido pelo segredo
    expect(abrir.corpo).toEqual({
      gravacao_id: 42,
      nome_arquivo: '2026-12-01 14h05 · Ana Souza e Bia Lima · vídeo.mp4', // hora de Natal
      pasta_mes: '2026-12',
      mime: 'video/mp4',
      origem: ORIGEM,
    })
    const c = r.corpo as { sessao: string; modo: string; mime: string }
    expect(sessaoDoGoogle(c.sessao)).toBe(true)
    expect(c.modo).toBe('direto')
    expect(t.google.sessoes.get('sessaoTeste1')!.origem).toBe(ORIGEM)
  })

  it('o banco recusa (e-mail de fora sem confirmar, alguém já gravando…): a mensagem humana dele volta, sem chamar o n8n', async () => {
    const t = montar(
      {},
      {
        plt_fn_chat_gravacao_iniciar: {
          erro: {
            code: '23514',
            message: 'Este e-mail não é da Domoby. Confirme para enviar mesmo assim.',
          },
        },
      },
    )
    const r = await t.pedir({
      acao: 'iniciar',
      chamada_id: 7,
      destino: 'x@gmail.com',
      formato: 'webm',
    })
    expect(r).toEqual({
      status: 409,
      corpo: { erro: 'Este e-mail não é da Domoby. Confirme para enviar mesmo assim.' },
    })
    expect(t.n8n).toHaveLength(0)
  })

  it('n8n fora do ar: tenta 3 vezes com espera crescente, marca a gravação como falha (o selo some) e responde humano', async () => {
    const t = montar()
    const esperas: number[] = []
    t.amb.esperar = async (ms) => void esperas.push(ms)
    t.foraDoAr(3)
    const r = await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r).toEqual({ status: 503, corpo: { erro: MSG_N8N_FORA } })
    expect(esperas).toEqual([500, 1000])
    expect(t.rpcs.map((x) => x.nome)).toEqual([
      'plt_fn_chat_gravacao_iniciar',
      'plt_fn_chat_gravacao_falhar',
    ])
  })

  it('n8n lento: o tempo-limite corta (não segura a pessoa) e conta como falha', async () => {
    const t = montar({ tempoLimiteMs: 30 })
    t.lento()
    const r = await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r.status).toBe(503)
  })

  it('o disjuntor: depois de 3 pedidos sem n8n, para de tentar por um minuto (resposta na hora)', async () => {
    const t = montar()
    t.foraDoAr(1000)
    for (let i = 0; i < 3; i++) await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    const antes = t.n8n.length
    const r = await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r.status).toBe(503)
    expect(t.n8n.length).toBe(antes) // nem tentou
  })

  it('o n8n devolve um endereço que não é do Google: recusado (ninguém manda a gravação para outro lugar)', async () => {
    const t = montar({
      buscar: (async () =>
        Response.json({ sessao: 'https://malicioso.example/upload' })) as typeof fetch,
    })
    const r = await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r.status).toBe(503)
    expect(t.rpcs.at(-1)!.nome).toBe('plt_fn_chat_gravacao_falhar')
  })

  it('sem a origem do site (Origin) no envio direto: 400 — sem ela o Google recusaria o navegador', async () => {
    const t = montar()
    const r = await tratarPedido(
      'POST',
      'https://x/f',
      new Headers({ Authorization: 'Bearer token-bom' }),
      JSON.stringify({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' }),
      t.amb,
    )
    expect(r.status).toBe(400)
  })

  it('SESSAO-67 (auditoria): ao iniciar, a sessão do Google fica ligada à gravação pelo resumo sha-256', async () => {
    const t = montar()
    const r = await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'mp4' })
    expect(r.status).toBe(200)
    const sessao = (r.corpo as { sessao: string }).sessao
    const ligou = t.rpcs.find((x) => x.nome === 'plt_fn_chat_gravacao_sessao')!
    expect(ligou.args).toEqual({ p_auth: EU, p_gravacao_id: 42, p_resumo: await resumoDaSessao(sessao) })
    expect(String(ligou.args.p_resumo)).toMatch(/^[0-9a-f]{64}$/)
  })

  it('formato desconhecido: 400', async () => {
    const t = montar()
    expect((await t.pedir({ acao: 'iniciar', chamada_id: 7, formato: 'avi' })).status).toBe(400)
  })
})

describe('chat-gravacao · concluir e falhar', () => {
  it('concluir: o n8n compartilha com o e-mail digitado e manda o e-mail (com os dados da plataforma); grava o id', async () => {
    const t = montar()
    const sessao = await t.ligar(t.google.abrir('a.mp4', 'video/mp4'))
    const r = await t.pedir({
      acao: 'concluir',
      gravacao_id: 42,
      tamanho: 5000,
      duracao_s: 720.4,
      // SESSAO-67 (auditoria): o id que o navegador manda é ignorado
      arquivo_id: 'arquivoDoGoogle_123',
      sessao,
    })
    expect(r.status).toBe(200)
    const c = t.n8n.find((p) => p.caminho === 'concluir')!.corpo!
    expect(c).toMatchObject({
      gravacao_id: 42,
      interrompida: false,
      arquivo_id: null,
      sessao,
      destino: 'fulano@gmail.com',
      email_padrao: 'contato@domoby.com.br',
      compartilhar: true,
      gravada_por: 'Ana Souza',
      duracao_s: 720,
      participantes: ['Ana Souza', 'Bia Lima'],
    })
    expect(t.rpcs.at(-1)).toEqual({
      nome: 'plt_fn_chat_gravacao_concluir',
      args: {
        p_auth: EU,
        p_gravacao_id: 42,
        p_tamanho_bytes: 5000,
        p_drive_arquivo_id: 'arquivoAchadoPelaSessao_1',
      },
    })
    expect((r.corpo as { link: string }).link).toBe(
      'https://drive.google.com/file/d/arquivoAchadoPelaSessao_1/view',
    )
  })

  it('o navegador não leu o id (CORS): o n8n acha o arquivo pela sessão', async () => {
    const t = montar()
    const sessao = await t.ligar(t.google.abrir('a.mp4', 'video/mp4'))
    const r = await t.pedir({ acao: 'concluir', gravacao_id: 42, tamanho: 10, sessao })
    expect(r.status).toBe(200)
    expect(String(t.rpcs.at(-1)!.args.p_drive_arquivo_id)).toMatch(/^arquivoAchadoPelaSessao_/)
  })

  it('SESSAO-67 (auditoria): só o id do arquivo, sem a sessão desta gravação, não conclui nem chama o n8n', async () => {
    const t = montar()
    await t.ligar(t.google.abrir('a.mp4', 'video/mp4'))
    const r = await t.pedir({ acao: 'concluir', gravacao_id: 42, tamanho: 5000, arquivo_id: 'arquivoDoGoogle_123' })
    expect(r.status).toBe(400)
    expect(t.n8n).toHaveLength(0)
    expect(MSG_EMAIL_NAO_SAIU).toMatch(/Drive/)
  })

  it('SESSAO-67 (auditoria): a sessão de OUTRA gravação é recusada (403) sem chamar o n8n', async () => {
    const t = montar()
    await t.ligar(t.google.abrir('minha.mp4', 'video/mp4'))
    const alheia = t.google.abrir('alheia.mp4', 'video/mp4')
    const r = await t.pedir({ acao: 'concluir', gravacao_id: 42, tamanho: 5000, sessao: alheia })
    expect(r.status).toBe(403)
    expect(t.n8n).toHaveLength(0)
    expect(t.rpcs.some((x) => x.nome === 'plt_fn_chat_gravacao_concluir')).toBe(false)
  })

  it('n8n fora no fim, sem o id: 502 para tentar de novo (nada marcado como concluído sem o arquivo)', async () => {
    const t = montar()
    t.foraDoAr(3)
    const r = await t.pedir({
      acao: 'concluir',
      gravacao_id: 42,
      tamanho: 5000,
      sessao: await t.ligar(t.google.abrir('a', 'video/mp4')),
    })
    expect(r.status).toBe(502)
    expect((r.corpo as { tentar_de_novo: boolean }).tentar_de_novo).toBe(true)
    expect(t.rpcs.some((x) => x.nome === 'plt_fn_chat_gravacao_concluir')).toBe(false)
  })

  it('já concluída: devolve o link sem chamar o n8n de novo (idempotente)', async () => {
    const t = montar(
      {},
      {
        plt_fn_chat_gravacao_dados: {
          ...DADOS,
          situacao: 'concluida',
          drive_arquivo_id: 'jaEstavaLa_1234',
        },
      },
    )
    const r = await t.pedir({
      acao: 'concluir',
      gravacao_id: 42,
      tamanho: 5,
      sessao: t.google.abrir('a', 'video/mp4'),
    })
    expect(r.status).toBe(200)
    expect(t.n8n).toHaveLength(0)
  })

  it('falhar (a aba fechou no meio): marca no banco e pede ao n8n para fechar o que chegou e avisar', async () => {
    const t = montar()
    const sessao = await t.ligar(t.google.abrir('a', 'video/mp4'))
    const r = await t.pedir({ acao: 'falhar', gravacao_id: 42, sessao })
    expect(r.status).toBe(200)
    expect(t.rpcs.map((x) => x.nome)).toEqual([
      'plt_fn_chat_gravacao_dados',
      'plt_fn_chat_gravacao_falhar',
    ])
    expect(t.n8n[0].corpo).toMatchObject({ interrompida: true, sessao, arquivo_id: null })
  })

  it('SESSAO-67 (auditoria): "falhar" de novo (já terminada) ou com sessão alheia não chama o n8n', async () => {
    const t = montar({}, { plt_fn_chat_gravacao_dados: { ...DADOS, situacao: 'falhou' } })
    const sessao = t.google.abrir('a', 'video/mp4')
    expect((await t.pedir({ acao: 'falhar', gravacao_id: 42, sessao })).status).toBe(200)
    expect(t.n8n).toHaveLength(0)
    const u = montar()
    await u.ligar(u.google.abrir('minha', 'video/mp4'))
    expect((await u.pedir({ acao: 'falhar', gravacao_id: 42, sessao: u.google.abrir('alheia', 'video/mp4') })).status).toBe(200)
    expect(u.n8n).toHaveLength(0)
  })

  it('gravação de outra pessoa: o banco recusa e a função devolve 403', async () => {
    const t = montar(
      {},
      {
        plt_fn_chat_gravacao_dados: {
          erro: { code: '42501', message: 'Esta gravação não é sua.' },
        },
      },
    )
    const r = await t.pedir({ acao: 'falhar', gravacao_id: 42 })
    expect(r).toEqual({ status: 403, corpo: { erro: 'Esta gravação não é sua.' } })
  })
})

describe('chat-gravacao · plano B (as partes passam pela função e pelo n8n)', () => {
  function transporteB(t: ReturnType<typeof montar>, sessao: string): Transporte {
    const enviar = async (inicio: number, dados: Blob, total: number | null, consulta = false) => {
      const corpo = new Uint8Array(await dados.arrayBuffer())
      const r = await tratarPedido(
        'POST',
        `https://x.supabase.co/functions/v1/chat-gravacao?acao=parte&gravacao_id=42&inicio=${inicio}&total=${total ?? ''}${consulta ? '&consulta=1' : ''}`,
        new Headers({ Authorization: 'Bearer token-bom', 'x-plt-sessao': sessao }),
        corpo.buffer,
        t.amb,
      )
      if (r.status !== 200) throw new ErroDeRede(`http_${r.status}`)
      return respostaDoN8n(r.corpo as never, total === null ? inicio + dados.size : null)
    }
    return {
      enviar: (i, d, tt) => enviar(i, d, tt),
      consultar: () => enviar(0, new Blob([]), null, true),
    }
  }

  it('com a chave no plano B: a gravação inteira sobe pelo n8n, em partes de 256 kB × n, e retoma depois de queda', async () => {
    const t = montar({ modo: 'n8n' })
    const sessao = await t.ligar(t.google.abrir('b.webm', 'video/webm'))
    const envio = new EnvioRetomavel(transporteB(t, sessao), {
      parte: 2 * MULTIPLO,
      esperar: async () => undefined,
    })
    envio.acrescentar(new Blob([new Uint8Array(700 * 1024)]))
    await new Promise((r) => setTimeout(r, 20))
    t.foraDoAr(3) // uma volta inteira de tentativas do n8n cai
    envio.acrescentar(new Blob([new Uint8Array(500 * 1024)]))
    const fim = await envio.terminar()
    expect(fim.total).toBe(1200 * 1024)
    expect(fim.arquivoId).toBe('arquivoSimulado_sessaoTeste1')
    expect(t.google.arquivo('sessaoTeste1').byteLength).toBe(1200 * 1024)
    expect(t.n8n.every((p) => p.segredo === N8N.segredo)).toBe(true)
  })

  it('a parte do meio fora do múltiplo de 256 kB é recusada antes de ir ao n8n; no envio direto, "parte" nem existe', async () => {
    const t = montar({ modo: 'n8n' })
    const sessao = t.google.abrir('b', 'video/webm')
    const r = await tratarPedido(
      'POST',
      'https://x/f?acao=parte&gravacao_id=42&inicio=0&total=',
      new Headers({ Authorization: 'Bearer token-bom', 'x-plt-sessao': sessao }),
      new Uint8Array(1000).buffer,
      t.amb,
    )
    expect(r.status).toBe(400)
    const d = montar()
    const r2 = await tratarPedido(
      'POST',
      'https://x/f?acao=parte&gravacao_id=42&inicio=0&total=',
      new Headers({ Authorization: 'Bearer token-bom', 'x-plt-sessao': sessao }),
      new Uint8Array(MULTIPLO).buffer,
      d.amb,
    )
    expect(r2.status).toBe(400)
    expect(d.n8n).toHaveLength(0)
  })

  it('a sessão que não é do Google é recusada (o n8n nunca busca outro endereço)', async () => {
    const t = montar({ modo: 'n8n' })
    const r = await tratarPedido(
      'POST',
      'https://x/f?acao=parte&gravacao_id=42&inicio=0&total=10',
      new Headers({
        Authorization: 'Bearer token-bom',
        'x-plt-sessao': 'http://169.254.169.254/latest',
      }),
      new Uint8Array(10).buffer,
      t.amb,
    )
    expect(r.status).toBe(400)
    expect(t.n8n).toHaveLength(0)
  })
})

describe('o nome do arquivo', () => {
  it('hora de Natal, pasta do mês, voz ou vídeo, título limpo', () => {
    expect(nomeDoArquivo('2026-12-01T02:30:00Z', 'Montagem', false, 'webm')).toEqual({
      nome: '2026-11-30 23h30 · Montagem · voz.webm',
      pasta: '2026-11',
    })
    expect(limparTitulo('a/b\\c:d*e?"f<g>h|i\u0001 j')).toBe('a b c d e f g h i j')
    expect(limparTitulo('x'.repeat(200)).length).toBe(80)
    expect(limparTitulo('   ')).toBe('Conversa')
  })
})
