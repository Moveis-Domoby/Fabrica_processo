import { describe, expect, it } from 'vitest'
import { ajustarArquivadas, aplicarMensagemNova, aplicarPreferencias, contribuicao, temNaoLida } from './cache'
import type { CacheConversas } from './cache'
import { aplicarApagada, trocarMensagem } from './cacheMensagens'
import type { CacheMensagens } from './cacheMensagens'
import { montarPaginaConversas, POR_PAGINA_CONVERSAS, POR_PAGINA_MENSAGENS } from './api'
import { fraseDoSistema, previaDoSistema } from './grupos/frasesSistema'
import type { ConversaResumo, MensagemChat, SinalMensagem } from './tipos'

/** SESSAO-68 — as decisões do dono (02/12) na lógica pura do chat. */
const EU = 'eu'

function conversa(id: number, parcial: Partial<ConversaResumo> = {}): ConversaResumo {
  return {
    conversa_id: id, tipo: 'canal', titulo: `Grupo ${id}`, foto_caminho: null, outro_id: null, outro_ativo: null,
    papel: 'membro', pode_escrever: true, administra: false, membros: 3, atividade_em: `2026-12-01T0${id}:00:00Z`,
    ultima_id: id * 10, ultima_previa: 'oi', ultima_autor_id: 'outra', ultima_autor_nome: 'Outra',
    ultima_lida_id: id * 10, nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, silenciada_ate: null,
    marcada_nao_lida: false, total_nao_lidas: null, ...parcial,
  }
}
function lista(itens: ConversaResumo[], total = 0, arq = 0, arqNl = 0): CacheConversas {
  return { pageParams: [null], pages: [{ itens, totalNaoLidas: total, arquivadas: arq, arquivadasNaoLidas: arqNl, proximo: null }] }
}
function msg(id: number, parcial: Partial<MensagemChat> = {}): MensagemChat {
  return { id, conversa_id: 1, autor_id: 'outra', autor_nome: 'Outra', autor_foto: null, tipo: 'texto', texto: `m${id}`, criada_em: '2026-12-01T10:00:00Z', ...parcial }
}
function sinal(parcial: Partial<SinalMensagem>): SinalMensagem {
  return {
    conversa_id: 1, tipo_conversa: 'canal', nome_conversa: 'Grupo 1', mensagem_id: 999, autor_id: 'outra',
    autor_nome: 'Outra', autor_foto: null, previa: 'nova', criada_em: '2026-12-01T11:00:00Z', tipo: 'texto', ...parcial,
  }
}

describe('SESSAO-68 · páginas de 10 mensagens e 7 conversas', () => {
  it('as constantes seguem o dono (o teto também é do banco)', () => {
    expect(POR_PAGINA_MENSAGENS).toBe(10)
    expect(POR_PAGINA_CONVERSAS).toBe(7)
  })
  it('7 normais = tem próxima; as fixadas não contam; a pasta vem na 1ª página', () => {
    const itens = [conversa(9, { fixada_em: '2026-12-01T00:00:00Z' }), ...[1, 2, 3, 4, 5, 6, 7].map((i) => conversa(i))]
    itens[0] = { ...itens[0], total_nao_lidas: 2, arquivadas: 4, arquivadas_nao_lidas: 1 }
    const p = montarPaginaConversas(itens, true)
    expect(p.proximo).not.toBeNull()
    expect(p.arquivadas).toBe(4)
    expect(p.arquivadasNaoLidas).toBe(1)
    expect(montarPaginaConversas(itens.slice(0, 7), true).proximo).toBeNull()
  })
})

describe('SESSAO-68 · arquivar é pessoal e fica', () => {
  it('a arquivada não soma no contador, mesmo com não lidas', () => {
    expect(contribuicao(conversa(1, { nao_lidas: 3, arquivada: true }))).toBe(0)
    expect(contribuicao(conversa(1, { nao_lidas: 3 }))).toBe(3)
  })
  it('mensagem na arquivada (lista Arquivadas): continua arquivada, soma não lida nela, não mexe no badge', () => {
    const c = lista([conversa(1, { arquivada: true })], 5)
    const { cache, achada } = aplicarMensagemNova(c, sinal({ mensagem_id: 11 }), { eu: EU, visivel: false })
    expect(achada).toBe(true)
    expect(cache.pages[0].itens[0].arquivada).toBe(true)
    expect(cache.pages[0].itens[0].nao_lidas).toBe(1)
    expect(cache.pages[0].totalNaoLidas).toBe(5)
  })
  it('arquivar tira do badge e conta na pasta (com e sem não lida); a pasta se ajusta no lugar', () => {
    const c = lista([conversa(1, { nao_lidas: 2 }), conversa(2)], 2, 0, 0)
    const est = { fixada_em: null, arquivada: true, silenciada_ate: null, marcada_nao_lida: false }
    const a = aplicarPreferencias(c, { conversa_id: 1, ...est }).cache
    expect(a.pages[0].totalNaoLidas).toBe(0)
    expect(a.pages[0].arquivadas).toBe(1)
    expect(a.pages[0].arquivadasNaoLidas).toBe(1)
    const b = aplicarPreferencias(a, { conversa_id: 2, ...est }).cache
    expect(b.pages[0].arquivadas).toBe(2)
    expect(b.pages[0].arquivadasNaoLidas).toBe(1)
    expect(ajustarArquivadas(b, 0, -1).pages[0].arquivadasNaoLidas).toBe(0)
    expect(temNaoLida({ nao_lidas: 0, marcada_nao_lida: true })).toBe(true)
  })
})

describe('SESSAO-68 · apagar é apagar de verdade', () => {
  const pagina = (mensagens: MensagemChat[]): CacheMensagens => ({
    pageParams: [null],
    pages: [{ mensagens, fixadas: [{ mensagem_id: 5, autor_nome: 'Outra', tipo: 'texto', texto: 'm5', previa_dados: null, fixada_por_nome: 'X', fixada_em: '2026-12-01T10:00:00Z' }], min_lida: 0, ponteiro: 0, marcada_nao_lida: false }],
  })
  it('some o texto, os dados, as reações e a favorita; sai das fixadas; a citação vira "apagada"', () => {
    const c = pagina([
      msg(6, { resposta: { id: 5, autor_id: 'outra', autor_nome: 'Outra', tipo: 'texto', texto: 'm5', previa_dados: null, apagada: false } }),
      msg(5, { dados: { mencoes: [] }, reacoes: [{ emoji: '👍', qtd: 1, minha: true }], favorita: true }),
    ])
    const d = aplicarApagada(c, 5, '2026-12-02T08:00:00Z')!
    const [resposta, apagada] = d.pages[0].mensagens
    expect(apagada.texto).toBeNull()
    expect(apagada.dados).toBeNull()
    expect(apagada.reacoes).toEqual([])
    expect(apagada.favorita).toBe(false)
    expect(apagada.apagada_em).toBe('2026-12-02T08:00:00Z')
    expect(resposta.resposta).toMatchObject({ apagada: true, texto: null })
    expect(d.pages[0].fixadas).toEqual([])
  })
  it('o evento do websocket (mensagem_mudou com apagada) faz o mesmo — e nem o admin guarda o texto', () => {
    const c = pagina([msg(5)])
    const d = trocarMensagem(c, { id: 5, texto: null, apagada_em: '2026-12-02T08:00:00Z' })!
    expect(d.pages[0].mensagens[0].texto).toBeNull()
    const editada = trocarMensagem(c, { id: 5, texto: 'novo', editada_em: '2026-12-02T08:00:00Z' })!
    expect(editada.pages[0].mensagens[0].texto).toBe('novo')
  })
})

describe('SESSAO-68 · a frase da configuração "Chamadas" do grupo', () => {
  const ctx = { autorId: 'a', autorNome: 'Ana', eu: EU, ehCanal: false }
  it('cada escolha tem a sua frase, em português de gente', () => {
    expect(fraseDoSistema({ acao: 'chamadas', valor: 'admins' }, ctx, null)).toBe('Ana deixou só os administradores iniciarem chamadas')
    expect(fraseDoSistema({ acao: 'chamadas', valor: 'desligadas' }, ctx, null)).toBe('Ana desligou as chamadas deste grupo')
    expect(fraseDoSistema({ acao: 'chamadas', valor: 'todos' }, ctx, null)).toBe('Ana deixou todos iniciarem chamadas')
    expect(previaDoSistema('chamadas', null)).toBe('As chamadas do grupo mudaram')
  })
})
