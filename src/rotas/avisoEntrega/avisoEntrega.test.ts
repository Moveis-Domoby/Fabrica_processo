/* eslint-disable @typescript-eslint/no-explicit-any -- os falsos da Interleads e do banco do teste */
// @vitest-environment node
// SESSAO-80: a mensagem da véspera, sem Deno e sem rede — a Interleads (fetch
// falso) e o banco (as portas em memória). Nenhuma chamada sai daqui.
import { describe, expect, it } from 'vitest'
import { criarInterleads } from '../../../supabase/functions/_shared/interleads.ts'
import {
  FONTES,
  catalogoDeModelos,
  faltasParaEnviar,
  resolverNomeInterleads,
  textoFinal,
  valoresDasVariaveis,
} from '../../../supabase/functions/_shared/interleads-puro.ts'
import {
  FONTES_VESPERA,
  LIMITE_BOTAO,
  MENSAGENS_PADRAO,
  acoesPadrao,
  botoesDoAviso,
  classificarResposta,
  dataPorExtenso,
  faltasDaVespera,
  fazPergunta,
  horaCurta,
  janelaDaRota,
  JANELAS_PADRAO,
  lerConfigAviso,
  motivoModeloNaoServe,
  periodo,
  problemasParaLigar,
  textoDoFluxo,
  valoresDaVespera,
} from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import { encerrarFluxos, rodadaDeAvisos } from '../../../supabase/functions/_shared/aviso-entrega.ts'
import { tratarAviso } from '../../../supabase/functions/aviso-entrega/nucleo.ts'
import { criarWebhook } from '../../../supabase/functions/webhook-interleads/nucleo.ts'
import { tratarPedido } from '../../../supabase/functions/interleads/nucleo.ts'

const CHAVE = 'chave-de-teste-80'

// ---------------------------------------------------------- a Interleads falsa
type Resp = { status?: number; corpo?: unknown } | 'cai'
function interleadsFalsa(rotas: Record<string, Resp | ((corpo: any) => Resp)>) {
  const pedidos: { rota: string; corpo: any }[] = []
  const buscar = (async (url: string, o: RequestInit) => {
    const caminho = decodeURIComponent(String(url).replace('https://il.teste/api/v1/accounts/48', ''))
    const rota = `${o.method} ${caminho}`
    const corpo = o.body ? JSON.parse(String(o.body)) : null
    pedidos.push({ rota, corpo })
    const achada = rotas[rota]
    if (achada === undefined) throw new Error(`rota não prevista no teste: ${rota}`)
    const r = typeof achada === 'function' ? achada(corpo) : achada
    if (r === 'cai') throw new TypeError('fetch failed')
    return new Response(JSON.stringify(r.corpo ?? {}), { status: r.status ?? 200 })
  }) as typeof fetch
  const api = criarInterleads({ chave: CHAVE, url: 'https://il.teste', contaId: 48, caixaId: 187, buscar })
  return { api, pedidos, rotas: () => pedidos.map((p) => p.rota) }
}

// ------------------------------------------------------------ o banco falso
function bancoFalso(portas: Record<string, (p: any) => unknown>, tabelas: Record<string, any[]> = {}) {
  const chamadas: { nome: string; p: any }[] = []
  const rpc = (nome: string, p: Record<string, unknown>) => {
    chamadas.push({ nome, p })
    // SESSAO-74/76c: a pergunta ao motor (a pessoa do login com alguma das permissões; o "sair" diz se está num teste)
    if (nome === 'plt_fn_servidor_pode' || nome === 'plt_fn_servidor_pode_sair') {
      const quem = (tabelas.plt_usuarios ?? []).find(
        (u: any) => u.auth_user_id === p.p_auth && u.ativo && (p.p_codigos as string[]).some((c) => (u.permissoes ?? (u.papel === 'admin' ? [c] : [])).includes(c)),
      )
      if (nome === 'plt_fn_servidor_pode_sair')
        return Promise.resolve({ data: quem ? { pessoa_id: quem.id, no_teste: !!quem.espiao_sessao } : null, error: null })
      return Promise.resolve({ data: quem?.id ?? null, error: null })
    }
    const f = portas[nome]
    if (!f) return Promise.resolve({ data: null, error: { message: `porta não prevista: ${nome}` } })
    return Promise.resolve({ data: f(p), error: null })
  }
  const from = (tabela: string) => {
    const linhas = (tabelas[tabela] ??= [])
    const filtros: ((l: any) => boolean)[] = []
    let um = false
    let nova: any = null
    const q: any = {
      select: () => q,
      eq: (c: string, v: unknown) => (filtros.push((l) => l[c] === v), q),
      in: (c: string, v: unknown[]) => (filtros.push((l) => v.includes(l[c])), q),
      not: () => q,
      or: () => q,
      order: () => q,
      limit: () => q,
      maybeSingle: () => ((um = true), q),
      insert: (l: any) => ((nova = l), q),
      update: () => q,
      then: (ok: (r: unknown) => unknown) => {
        if (nova) {
          linhas.push(nova)
          return Promise.resolve({ data: null, error: null }).then(ok)
        }
        const achadas = linhas.filter((l) => filtros.every((f) => f(l)))
        return Promise.resolve({ data: um ? (achadas[0] ?? null) : achadas, error: null }).then(ok)
      },
    }
    return q
  }
  return { banco: { rpc, from } as any, chamadas, fatos: () => chamadas.filter((c) => c.nome === 'plt_fn_aviso_entrega_anotar').map((c) => c.p.p_tipo) }
}

const TEXTO_MODELO = 'Olá, {{1}}! 👋\nSua entrega Domoby já está programada 🚚\n\n📦 Pedido {{2}}\n📅 Amanhã, {{3}}\n⏰ Entre {{4}} e {{5}}'
const BOTOES = acoesPadrao(['Confirmo', 'Preciso remarcar', 'Outro assunto'])
const MODELO = {
  nome: 'entrega_amanha_janela',
  idioma: 'pt_BR',
  categoria: 'UTILITY',
  texto: TEXTO_MODELO,
  variaveis: {
    1: { fonte: 'primeiro_nome' },
    2: { fonte: 'entrega_numero' },
    3: { fonte: 'entrega_data' },
    4: { fonte: 'janela_inicio' },
    5: { fonte: 'janela_fim' },
  },
  botoes: BOTOES,
}
const CAIXA = {
  corpo: {
    message_templates: [
      {
        name: MODELO.nome,
        status: 'APPROVED',
        category: 'UTILITY',
        language: 'pt_BR',
        components: [
          { type: 'BODY', text: TEXTO_MODELO },
          { type: 'BUTTONS', buttons: BOTOES.map((b) => ({ type: 'QUICK_REPLY', text: b.titulo })) },
        ],
      },
    ],
  },
}
const CONTATO = { id: 5, name: 'Ana Souza', phone_number: '+5584999990001', contact_inboxes: [{ source_id: '5584999990001', inbox: { id: 187 } }] }
const AVISO = {
  id: 11,
  modo: 'producao',
  dia_entrega: '2026-12-11',
  rota: 1,
  telefone: '84999990001',
  cliente_nome: 'ANA SOUZA',
  numeros: [14038, 14096],
  endereco_curto: 'Rua das Dunas, 80 · Ponta Negra',
  janela_inicio: '08:30',
  janela_fim: '12:30',
  contato_id: null,
  incerto: false,
}

describe('as regras da véspera', () => {
  it('horas, janela, data e período', () => {
    expect([horaCurta('08:30'), horaCurta('12:30'), horaCurta('13:00'), horaCurta('')]).toEqual(['8h30', '12h30', '13h', ''])
    expect(janelaDaRota(JANELAS_PADRAO, 1)).toEqual({ inicio: '08:30', fim: '12:30' })
    expect(janelaDaRota(JANELAS_PADRAO, 2)).toEqual({ inicio: '14:30', fim: '18:30' })
    expect(janelaDaRota(JANELAS_PADRAO, 3)).toEqual({ inicio: '14:30', fim: '18:30' })
    // o "Sai às" muda a janela: a Rota 1 ajustada para 13h manda "entre 13h e 17h"
    const j = janelaDaRota(JANELAS_PADRAO, 1, '13:00')
    expect([horaCurta(j.inicio), horaCurta(j.fim)]).toEqual(['13h', '17h'])
    expect(dataPorExtenso('2026-12-11')).toBe('sexta-feira (11/12)')
    expect([periodo('08:30'), periodo('14:30')]).toEqual(['manhã', 'tarde'])
  })

  it('nenhum texto padrão do fluxo faz pergunta, e todo botão cabe no WhatsApp', () => {
    const textos = [
      MENSAGENS_PADRAO.confirma,
      MENSAGENS_PADRAO.nao_confirma,
      MENSAGENS_PADRAO.outro_assunto.texto,
      MENSAGENS_PADRAO.loja,
      MENSAGENS_PADRAO.logistica,
      MENSAGENS_PADRAO.lembrete,
    ]
    expect(textos.some(fazPergunta)).toBe(false)
    for (const b of [MENSAGENS_PADRAO.outro_assunto.botao_loja, MENSAGENS_PADRAO.outro_assunto.botao_logistica])
      expect(b.length).toBeLessThanOrEqual(LIMITE_BOTAO)
  })

  it('o catálogo traz os botões; modelo sem botão ou com botão grande é recusado, com a explicação', () => {
    const [m] = catalogoDeModelos(CAIXA.corpo.message_templates as any)
    expect(m.botoes).toEqual(['Confirmo', 'Preciso remarcar', 'Outro assunto'])
    expect(motivoModeloNaoServe(m)).toBeNull()
    expect(motivoModeloNaoServe({ ...m, botoes: [] })).toMatch(/não tem botão de resposta rápida/)
    expect(motivoModeloNaoServe({ ...m, botoes: ['Desejo falar com a logística'] })).toMatch(/passa de 20 letras/)
    expect(acoesPadrao(['a', 'b', 'c', 'd']).map((b) => b.acao)).toEqual(['confirma', 'nao_confirma', 'outro_assunto', 'nenhuma'])
  })

  it('o texto do modelo: dois pedidos juntos, a data, a janela', () => {
    const dados = { ...AVISO, nome_interleads: null }
    const valores = valoresDaVespera(MODELO as any, dados)
    expect(textoFinal(TEXTO_MODELO, valores)).toBe(
      'Olá, Ana! 👋\nSua entrega Domoby já está programada 🚚\n\n📦 Pedido 14038 e 14096\n📅 Amanhã, sexta-feira (11/12)\n⏰ Entre 8h30 e 12h30',
    )
    expect(faltasDaVespera(MODELO as any, dados)).toEqual([])
    const comEndereco = { ...MODELO, texto: 'Oi {{1}}, {{2}}', variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'endereco_curto' } } }
    expect(faltasDaVespera(comEndereco as any, { ...dados, endereco_curto: null })).toEqual(['Sem endereço no pedido'])
    expect(faltasDaVespera(MODELO as any, { ...dados, cliente_nome: 'Consumidor Final' })).toEqual(['O nome não parece de pessoa'])
    expect(FONTES_VESPERA.map((f) => f.rotulo).slice(0, 4)).toEqual([
      'Primeiro nome do pedido',
      'Nome completo do pedido',
      'Primeiro nome na Interleads',
      'Nome completo na Interleads',
    ])
  })

  it('as mensagens do fluxo com os marcadores', () => {
    expect(textoDoFluxo(MENSAGENS_PADRAO.confirma, AVISO)).toBe(
      'Obrigado, Ana! ✅ Sua entrega está confirmada para sexta-feira (11/12), entre 8h30 e 12h30. Se algo mudar, avisamos por aqui. 🚚',
    )
  })

  it('o toque num botão é reconhecido sem acento, maiúscula nem espaço sobrando; o resto é texto', () => {
    const botoes = botoesDoAviso(BOTOES, MENSAGENS_PADRAO.outro_assunto)
    expect(classificarResposta('  CONFIRMO ', botoes)).toBe('confirma')
    expect(classificarResposta('Preciso Remarcar', botoes)).toBe('nao_confirma')
    expect(classificarResposta('outro assunto', botoes)).toBe('outro_assunto')
    expect(classificarResposta('Falar com a loja', botoes)).toBe('loja')
    expect(classificarResposta('falar com logistica', botoes)).toBe('logistica')
    expect(classificarResposta('que horas chega?', botoes)).toBe('texto')
    expect(classificarResposta('', botoes)).toBe('texto')
  })

  it('a configuração: o que não foi mudado vem do padrão; ligar pede o essencial', () => {
    const c = lerConfigAviso({})
    expect(c.situacao).toBe('desligada')
    expect(c.horario).toBe('18:15')
    expect(c.conversa.etiquetas_envio).toEqual(['agente-off'])
    expect(problemasParaLigar(c, 'producao')).toContain('Escolha o modelo.')
    expect(problemasParaLigar({ ...c, modelo: MODELO as any }, 'producao')).toEqual([])
    expect(problemasParaLigar({ ...c, modelo: MODELO as any }, 'teste')).toContain('Escolha pelo menos um contato para o teste.')
  })
})

describe('os dois nomes (disparo e véspera)', () => {
  it('o rótulo diz de onde vem o nome', () => {
    expect(FONTES.slice(0, 4).map((f) => f.rotulo)).toEqual([
      'Primeiro nome no sistema',
      'Nome completo no sistema',
      'Primeiro nome na Interleads',
      'Nome completo na Interleads',
    ])
  })
  it('com o nome na Interleads, usa o de lá; sem contato ou com nome estranho, o do sistema e o porquê', () => {
    expect(resolverNomeInterleads('Ana Paula', 'ANA SOUZA')).toEqual({ nome: 'Ana Paula', reserva: null })
    expect(resolverNomeInterleads(null, 'ANA SOUZA').reserva).toMatch(/não existe na Interleads/)
    expect(resolverNomeInterleads('+55 84 9999-0001', 'ANA SOUZA').nome).toBe('ANA SOUZA')
    const modelo = { texto: 'Oi, {{1}} e {{2}}', variaveis: { 1: { fonte: 'primeiro_nome_interleads' as const }, 2: { fonte: 'primeiro_nome' as const } } }
    expect(textoFinal(modelo.texto, valoresDasVariaveis(modelo, 'ANA SOUZA', null, 'Paula Lima'))).toBe('Oi, Paula e Ana')
    // nenhum dos dois serve: não sai
    expect(faltasParaEnviar({ ...modelo, texto: 'Oi, {{1}}' }, '123', null, '123')).toContain('O nome não tem letras')
  })
  it('o modelo já salvo manda o mesmo texto de antes (as escolhas antigas valem como "no sistema")', () => {
    const antigo = { texto: 'Oi, {{nome}}!', variaveis: { nome: { fonte: 'primeiro_nome' as const } } }
    expect(textoFinal(antigo.texto, valoresDasVariaveis(antigo, 'ANA SOUZA', null))).toBe('Oi, Ana!')
    expect(textoFinal(antigo.texto, valoresDasVariaveis(antigo, 'ANA SOUZA', null, 'Outra Pessoa'))).toBe('Oi, Ana!')
  })
})

// --------------------------------------------------------------- a rodada
const baseRotas = (extra: Record<string, Resp | ((c: any) => Resp)> = {}) => ({
  'GET /inboxes/187': CAIXA,
  'GET /contacts/search?q=+5584999990001': { corpo: { payload: [CONTATO] } },
  'GET /contacts/search?q=+558499990001': { corpo: { payload: [] } },
  'GET /contacts/5/conversations': { corpo: { payload: [] } },
  'POST /conversations': { corpo: { id: 77, messages: [{ id: 901, message_type: 1, content: 'x', additional_attributes: { template_params: { name: 'entrega_amanha_janela' } } }] } },
  'GET /conversations/77/labels': { corpo: { payload: ['vip'] } },
  'POST /conversations/77/labels': {},
  ...extra,
})
const preparo = (avisos: any[], situacao = 'producao', modelo: any = MODELO) => ({
  plt_fn_aviso_entrega_preparar: () => ({ situacao, modelo, mensagens: {}, conversa: { etiquetas_envio: ['agente-off'] }, avisos }),
  plt_fn_aviso_entrega_anotar: () => true,
  plt_fn_aviso_entrega_fim_rodada: () => 'fim',
})
const semEspera = { intervaloMs: 0, dormir: async () => {} }

describe('a rodada das 18h15', () => {
  it('desligada: nada sai e nada é chamado na Interleads', async () => {
    const il = interleadsFalsa({})
    const b = bancoFalso(preparo([], 'desligada'))
    const r = await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(r.situacao).toBe('desligada')
    expect(il.pedidos).toEqual([])
  })

  it('manda o modelo com as variáveis, põe a agente-off somada às etiquetas e guarda quem pôs', async () => {
    const il = interleadsFalsa(baseRotas())
    const b = bancoFalso(preparo([AVISO]))
    const r = await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(r.enviados).toBe(1)
    const envio = il.pedidos.find((p) => p.rota === 'POST /conversations')!.corpo
    expect(envio.message.template_params.name).toBe('entrega_amanha_janela')
    expect(envio.message.template_params.processed_params.body).toEqual({
      1: 'Ana',
      2: '14038 e 14096',
      3: 'sexta-feira (11/12)',
      4: '8h30',
      5: '12h30',
    })
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip', 'agente-off'] })
    expect(b.fatos()).toEqual(['enviando', 'enviado'])
    const enviado = b.chamadas.find((c) => c.p.p_tipo === 'enviado')!.p.p_dados
    expect(enviado).toMatchObject({ conversa_id: 77, mensagem_id: 901, agente_off_ja_estava: false, agente_off_posta: true })
    expect(b.chamadas.at(-1)!.nome).toBe('plt_fn_aviso_entrega_fim_rodada')
  })

  it('a agente-off que já estava: a plataforma não se diz dona dela', async () => {
    const il = interleadsFalsa(baseRotas({ 'GET /conversations/77/labels': { corpo: { payload: ['agente-off'] } } }))
    const b = bancoFalso(preparo([AVISO]))
    await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(il.rotas()).not.toContain('POST /conversations/77/labels')
    expect(b.chamadas.find((c) => c.p.p_tipo === 'enviado')!.p.p_dados).toMatchObject({ agente_off_ja_estava: true, agente_off_posta: false })
  })

  it('falta o dado: não sai para aquele cliente e o motivo fica registrado', async () => {
    const il = interleadsFalsa(baseRotas())
    const b = bancoFalso(preparo([{ ...AVISO, cliente_nome: 'Consumidor Final' }]))
    const r = await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(r.falharam).toBe(1)
    expect(il.pedidos).toEqual([])
    expect(b.chamadas.find((c) => c.p.p_tipo === 'falhou')!.p.p_dados.motivo).toMatch(/não parece de pessoa/)
  })

  it('a Interleads fora do ar: tenta de novo depois (com o contato guardado)', async () => {
    const il = interleadsFalsa(baseRotas({ 'POST /conversations': 'cai' }))
    const b = bancoFalso(preparo([AVISO]))
    const r = await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(r.tentar_depois).toBe(1)
    expect(b.chamadas.find((c) => c.p.p_tipo === 'tentar_depois')!.p.p_dados).toMatchObject({ contato_id: 5 })
  })

  it('reivindicação recusada (outra rodada pegou): não manda', async () => {
    const il = interleadsFalsa(baseRotas())
    const b = bancoFalso({ ...preparo([AVISO]), plt_fn_aviso_entrega_anotar: () => false })
    await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(il.pedidos).toEqual([])
  })

  it('nome na Interleads: usa o do contato; nome estranho lá cai no do sistema e registra', async () => {
    const modelo = { ...MODELO, variaveis: { ...MODELO.variaveis, 1: { fonte: 'primeiro_nome_interleads' } } }
    const il = interleadsFalsa(baseRotas())
    const b = bancoFalso(preparo([AVISO], 'producao', modelo))
    await rodadaDeAvisos(b.banco, il.api, { criar: true, ...semEspera })
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations')!.corpo.message.template_params.processed_params.body[1]).toBe('Ana')
    const il2 = interleadsFalsa(
      baseRotas({ 'GET /contacts/search?q=+5584999990001': { corpo: { payload: [{ ...CONTATO, name: '+55 84 99999-0001' }] } } }),
    )
    const b2 = bancoFalso(preparo([{ ...AVISO, cliente_nome: 'ANA SOUZA' }], 'producao', modelo))
    await rodadaDeAvisos(b2.banco, il2.api, { criar: true, ...semEspera })
    expect(b2.fatos()).toContain('nome_interleads_reserva')
  })
})

// --------------------------------------------------------------- a resposta
const ACHADO = {
  id: 11,
  modo: 'producao',
  dia_entrega: '2026-12-11',
  numeros: [14038],
  cliente_nome: 'ANA SOUZA',
  janela_inicio: '08:30',
  janela_fim: '12:30',
  conversa_id: 77,
  contato_id: 5,
  botoes: BOTOES,
  enviado_em: '2026-12-10T21:15:00Z',
  resposta: null,
  lembrete_em: null,
  agente_off_posta: true,
  agente_off_tirada_em: null,
  config: { mensagens: {}, conversa: { etiquetas_envio: ['agente-off'] } },
}
const evento = (texto: string, id = 5001, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    event: 'message_created',
    message_type: 'incoming',
    id,
    content: texto,
    inbox: { id: 187 },
    account: { id: 48 },
    conversation: { id: 77, inbox_id: 187 },
    sender: { id: 5, phone_number: '+5584999990001' },
    ...extra,
  })

function webhook(resposta: (p: any) => unknown, rotas: Record<string, Resp | ((c: any) => Resp)> = {}, tabelas: Record<string, any[]> = {}, achado: any = ACHADO) {
  const il = interleadsFalsa({
    'GET /conversations/77/labels': { corpo: { payload: ['agente-off'] } },
    'POST /conversations/77/messages': (c) => ({ corpo: { id: 7000, ...c } }),
    'GET /teams': { corpo: [{ id: 3, name: 'Vendas' }, { id: 9, name: 'Logística' }] },
    'POST /conversations/77/assignments': {},
    'POST /conversations/77/labels': {},
    ...rotas,
  })
  const b = bancoFalso(
    {
      plt_fn_aviso_entrega_achar: () => achado,
      plt_fn_aviso_entrega_responder: resposta,
      plt_fn_aviso_entrega_anotar: () => true,
    },
    { webhook_eventos_crm: [], listas_disparo_membros: [], ...tabelas },
  )
  const tratar = criarWebhook({ banco: b.banco, api: il.api, lerSegredo: async () => 'k', avisoEntrega: true })
  return { il, b, tratar }
}
const chamar = async (w: ReturnType<typeof webhook>, texto: string, id?: number) => {
  const r = await w.tratar('POST', 'https://x/webhook?k=k', evento(texto, id))
  if (r.depois) await r.depois()
  return r
}
const enviadas = (w: ReturnType<typeof webhook>) => w.il.pedidos.filter((p) => p.rota === 'POST /conversations/77/messages').map((p) => p.corpo)

describe('a resposta do cliente', () => {
  it('"Confirmo": a resposta automática sai na conversa aberta e a agente-off continua', async () => {
    const w = webhook(() => ({ repetido: false, atrasada: false, amostra: false, resposta: 'confirmou' }))
    const r = await chamar(w, 'Confirmo')
    expect(r.corpo).toMatchObject({ aviso_entrega: true })
    expect(w.b.chamadas.find((c) => c.nome === 'plt_fn_aviso_entrega_responder')!.p).toMatchObject({ p_acao: 'confirma', p_mensagem_id: 5001 })
    expect(enviadas(w)[0].content).toMatch(/^Obrigado, Ana! ✅/)
    expect(w.il.rotas()).not.toContain('POST /conversations/77/labels')
  })

  it('a agente-off sumiu: a plataforma põe de novo e registra', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'confirmou' }), { 'GET /conversations/77/labels': { corpo: { payload: ['vip'] } } })
    await chamar(w, 'Confirmo')
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip', 'agente-off'] })
    expect(w.b.fatos()).toContain('etiqueta_reposta')
  })

  it('"Preciso remarcar": a resposta e a conversa vai para o time Logística (lido da API)', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'nao_confirmou', removidos: [14038] }))
    await chamar(w, 'Preciso remarcar')
    expect(enviadas(w)[0].content).toMatch(/Tiramos sua entrega da rota/)
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/assignments')!.corpo).toEqual({ team_id: 9 })
  })

  it('"Outro assunto": a mensagem com os dois botões (até 20 letras), e a rota não muda', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'outro_assunto' }))
    await chamar(w, 'Outro assunto')
    const m = enviadas(w)[0]
    expect(m.content_type).toBe('input_select')
    expect(m.content_attributes.items.map((i: any) => i.title)).toEqual(['Falar com a loja', 'Falar com logística'])
    expect(w.b.fatos()).toContain('mensagem_com_botoes')
  })

  it('"Falar com a loja": a agente-off que a plataforma pôs sai (a IA volta) e a resposta sai', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'loja' }), { 'GET /conversations/77/labels': { corpo: { payload: ['vip', 'agente-off'] } } })
    await chamar(w, 'Falar com a loja')
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip'] })
    expect(w.b.fatos()).toContain('ia_devolvida')
    expect(enviadas(w)[0].content).toMatch(/atendimento da loja/)
  })

  it('"Falar com a loja" com a agente-off que já estava antes: ela fica', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'loja' }), {}, {}, { ...ACHADO, agente_off_posta: false })
    await chamar(w, 'Falar com a loja')
    expect(w.il.rotas()).not.toContain('POST /conversations/77/labels')
  })

  it('"Falar com logística": a conversa vai para a Logística e sai a resposta', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'logistica' }))
    await chamar(w, 'Falar com logística')
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/assignments')!.corpo).toEqual({ team_id: 9 })
  })

  it('texto digitado: o lembrete com os botões do modelo; depois, nada automático e a logística', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'texto' }))
    await chamar(w, 'que horas chega?')
    const m = enviadas(w)[0]
    expect(m.content).toMatch(/é só tocar em uma das opções/)
    expect(m.content_attributes.items.map((i: any) => i.title)).toEqual(['Confirmo', 'Preciso remarcar', 'Outro assunto'])
    const w2 = webhook(() => ({ repetido: false, resposta: 'texto_depois_lembrete' }))
    await chamar(w2, 'oi??')
    expect(enviadas(w2)).toEqual([])
    expect(w2.il.rotas()).toContain('POST /conversations/77/assignments')
  })

  it('revisão r1: "Falar com a loja" e depois texto — a mensagem não é mais do aviso: nada automático, a etiqueta não volta', async () => {
    let achados = 0
    const il = interleadsFalsa({
      'GET /conversations/77/labels': { corpo: { payload: ['vip', 'agente-off'] } },
      'POST /conversations/77/labels': {},
      'POST /conversations/77/messages': (c) => ({ corpo: { id: 7000, ...c } }),
    })
    // o banco: depois do toque na loja, o fluxo acabou — a busca não acha mais o aviso
    const b = bancoFalso(
      {
        plt_fn_aviso_entrega_achar: () => (achados++ === 0 ? ACHADO : null),
        plt_fn_aviso_entrega_responder: () => ({ repetido: false, resposta: 'loja' }),
        plt_fn_aviso_entrega_anotar: () => true,
      },
      { webhook_eventos_crm: [], listas_disparo_membros: [] },
    )
    const tratar = criarWebhook({ banco: b.banco, api: il.api, lerSegredo: async () => 'k', avisoEntrega: true })
    const r1 = await tratar('POST', 'https://x/webhook?k=k', evento('Falar com a loja', 5101))
    if (r1.depois) await r1.depois()
    const antes = il.pedidos.length
    const r2 = await tratar('POST', 'https://x/webhook?k=k', evento('quero incluir um item', 5102))
    if (r2.depois) await r2.depois()
    expect(il.pedidos.slice(antes)).toEqual([])
    expect(b.chamadas.filter((c) => c.nome === 'plt_fn_aviso_entrega_responder').length).toBe(1)
  })

  it('revisão r1: texto depois de um botão que fechou a conversa (só registra) — nem lembrete, nem time, a etiqueta segue', async () => {
    const w = webhook(() => ({ repetido: false, resposta: 'so_registro' }))
    await chamar(w, 'ok, e quando fica?')
    expect(enviadas(w)).toEqual([])
    expect(w.il.rotas()).not.toContain('POST /conversations/77/assignments')
    expect(w.il.rotas()).not.toContain('POST /conversations/77/labels')
    const w2 = webhook(() => ({ repetido: false, resposta: 'so_registro' }), { 'GET /conversations/77/labels': { corpo: { payload: [] } } })
    await chamar(w2, 'oi')
    expect(w2.il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['agente-off'] })
    expect(enviadas(w2)).toEqual([])
  })

  it('revisão r2: "Falar com a loja" e depois "Confirmo" — a etiqueta reposta é da plataforma e o fim do fluxo tira de novo', async () => {
    const encerrado = { ...ACHADO, agente_off_tirada_em: '2026-12-10T22:00:00Z' }
    const w = webhook(
      () => ({ repetido: false, resposta: 'confirmou', agente_off_posta: true, agente_off_tirada_em: null }),
      { 'GET /conversations/77/labels': { corpo: { payload: ['vip'] } } },
      {},
      encerrado,
    )
    await chamar(w, 'Confirmo')
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip', 'agente-off'] })
    expect(w.b.fatos()).toContain('etiqueta_reposta')
    // o fim do fluxo (o banco devolve o aviso reaberto) tira a etiqueta
    const il = interleadsFalsa({ 'GET /conversations/77/labels': { corpo: { payload: ['vip', 'agente-off'] } }, 'POST /conversations/77/labels': {} })
    const b = bancoFalso({ plt_fn_aviso_entrega_para_encerrar: () => [{ id: 11, conversa_id: 77 }], plt_fn_aviso_entrega_anotar: () => true })
    expect(await encerrarFluxos(b.banco, il.api)).toBe(1)
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip'] })
  })

  it('revisão r2: "Falar com a loja" de novo depois de reaberto — vale o dono de AGORA (o banco), não o retrato antigo', async () => {
    const encerrado = { ...ACHADO, agente_off_tirada_em: '2026-12-10T22:00:00Z' }
    const w = webhook(
      () => ({ repetido: false, resposta: 'loja', agente_off_posta: true, agente_off_tirada_em: null }),
      { 'GET /conversations/77/labels': { corpo: { payload: ['vip', 'agente-off'] } } },
      {},
      encerrado,
    )
    await chamar(w, 'Falar com a loja')
    expect(w.il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip'] })
    expect(w.b.fatos()).toContain('ia_devolvida')
  })

  it('o mesmo evento duas vezes e a resposta atrasada: nada na conversa', async () => {
    const w = webhook(() => ({ repetido: true }))
    const r = await chamar(w, 'Confirmo')
    expect(r.corpo).toMatchObject({ ignorado: 'ja_tratado' })
    const w2 = webhook(() => ({ repetido: false, atrasada: true, resposta: 'confirmou' }))
    await chamar(w2, 'Confirmo')
    expect(enviadas(w).concat(enviadas(w2))).toEqual([])
  })

  it('a amostra do teste: só a resposta automática (ninguém recebe a conversa)', async () => {
    const w = webhook(() => ({ repetido: false, amostra: true, resposta: 'nao_confirmou' }), {}, {}, { ...ACHADO, modo: 'amostra' })
    await chamar(w, 'Preciso remarcar')
    expect(enviadas(w).length).toBe(1)
    expect(w.il.rotas()).not.toContain('POST /conversations/77/assignments')
  })

  it('o toque num botão do aviso de um cliente que também está num disparo não mexe no disparo', async () => {
    const membro = { id: 'M', lista_id: 'L', status: 'aguardando_resposta', data_envio: '2026-12-10T23:00:00Z', interleads_conversa_id: 77 }
    const w = webhook(() => ({ repetido: false, resposta: 'confirmou' }), {}, { listas_disparo_membros: [membro] })
    await chamar(w, 'Confirmo')
    expect(membro.status).toBe('aguardando_resposta')
  })
})

describe('o fim do fluxo e a porta da função', () => {
  it('o fim do fluxo tira só a agente-off e anota', async () => {
    const il = interleadsFalsa({ 'GET /conversations/77/labels': { corpo: { payload: ['vip', 'agente-off'] } }, 'POST /conversations/77/labels': {} })
    const b = bancoFalso({ plt_fn_aviso_entrega_para_encerrar: () => [{ id: 11, conversa_id: 77 }], plt_fn_aviso_entrega_anotar: () => true })
    expect(await encerrarFluxos(b.banco, il.api)).toBe(1)
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')!.corpo).toEqual({ labels: ['vip'] })
    expect(b.fatos()).toEqual(['ia_devolvida', 'fim_do_fluxo'])
  })

  it('a função: segredo errado 401; o relógio roda; a tela só para admin', async () => {
    const il = interleadsFalsa({})
    const b = bancoFalso(preparo([], 'teste'), {
      plt_usuarios: [
        { id: 'u1', auth_user_id: 'adm', papel: 'admin', ativo: true },
        { id: 'u2', auth_user_id: 'log', papel: 'logistica', ativo: true },
      ],
      plt_logs_atividade: [],
    })
    const amb = { banco: b.banco, api: il.api, conferirToken: async (t: string) => t || null, lerSegredo: async () => 'certo', ...semEspera }
    expect((await tratarAviso('POST', { segredo: 'errado', autorizacao: null }, '{"acao":"rodada"}', amb)).status).toBe(401)
    expect((await tratarAviso('POST', { segredo: 'certo', autorizacao: null }, '{"acao":"rodada","criar":true}', amb)).status).toBe(200)
    expect((await tratarAviso('POST', { segredo: null, autorizacao: 'Bearer log' }, '{"acao":"testar_agora"}', amb)).status).toBe(403)
    const r = await tratarAviso('POST', { segredo: null, autorizacao: 'Bearer adm' }, '{"acao":"testar_agora"}', amb)
    expect(r.status).toBe(200)
    expect(b.chamadas.find((c) => c.nome === 'plt_fn_aviso_entrega_preparar' && c.p.p_manual)!.p).toEqual({ p_criar: false, p_manual: true })
  })

  it('SESSAO-76c (B-X13): o "Enviar teste agora" de dentro de um teste do modo espião não sai', async () => {
    const il = interleadsFalsa({})
    const b = bancoFalso(preparo([], 'teste'), {
      plt_usuarios: [{ id: 'u1', auth_user_id: 'adm', papel: 'admin', ativo: true, espiao_sessao: 'teste-1' }],
      plt_logs_atividade: [],
    })
    const amb = { banco: b.banco, api: il.api, conferirToken: async (t: string) => t || null, lerSegredo: async () => 'certo', ...semEspera }
    const r = await tratarAviso('POST', { segredo: null, autorizacao: 'Bearer adm' }, '{"acao":"testar_agora"}', amb)
    expect(r.status).toBe(409)
    expect(JSON.stringify(r.corpo)).toContain('No teste, isto não sai do sistema.')
    expect(b.chamadas.some((c) => c.nome === 'plt_fn_aviso_entrega_preparar')).toBe(false)
  })

  it('o nome do contato na Interleads para a prévia (uma chamada)', async () => {
    const il = interleadsFalsa({
      'GET /contacts/search?q=+5584999990001': { corpo: { payload: [CONTATO] } },
      'GET /contacts/search?q=+558499990001': { corpo: { payload: [] } },
    })
    const b = bancoFalso({}, { plt_usuarios: [{ id: 'u1', auth_user_id: 'adm', papel: 'admin', ativo: true, modulos: [] }] })
    const r = await tratarPedido('POST', 'Bearer adm', '{"acao":"nome_contato","telefone":"84999990001"}', {
      conferirToken: async (t) => t || null,
      banco: b.banco,
      api: il.api,
      urlWebhook: 'https://x',
    })
    expect(r.corpo).toEqual({ existe: true, nome: 'Ana Souza' })
  })
})
