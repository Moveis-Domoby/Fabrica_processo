import type { InfiniteData } from '@tanstack/react-query'
import type { MensagemChat, MensagemFixada, PaginaMensagens, ReacaoAgregada } from './tipos'

/**
 * O cache das mensagens de UMA conversa aberta (Chat 2.0) e o que o websocket
 * faz com ele — lógica pura, testada. Cada página vem da mais nova para a mais
 * antiga; a 1ª página guarda também a faixa das fixadas e o ponteiro mais
 * atrasado da conversa (min_lida — o ✓✓). Nada aqui relê o banco.
 */
export type CacheMensagens = InfiniteData<PaginaMensagens, number | null>

function mexerNasMensagens(
  cache: CacheMensagens,
  mudar: (m: MensagemChat) => MensagemChat,
): CacheMensagens {
  return {
    ...cache,
    pages: cache.pages.map((p) => ({ ...p, mensagens: p.mensagens.map(mudar) })),
  }
}

/** Todas as mensagens carregadas, da mais antiga para a mais nova (para desenhar). */
export function emOrdem(cache: CacheMensagens | undefined): MensagemChat[] {
  return (cache?.pages ?? []).flatMap((p) => p.mensagens).slice().reverse()
}

export function acharMensagem(cache: CacheMensagens | undefined, id: number): MensagemChat | undefined {
  for (const p of cache?.pages ?? []) {
    const m = p.mensagens.find((x) => x.id === id)
    if (m) return m
  }
  return undefined
}

/**
 * Mensagem nova (do websocket ou a volta do próprio envio): entra no topo da
 * 1ª página sem repetir. A que eu ainda estava enviando (mesmo cliente_id) é
 * TROCADA pela gravada — a bolha não pisca nem duplica.
 */
export function juntarMensagem(
  atual: CacheMensagens | undefined,
  nova: MensagemChat,
): CacheMensagens | undefined {
  if (!atual || atual.pages.length === 0) return atual
  const [primeira, ...resto] = atual.pages
  // a local do mesmo envio sai (a do websocket pode chegar antes da volta do POST)
  const semLocal = nova.cliente_id
    ? primeira.mensagens.filter((m) => !(m.local && m.cliente_id === nova.cliente_id))
    : primeira.mensagens
  const jaTem = atual.pages.some((p) => p.mensagens.some((m) => m.id === nova.id && !m.local))
  if (jaTem) {
    return semLocal === primeira.mensagens
      ? atual
      : { ...atual, pages: [{ ...primeira, mensagens: semLocal }, ...resto] }
  }
  return { ...atual, pages: [{ ...primeira, mensagens: [nova, ...semLocal] }, ...resto] }
}

/** A mensagem que está saindo do aparelho (ainda sem id do banco): id negativo provisório. */
export function mensagemLocal(parametros: {
  conversaId: number
  eu: string
  nome: string
  foto: string | null
  texto: string
  clienteId: string
  resposta: MensagemChat['resposta']
  idProvisorio: number
  tipo?: MensagemChat['tipo']
  dados?: MensagemChat['dados']
}): MensagemChat {
  return {
    id: parametros.idProvisorio,
    conversa_id: parametros.conversaId,
    autor_id: parametros.eu,
    autor_nome: parametros.nome,
    autor_foto: parametros.foto,
    tipo: parametros.tipo ?? 'texto',
    texto: parametros.texto,
    dados: parametros.dados ?? null,
    criada_em: new Date().toISOString(),
    cliente_id: parametros.clienteId,
    resposta: parametros.resposta ?? null,
    reacoes: [],
    favorita: false,
    encaminhada: false,
    local: 'enviando',
  }
}

/** A local muda de estado (falhou → "tocar para reenviar"; reenviando). */
export function marcarLocal(
  atual: CacheMensagens | undefined,
  clienteId: string,
  estado: 'enviando' | 'falhou',
): CacheMensagens | undefined {
  if (!atual) return atual
  return mexerNasMensagens(atual, (m) => (m.local && m.cliente_id === clienteId ? { ...m, local: estado } : m))
}

/** SESSAO-61: a local de um envio cancelado sai do cache (nunca foi gravada). */
export function tirarLocal(atual: CacheMensagens | undefined, clienteId: string): CacheMensagens | undefined {
  if (!atual) return atual
  return {
    ...atual,
    pages: atual.pages.map((p) => ({ ...p, mensagens: p.mensagens.filter((m) => !(m.local && m.cliente_id === clienteId)) })),
  }
}

/**
 * SESSAO-31 (D-131): troca a mensagem já mostrada (editada ou apagada).
 * ↩️ SESSAO-68 (o dono, 02/12: "apagar uma mensagem de fato delete ela da
 * existência"): a apagada perde TUDO no cache também — texto, dados,
 * reações, favorita —, sai da faixa das fixadas e a citação de quem
 * respondeu a ela vira "Mensagem apagada". Ninguém (nem o admin) guarda o texto.
 */
export function trocarMensagem(
  atual: CacheMensagens | undefined,
  mudanca: Pick<MensagemChat, 'id'> & Partial<MensagemChat>,
): CacheMensagens | undefined {
  if (!atual) return atual
  if (mudanca.apagada_em) return aplicarApagada(atual, mudanca.id, mudanca.apagada_em)
  return mexerNasMensagens(atual, (m) =>
    m.id === mudanca.id ? { ...m, ...mudanca, texto: mudanca.texto ?? m.texto } : m,
  )
}

/** SESSAO-68: a mensagem apagada de verdade, em todo lugar do cache da conversa. */
export function aplicarApagada(
  atual: CacheMensagens | undefined,
  id: number,
  apagadaEm: string,
): CacheMensagens | undefined {
  if (!atual) return atual
  const limpo = mexerNasMensagens(atual, (m) => {
    if (m.id === id) {
      return {
        ...m,
        texto: null,
        dados: null,
        apagada_em: apagadaEm,
        reacoes: [],
        favorita: false,
        editada_vezes: 0,
        enquete: undefined,
        ciencia: undefined,
      } as MensagemChat
    }
    if (m.resposta && m.resposta.id === id && !m.resposta.apagada) {
      return { ...m, resposta: { ...m.resposta, texto: null, previa_dados: null, apagada: true } }
    }
    return m
  })
  return {
    ...limpo,
    pages: limpo.pages.map((p) =>
      p.fixadas ? { ...p, fixadas: p.fixadas.filter((f) => f.mensagem_id !== id) } : p,
    ),
  }
}

/** Soma/tira uma reação na lista agregada. */
function mexerNaReacao(
  lista: ReacaoAgregada[],
  emoji: string,
  delta: 1 | -1,
  minha: boolean,
): ReacaoAgregada[] {
  const i = lista.findIndex((r) => r.emoji === emoji)
  if (i < 0) {
    return delta > 0 ? [...lista, { emoji, qtd: 1, minha }] : lista
  }
  const atual = lista[i]
  const qtd = atual.qtd + delta
  if (qtd <= 0) return lista.filter((_, j) => j !== i)
  const nova = { ...atual, qtd, minha: minha ? delta > 0 : atual.minha }
  return lista.map((r, j) => (j === i ? nova : r))
}

/**
 * O evento "reacao" (ou o próprio toque): tira a anterior, põe a nova — a
 * mesma conta do banco, sem reler. `minha` = a reação é desta pessoa.
 */
export function aplicarReacao(
  atual: CacheMensagens | undefined,
  evento: { mensagem_id: number; emoji: string | null; anterior: string | null; minha: boolean },
): CacheMensagens | undefined {
  if (!atual) return atual
  return mexerNasMensagens(atual, (m) => {
    if (m.id !== evento.mensagem_id) return m
    // o eco do meu próprio toque (já aplicado na hora): nada muda
    if (evento.minha && minhaReacao(m) === evento.emoji) return m
    let lista = m.reacoes ?? []
    if (evento.anterior) lista = mexerNaReacao(lista, evento.anterior, -1, evento.minha)
    if (evento.emoji) lista = mexerNaReacao(lista, evento.emoji, 1, evento.minha)
    return { ...m, reacoes: lista }
  })
}

/** A minha reação atual numa mensagem (para o toque saber se tira ou troca). */
export function minhaReacao(m: MensagemChat): string | null {
  return m.reacoes?.find((r) => r.minha)?.emoji ?? null
}

/** A faixa das fixadas mudou (evento "fixada"). */
export function aplicarFixada(
  atual: CacheMensagens | undefined,
  evento: { fixada: boolean; mensagem_id: number } & Partial<MensagemFixada>,
): CacheMensagens | undefined {
  if (!atual || atual.pages.length === 0) return atual
  const [primeira, ...resto] = atual.pages
  const lista = (primeira.fixadas ?? []).filter((f) => f.mensagem_id !== evento.mensagem_id)
  const fixadas = evento.fixada
    ? [
        ...lista,
        {
          mensagem_id: evento.mensagem_id,
          autor_nome: evento.autor_nome ?? '',
          tipo: evento.tipo ?? 'texto',
          texto: evento.texto ?? null,
          previa_dados: evento.previa_dados ?? null,
          fixada_por_nome: evento.fixada_por_nome ?? null,
          fixada_em: evento.fixada_em ?? new Date().toISOString(),
        },
      ]
    : lista
  return { ...atual, pages: [{ ...primeira, fixadas }, ...resto] }
}

/** O ponteiro mais atrasado da conversa andou (evento "lida"): o ✓✓. */
export function aplicarMinLida(atual: CacheMensagens | undefined, minLida: number): CacheMensagens | undefined {
  if (!atual || atual.pages.length === 0) return atual
  const [primeira, ...resto] = atual.pages
  if (minLida <= primeira.min_lida) return atual
  return { ...atual, pages: [{ ...primeira, min_lida: minLida }, ...resto] }
}

/** "Ir até a mensagem": junta o trecho que faltava no fim (as mais antigas). */
export function juntarTrecho(
  atual: CacheMensagens | undefined,
  trecho: PaginaMensagens,
  antesId: number | null,
): CacheMensagens | undefined {
  if (!atual) return atual
  return {
    ...atual,
    pages: [...atual.pages, { ...trecho, fixadas: null, continua: true }],
    pageParams: [...atual.pageParams, antesId],
  }
}

/** O estado de leitura de uma mensagem MINHA: ✓ (enviada) ou ✓✓ (lida por todos). */
export function estadoDeLeitura(m: MensagemChat, minLida: number): 'enviando' | 'falhou' | 'enviada' | 'lida' {
  if (m.local) return m.local
  return m.id <= minLida ? 'lida' : 'enviada'
}
