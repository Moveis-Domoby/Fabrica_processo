import type { InfiniteData } from '@tanstack/react-query'
import type { ConversaResumo, CursorConversas, PaginaConversas, PreviaDados, SinalMensagem } from './tipos'

/**
 * O cache da lista de conversas e o que o websocket faz com ele (SESSAO-26 →
 * Chat 2.0). Lógica pura: o sinal que chega pelo canal da pessoa ATUALIZA a
 * lista e o badge sem reler o banco (lei do dono: leitura só por página).
 * Quando o sinal fala de uma conversa que não está nas páginas carregadas,
 * quem chama relê a 1ª página — é o único caso.
 *
 * Chat 2.0: as fixadas (até 5) ficam no topo da 1ª página, na ordem de
 * fixação, e não sobem com mensagem nova; a silenciada só soma no badge o que
 * menciona você; "marcada como não lida" soma 1.
 *
 * ↩️ SESSAO-68 (o dono, 02/12): arquivar é pessoal e FICA, como no WhatsApp —
 * a arquivada não sai da pasta quando chega mensagem, não soma no badge e a
 * linha "Arquivadas" diz quantas têm mensagem não lida.
 */
export type CacheConversas = InfiniteData<PaginaConversas, CursorConversas | null>

export const TETO_NAO_LIDAS = 100

export function acharConversa(
  cache: CacheConversas | undefined,
  conversaId: number,
): ConversaResumo | undefined {
  for (const pagina of cache?.pages ?? []) {
    const achada = pagina.itens.find((c) => c.conversa_id === conversaId)
    if (achada) return achada
  }
  return undefined
}

export function totalNaoLidas(cache: CacheConversas | undefined): number {
  return cache?.pages[0]?.totalNaoLidas ?? 0
}

/** Silenciada agora? ('infinity' = para sempre). */
export function estaSilenciada(c: Pick<ConversaResumo, 'silenciada_ate'>, agora = Date.now()): boolean {
  const ate = c.silenciada_ate
  if (!ate) return false
  if (ate === 'infinity') return true
  const quando = Date.parse(ate)
  return Number.isNaN(quando) ? true : quando > agora
}

/** SESSAO-68: tem mensagem não lida (ou foi marcada como não lida)? — a conta da pasta "Arquivadas". */
export function temNaoLida(c: Pick<ConversaResumo, 'nao_lidas' | 'marcada_nao_lida'>): boolean {
  return c.nao_lidas > 0 || c.marcada_nao_lida === true
}

/** Quanto esta conversa soma no badge (a mesma conta do banco). A arquivada não soma (SESSAO-68). */
export function contribuicao(c: ConversaResumo, agora = Date.now()): number {
  if (c.arquivada) return 0
  const silenciada = estaSilenciada(c, agora)
  const base = silenciada ? (c.mencoes_nao_lidas ?? 0) : c.nao_lidas
  return base + (c.marcada_nao_lida && c.nao_lidas === 0 && !silenciada ? 1 : 0)
}

function comTotal(cache: CacheConversas, delta: number, deltaArquivadas = 0, deltaArqNaoLidas = 0): CacheConversas {
  if ((delta === 0 && deltaArquivadas === 0 && deltaArqNaoLidas === 0) || cache.pages.length === 0) return cache
  const [primeira, ...resto] = cache.pages
  return {
    ...cache,
    pages: [
      {
        ...primeira,
        totalNaoLidas:
          primeira.totalNaoLidas === null ? null : Math.max(0, primeira.totalNaoLidas + delta),
        arquivadas:
          primeira.arquivadas === null || primeira.arquivadas === undefined
            ? primeira.arquivadas
            : Math.max(0, primeira.arquivadas + deltaArquivadas),
        arquivadasNaoLidas:
          primeira.arquivadasNaoLidas === null || primeira.arquivadasNaoLidas === undefined
            ? primeira.arquivadasNaoLidas
            : Math.max(0, primeira.arquivadasNaoLidas + deltaArqNaoLidas),
      },
      ...resto,
    ],
  }
}

function semConversa(cache: CacheConversas, conversaId: number): CacheConversas {
  return {
    ...cache,
    pages: cache.pages.map((p) => ({
      ...p,
      itens: p.itens.filter((c) => c.conversa_id !== conversaId),
    })),
  }
}

/** Fixadas primeiro (na ordem de fixação), depois a mais recente. */
function ordenarPrimeira(itens: ConversaResumo[]): ConversaResumo[] {
  const fixadas = itens
    .filter((c) => c.fixada_em)
    .sort((a, b) => Date.parse(a.fixada_em!) - Date.parse(b.fixada_em!))
  const normais = itens
    .filter((c) => !c.fixada_em)
    .sort((a, b) => Date.parse(b.atividade_em) - Date.parse(a.atividade_em) || b.conversa_id - a.conversa_id)
  return [...fixadas, ...normais]
}

/** Põe a conversa na 1ª página, no lugar que a regra manda. */
function naPrimeira(cache: CacheConversas, conversa: ConversaResumo): CacheConversas {
  const limpo = semConversa(cache, conversa.conversa_id)
  const [primeira, ...resto] = limpo.pages
  return {
    ...limpo,
    pages: [{ ...primeira, itens: ordenarPrimeira([conversa, ...primeira.itens]) }, ...resto],
  }
}

/**
 * SESSAO-67 (auditoria): uma conversa que não estava nas páginas carregadas
 * (lida sozinha pelo banco, por id) entra no lugar certo da 1ª página, sem
 * reler a lista inteira. `deltaTotal` = quanto o badge muda (o banco já
 * contava o que ela tinha antes). A arquivada não entra (fica no "Arquivadas").
 */
export function entrarNaLista(cache: CacheConversas, conversa: ConversaResumo, deltaTotal: number): CacheConversas {
  if (conversa.arquivada || cache.pages.length === 0) return cache
  return comTotal(naPrimeira(cache, conversa), deltaTotal)
}

/**
 * Mensagem nova numa conversa: a prévia muda; a conversa sobe para o topo
 * (a fixada fica no lugar dela); se não é minha e a conversa não está aberta
 * na tela, soma 1 na não lida (e a menção, se for). Devolve `achada: false`
 * quando a conversa não está no cache.
 */
export function aplicarMensagemNova(
  cache: CacheConversas,
  sinal: SinalMensagem,
  contexto: { eu: string; visivel: boolean; agora?: number },
): { cache: CacheConversas; achada: boolean } {
  const atual = acharConversa(cache, sinal.conversa_id)
  if (!atual) return { cache, achada: false }
  if (atual.ultima_id !== null && sinal.mensagem_id <= atual.ultima_id) {
    return { cache, achada: true } // sinal repetido ou atrasado: já está aplicado
  }
  const minha = sinal.autor_id === contexto.eu
  const conta = !minha && !contexto.visivel && sinal.mensagem_id > atual.ultima_lida_id
  const atualizada: ConversaResumo = {
    ...atual,
    atividade_em: sinal.criada_em,
    ultima_id: sinal.mensagem_id,
    ultima_previa: sinal.previa,
    ultima_autor_id: sinal.autor_id,
    ultima_autor_nome: sinal.autor_nome,
    ultima_tipo: sinal.tipo ?? 'texto',
    ultima_previa_dados: sinal.previa_dados ?? null,
    ultima_apagada: false,
    ultima_lida_id: minha ? Math.max(atual.ultima_lida_id, sinal.mensagem_id) : atual.ultima_lida_id,
    nao_lidas: conta ? Math.min(TETO_NAO_LIDAS, atual.nao_lidas + 1) : minha ? 0 : atual.nao_lidas,
    mencoes_nao_lidas:
      conta && sinal.menciona
        ? Math.min(TETO_NAO_LIDAS, (atual.mencoes_nao_lidas ?? 0) + 1)
        : minha
          ? 0
          : (atual.mencoes_nao_lidas ?? 0),
    marcada_nao_lida: minha ? false : atual.marcada_nao_lida,
  }
  const delta = contribuicao(atualizada, contexto.agora) - contribuicao(atual, contexto.agora)
  return { cache: comTotal(naPrimeira(cache, atualizada), delta), achada: true }
}

/**
 * Lida até `ultimaLidaId` (aqui ou noutra aba): o ponteiro só anda para
 * frente; lida até a última, zera a não lida (e a menção) e desconta do
 * total. A "marcada como não lida" também cai.
 */
export function aplicarLida(
  cache: CacheConversas,
  conversaId: number,
  ultimaLidaId: number,
  agora = Date.now(),
): CacheConversas {
  const atual = acharConversa(cache, conversaId)
  if (!atual) return cache
  if (ultimaLidaId <= atual.ultima_lida_id && !atual.marcada_nao_lida) return cache
  const zerou = ultimaLidaId >= (atual.ultima_id ?? 0)
  const nova: ConversaResumo = {
    ...atual,
    ultima_lida_id: Math.max(atual.ultima_lida_id, ultimaLidaId),
    nao_lidas: zerou ? 0 : atual.nao_lidas,
    mencoes_nao_lidas: zerou ? 0 : atual.mencoes_nao_lidas,
    marcada_nao_lida: false,
  }
  return trocar(cache, nova, contribuicao(nova, agora) - contribuicao(atual, agora))
}

function trocar(cache: CacheConversas, nova: ConversaResumo, delta: number, deltaArq = 0): CacheConversas {
  const paginas = cache.pages.map((p) => ({
    ...p,
    itens: p.itens.map((c) => (c.conversa_id === nova.conversa_id ? nova : c)),
  }))
  return comTotal({ ...cache, pages: paginas }, delta, deltaArq)
}

/** Tirado do canal: some da lista e as não lidas dela saem do total. */
export function removerConversa(cache: CacheConversas, conversaId: number): CacheConversas {
  const atual = acharConversa(cache, conversaId)
  if (!atual) return cache
  return comTotal(semConversa(cache, conversaId), -contribuicao(atual))
}

/** Troca um campo da conversa no lugar (nome novo, permissão de escrever). */
export function atualizarConversa(
  cache: CacheConversas,
  conversaId: number,
  mudanca: Partial<ConversaResumo>,
): CacheConversas {
  const atual = acharConversa(cache, conversaId)
  if (!atual) return cache
  const nova = { ...atual, ...mudanca }
  return trocar(cache, nova, contribuicao(nova) - contribuicao(atual))
}

/**
 * As preferências mudaram (o gesto desta aba ou o sinal de outra): fixar põe
 * no topo na ordem de fixação; desafixar devolve ao meio pela atividade;
 * arquivar tira da lista principal (e soma em "Arquivadas"); silenciar e
 * "não lida" mexem no badge. Devolve `achada: false` se a conversa não está
 * no cache (quem chama decide se relê a 1ª página).
 */
export function aplicarPreferencias(
  cache: CacheConversas,
  estado: {
    conversa_id: number
    fixada_em: string | null
    arquivada: boolean
    silenciada_ate: string | null
    marcada_nao_lida: boolean
  },
  lista: 'principal' | 'arquivadas' = 'principal',
): { cache: CacheConversas; achada: boolean } {
  const atual = acharConversa(cache, estado.conversa_id)
  if (!atual) return { cache, achada: false }
  const nova: ConversaResumo = {
    ...atual,
    fixada_em: estado.fixada_em,
    arquivada: estado.arquivada,
    silenciada_ate: estado.silenciada_ate,
    marcada_nao_lida: estado.marcada_nao_lida,
  }
  const delta = contribuicao(nova) - contribuicao(atual)
  const saiDaLista = lista === 'principal' ? estado.arquivada : !estado.arquivada
  if (saiDaLista) {
    const deltaArq = lista === 'principal' ? 1 : -1
    // SESSAO-68: a arquivada sai do badge; a pasta conta se ela tem não lida
    const deltaArqNl = temNaoLida(nova) ? deltaArq : 0
    return { cache: comTotal(semConversa(cache, estado.conversa_id), delta, deltaArq, deltaArqNl), achada: true }
  }
  if ((atual.fixada_em ?? null) !== (estado.fixada_em ?? null)) {
    return { cache: comTotal(naPrimeira(cache, nova), delta), achada: true }
  }
  return { cache: trocar(cache, nova, delta), achada: true }
}

/** A última mensagem mudou (editada ou apagada): a prévia da lista acompanha. */
export function aplicarUltimaMudou(
  cache: CacheConversas,
  conversaId: number,
  mudanca: { mensagem_id: number; apagada: boolean; previa: string | null; previa_dados?: PreviaDados | null },
): CacheConversas {
  const atual = acharConversa(cache, conversaId)
  if (!atual || atual.ultima_id !== mudanca.mensagem_id) return cache
  return trocar(
    cache,
    {
      ...atual,
      ultima_previa: mudanca.previa,
      ultima_previa_dados: mudanca.previa_dados ?? atual.ultima_previa_dados ?? null,
      ultima_apagada: mudanca.apagada,
    },
    0,
  )
}

/**
 * SESSAO-68: a pasta "Arquivadas" da lista principal muda de contagem (uma
 * arquivada ganhou a 1ª não lida, foi lida, entrou ou saiu da pasta) — sem
 * reler a lista.
 */
export function ajustarArquivadas(cache: CacheConversas, deltaArquivadas: number, deltaNaoLidas: number): CacheConversas {
  return comTotal(cache, 0, deltaArquivadas, deltaNaoLidas)
}

/** "99+" a partir de 100 — o banco conta até 100 e para (teto). */
export function rotuloContagem(n: number): string {
  return n > 99 ? '99+' : String(n)
}
