import { describe, expect, it } from 'vitest'
import { aplicarLida, aplicarMensagemNova, aplicarPreferencias, contribuicao, entrarNaLista, estaSilenciada } from './cache'
import type { CacheConversas } from './cache'
import {
  aplicarFixada,
  aplicarMinLida,
  aplicarReacao,
  estadoDeLeitura,
  juntarMensagem,
  juntarTrecho,
  marcarLocal,
  mensagemLocal,
} from './cacheMensagens'
import type { CacheMensagens } from './cacheMensagens'
import { montarPaginaConversas, POR_PAGINA_CONVERSAS } from './api'
import type { ConversaResumo, MensagemChat, SinalMensagem } from './tipos'

/** As regras do cache do Chat 2.0 (SESSAO-60) — a mesma conta do banco, sem reler. */
const EU = 'eu'
const AGORA = Date.parse('2026-12-01T12:00:00Z')

function conversa(id: number, parcial: Partial<ConversaResumo> = {}): ConversaResumo {
  return {
    conversa_id: id,
    tipo: 'canal',
    titulo: `Grupo ${id}`,
    foto_caminho: null,
    outro_id: null,
    outro_ativo: null,
    papel: 'membro',
    pode_escrever: true,
    administra: false,
    membros: 3,
    atividade_em: `2026-12-01T0${id}:00:00Z`,
    ultima_id: id * 10,
    ultima_previa: 'oi',
    ultima_autor_id: 'outra',
    ultima_autor_nome: 'Outra',
    ultima_lida_id: id * 10,
    nao_lidas: 0,
    mencoes_nao_lidas: 0,
    fixada_em: null,
    silenciada_ate: null,
    marcada_nao_lida: false,
    total_nao_lidas: null,
    ...parcial,
  }
}

function cache(itens: ConversaResumo[], total = 0): CacheConversas {
  return { pageParams: [null], pages: [{ itens, totalNaoLidas: total, arquivadas: 0, proximo: null }] }
}

function sinal(parcial: Partial<SinalMensagem>): SinalMensagem {
  return {
    conversa_id: 1,
    tipo_conversa: 'canal',
    nome_conversa: 'Grupo 1',
    mensagem_id: 999,
    autor_id: 'outra',
    autor_nome: 'Outra',
    autor_foto: null,
    previa: 'nova',
    criada_em: '2026-12-01T11:00:00Z',
    tipo: 'texto',
    ...parcial,
  }
}

describe('lista 2.0 no cache', () => {
  it('a fixada não sobe com mensagem nova; a normal sobe para o topo das normais', () => {
    const c = cache([
      conversa(1, { fixada_em: '2026-11-01T00:00:00Z' }),
      conversa(2, { fixada_em: '2026-11-02T00:00:00Z' }),
      conversa(5),
      conversa(4),
      conversa(3),
    ])
    const r1 = aplicarMensagemNova(c, sinal({ conversa_id: 2, mensagem_id: 500 }), { eu: EU, visivel: false, agora: AGORA })
    expect(r1.cache.pages[0].itens.map((x) => x.conversa_id)).toEqual([1, 2, 5, 4, 3])
    const r2 = aplicarMensagemNova(r1.cache, sinal({ conversa_id: 3, mensagem_id: 501 }), { eu: EU, visivel: false, agora: AGORA })
    expect(r2.cache.pages[0].itens.map((x) => x.conversa_id)).toEqual([1, 2, 3, 5, 4])
    expect(r2.cache.pages[0].totalNaoLidas).toBe(2)
  })

  it('silenciada não soma no badge — menos a menção; "não lida" soma 1', () => {
    const silenciada = conversa(1, { silenciada_ate: 'infinity' })
    expect(estaSilenciada(silenciada, AGORA)).toBe(true)
    expect(estaSilenciada(conversa(1, { silenciada_ate: '2026-12-01T08:00:00Z' }), AGORA)).toBe(false)
    const c = cache([silenciada])
    const semMencao = aplicarMensagemNova(c, sinal({ mensagem_id: 600 }), { eu: EU, visivel: false, agora: AGORA })
    expect(semMencao.cache.pages[0].totalNaoLidas).toBe(0)
    expect(semMencao.cache.pages[0].itens[0].nao_lidas).toBe(1)
    const comMencao = aplicarMensagemNova(semMencao.cache, sinal({ mensagem_id: 601, menciona: true }), {
      eu: EU,
      visivel: false,
      agora: AGORA,
    })
    expect(comMencao.cache.pages[0].totalNaoLidas).toBe(1)
    expect(contribuicao(conversa(9, { marcada_nao_lida: true }), AGORA)).toBe(1)
    // lida até o fim: zera tudo (e a bolinha)
    const lida = aplicarLida(comMencao.cache, 1, 601, AGORA)
    expect(lida.pages[0].itens[0]).toMatchObject({ nao_lidas: 0, mencoes_nao_lidas: 0, marcada_nao_lida: false })
    expect(lida.pages[0].totalNaoLidas).toBe(0)
  })

  it('preferências: fixar põe no topo na ordem de fixação; arquivar tira da lista e soma nas arquivadas', () => {
    const c = cache([conversa(1, { fixada_em: '2026-11-01T00:00:00Z' }), conversa(3), conversa(2)])
    const fixou = aplicarPreferencias(c, {
      conversa_id: 2,
      fixada_em: '2026-11-05T00:00:00Z',
      arquivada: false,
      silenciada_ate: null,
      marcada_nao_lida: false,
    })
    expect(fixou.cache.pages[0].itens.map((x) => x.conversa_id)).toEqual([1, 2, 3])
    const arquivou = aplicarPreferencias(fixou.cache, {
      conversa_id: 3,
      fixada_em: null,
      arquivada: true,
      silenciada_ate: null,
      marcada_nao_lida: false,
    })
    expect(arquivou.cache.pages[0].itens.map((x) => x.conversa_id)).toEqual([1, 2])
    expect(arquivou.cache.pages[0].arquivadas).toBe(1)
  })

  it('o cursor da próxima página ignora as fixadas (uma página cheia de normais = tem mais)', () => {
    const fixadas = [1, 2].map((i) => conversa(i, { fixada_em: `2026-11-0${i}T00:00:00Z` }))
    const normais = Array.from({ length: POR_PAGINA_CONVERSAS }, (_, i) => conversa(100 + i))
    const p = montarPaginaConversas([...fixadas, ...normais], true)
    expect(p.proximo).toEqual({ em: normais.at(-1)!.atividade_em, id: normais.at(-1)!.conversa_id })
    expect(montarPaginaConversas([...fixadas, ...normais.slice(1)], true).proximo).toBeNull()
  })
})

function msg(id: number, parcial: Partial<MensagemChat> = {}): MensagemChat {
  return {
    id,
    conversa_id: 1,
    autor_id: 'outra',
    autor_nome: 'Outra',
    autor_foto: null,
    tipo: 'texto',
    texto: `m${id}`,
    criada_em: '2026-12-01T10:00:00Z',
    reacoes: [],
    favorita: false,
    ...parcial,
  }
}
function msgs(lista: MensagemChat[], minLida = 0): CacheMensagens {
  return { pageParams: [null], pages: [{ mensagens: lista, fixadas: [], min_lida: minLida, ponteiro: 0 }] }
}

describe('mensagens 2.0 no cache', () => {
  it('a local (enviando) é trocada pela gravada — chegue a volta do envio ou o websocket primeiro', () => {
    const local = mensagemLocal({ conversaId: 1, eu: EU, nome: 'Eu', foto: null, texto: 'oi', clienteId: 'c1', resposta: null, idProvisorio: -1 })
    const c = msgs([local, msg(5)])
    const gravada = msg(6, { autor_id: EU, texto: 'oi', cliente_id: 'c1' })
    const depois = juntarMensagem(c, gravada)!
    expect(depois.pages[0].mensagens.map((m) => m.id)).toEqual([6, 5])
    expect(juntarMensagem(depois, gravada)!.pages[0].mensagens.map((m) => m.id)).toEqual([6, 5])
    const falhou = marcarLocal(c, 'c1', 'falhou')!
    expect(falhou.pages[0].mensagens[0].local).toBe('falhou')
  })

  it('reação: troca no lugar; o eco do meu próprio toque não soma de novo', () => {
    const c = msgs([msg(1, { reacoes: [{ emoji: '👍', qtd: 2, minha: true }] })])
    const troquei = aplicarReacao(c, { mensagem_id: 1, emoji: '😂', anterior: '👍', minha: true })!
    expect(troquei.pages[0].mensagens[0].reacoes).toEqual([
      { emoji: '👍', qtd: 1, minha: false },
      { emoji: '😂', qtd: 1, minha: true },
    ])
    const eco = aplicarReacao(troquei, { mensagem_id: 1, emoji: '😂', anterior: '👍', minha: true })!
    expect(eco.pages[0].mensagens[0].reacoes).toEqual(troquei.pages[0].mensagens[0].reacoes)
    const outra = aplicarReacao(eco, { mensagem_id: 1, emoji: '😂', anterior: null, minha: false })!
    expect(outra.pages[0].mensagens[0].reacoes?.find((r) => r.emoji === '😂')).toEqual({ emoji: '😂', qtd: 2, minha: true })
  })

  it('✓/✓✓ pelo ponteiro mais atrasado; a faixa das fixadas; o trecho de "ir até"', () => {
    const c = msgs([msg(10, { autor_id: EU }), msg(9, { autor_id: EU })], 9)
    expect(estadoDeLeitura(c.pages[0].mensagens[0], 9)).toBe('enviada')
    expect(estadoDeLeitura(c.pages[0].mensagens[1], 9)).toBe('lida')
    expect(aplicarMinLida(c, 10)!.pages[0].min_lida).toBe(10)
    expect(aplicarMinLida(c, 5)!.pages[0].min_lida).toBe(9) // nunca volta
    const fix = aplicarFixada(c, { fixada: true, mensagem_id: 9, autor_nome: 'Eu', tipo: 'texto', texto: 'm9' })!
    expect(fix.pages[0].fixadas?.map((f) => f.mensagem_id)).toEqual([9])
    expect(aplicarFixada(fix, { fixada: false, mensagem_id: 9 })!.pages[0].fixadas).toEqual([])
    const trecho = juntarTrecho(c, { mensagens: [msg(3)], fixadas: null, min_lida: 9, ponteiro: 0 }, 9)!
    expect(trecho.pages).toHaveLength(2)
    expect(trecho.pages[1].continua).toBe(true)
  })
})

describe('SESSAO-67 (auditoria): conversa lida por id entra na lista sem reler tudo', () => {
  it('entra no topo das normais (abaixo das fixadas) e soma no badge só o delta pedido', () => {
    const c = cache([conversa(1, { fixada_em: '2026-11-01T00:00:00Z' }), conversa(2)], 4)
    const nova = conversa(9, { atividade_em: '2026-12-01T11:30:00Z', nao_lidas: 3 })
    const r = entrarNaLista(c, nova, 1)
    expect(r.pages[0].itens.map((x) => x.conversa_id)).toEqual([1, 9, 2])
    expect(r.pages[0].totalNaoLidas).toBe(5)
  })

  it('a arquivada não entra na lista principal (fica no "Arquivadas")', () => {
    const c = cache([conversa(2)], 0)
    expect(entrarNaLista(c, conversa(9, { arquivada: true }), 1)).toBe(c)
  })
})
