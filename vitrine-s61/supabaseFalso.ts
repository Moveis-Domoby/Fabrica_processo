/**
 * SESSAO-61: + o ARMÁRIO de mentira (envio com andamento, links em lote
 * contados, arquivos desenhados no navegador) e as portas de arquivos e áudio.
 *
 * O banco de MENTIRA da vitrine do Chat 2.0 (SESSAO-60): responde as portas
 * do chat com os dados de `dados.ts`, guarda o que a tela grava (só na
 * memória da aba) e simula o websocket — outra pessoa digitando, mensagem e
 * reação chegando, o "lida" (✓✓). Nenhuma chamada sai do navegador.
 *
 * Na URL: ?cena=vazia | erro | lento | uma | cinquenta — para os estados de tela vazia, erro e
 * carregando. `window.vitrine.*` dispara os eventos à mão (para os prints).
 */
import { anexo, ARQUIVADAS, audio, CONVERSAS, EU, FAVORITAS, FIXADAS, foto, mensagensDoGrupo, PESSOAS } from './dados'
import { arquivoFalso, guardarArquivo } from './armarioFalso'

type Dados = Record<string, unknown>
type Ouvinte = (m: { event: string; payload: unknown }) => void

const cena = new URLSearchParams(location.search).get('cena')
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ?cena=uma (1 conversa) | cinquenta (50 conversas, 4 páginas)
function conversasDaCena(): Dados[] {
  const base = structuredClone(CONVERSAS) as Dados[]
  if (cena === 'uma') return [{ ...base[1], fixada_em: null }]
  if (cena !== 'cinquenta') return base
  const extras = Array.from({ length: 50 - base.length }, (_, i) => ({
    ...base[base.length - 1],
    conversa_id: 300 + i,
    titulo: 'Conversa de volume ' + (i + 1),
    atividade_em: new Date(Date.now() - (30 + i) * 86_400_000).toISOString(),
  }))
  return [...base, ...extras]
}
let semRede = false

const estado = {
  conversas: conversasDaCena(),
  arquivadas: structuredClone(ARQUIVADAS) as Dados[],
  mensagens: mensagensDoGrupo(),
  fixadas: structuredClone(FIXADAS) as Dados[],
  favoritas: structuredClone(FAVORITAS) as Dados[],
  proximoId: 5000,
  falharProximoEnvio: false,
}

const canais = new Map<string, { ouvintes: Ouvinte[]; status: ((s: string) => void) | null; presenca: (() => void) | null }>()

function emitir(topico: string, evento: string, payload: unknown) {
  const c = canais.get(topico)
  c?.ouvintes.forEach((o) => o({ event: evento, payload }))
}

function previaDe(c: Dados) {
  return c
}

const respostas: Record<string, (a: Dados) => unknown> = {
  async plt_fn_chat_conversas_v2(a) {
    if (cena === 'erro') throw new Error('Não deu para carregar as conversas. Confira a internet e tente de novo.')
    if (cena === 'lento') await espera(60_000)
    if (cena === 'vazia') return []
    if (a.p_conversa_id) {
      return [...estado.conversas, ...estado.arquivadas].filter((c) => c.conversa_id === a.p_conversa_id)
    }
    const filtro = String(a.p_filtro ?? 'todas')
    const busca = String(a.p_busca ?? '').toLowerCase()
    let lista = filtro === 'arquivadas' ? estado.arquivadas : estado.conversas
    if (busca) lista = lista.filter((c) => String(c.titulo).toLowerCase().includes(busca))
    const filtros: Record<string, (c: Dados) => boolean> = {
      todas: () => true,
      arquivadas: () => true,
      nao_lidas: (c) => Number(c.nao_lidas) > 0 || c.marcada_nao_lida === true,
      grupos: (c) => c.tipo === 'canal',
      canais: (c) => c.tipo === 'avisos',
      particulares: (c) => c.tipo === 'particular',
      mencoes: (c) => Number(c.mencoes_nao_lidas) > 0,
    }
    lista = lista.filter(filtros[filtro])
    const fixadas = lista.filter((c) => c.fixada_em).sort((x, y) => Date.parse(String(x.fixada_em)) - Date.parse(String(y.fixada_em)))
    const normais = lista.filter((c) => !c.fixada_em).sort((x, y) => Date.parse(String(y.atividade_em)) - Date.parse(String(x.atividade_em)))
    const total = estado.conversas.reduce((s, c) => s + (c.silenciada_ate ? Number(c.mencoes_nao_lidas) : Number(c.nao_lidas)) + (c.marcada_nao_lida && !Number(c.nao_lidas) ? 1 : 0), 0)
    const depois = a.p_antes_em
      ? normais.filter((c) => Date.parse(String(c.atividade_em)) < Date.parse(String(a.p_antes_em)))
      : normais
    return [...(a.p_antes_em ? [] : fixadas), ...depois.slice(0, 15)].map((c) => ({ ...previaDe(c), total_nao_lidas: total, arquivadas: estado.arquivadas.length }))
  },
  async plt_fn_chat_mensagens_v2(a) {
    if (cena === 'lento') await espera(60_000)
    const conversa = Number(a.p_conversa_id)
    const todas = conversa === 2 ? estado.mensagens : []
    let lista = todas.filter((m) => !a.p_antes_id || Number(m.id) < Number(a.p_antes_id))
    if (a.p_ate_id) lista = lista.filter((m) => Number(m.id) >= Number(a.p_ate_id))
    else lista = lista.slice(0, 30)
    return {
      mensagens: lista,
      fixadas: a.p_antes_id ? null : conversa === 2 ? estado.fixadas : [],
      min_lida: 2036,
      ponteiro: 2037,
    }
  },
  plt_fn_chat_marcar_lida: (a) => a.p_ate_id,
  async plt_fn_chat_enviar_v2(a) {
    await espera(350)
    if (estado.falharProximoEnvio) {
      estado.falharProximoEnvio = false
      throw new Error('Sem conexão com a internet.')
    }
    const nova = {
      id: estado.proximoId++,
      conversa_id: a.p_conversa_id,
      autor_id: EU,
      autor_nome: PESSOAS.eu.nome,
      autor_foto: null,
      tipo: a.p_tipo,
      texto: a.p_texto,
      dados: a.p_dados,
      ouvido: a.p_tipo === 'audio' ? false : null,
      criada_em: new Date().toISOString(),
      cliente_id: a.p_cliente_id,
      encaminhada: false,
      reacoes: [],
      favorita: false,
      editada_vezes: 0,
      resposta: a.p_resposta_a
        ? (() => {
            const r = estado.mensagens.find((m) => m.id === a.p_resposta_a)
            return r ? { id: r.id, autor_id: r.autor_id, autor_nome: r.autor_nome, tipo: r.tipo, texto: r.texto, previa_dados: null, apagada: false } : null
          })()
        : null,
    }
    estado.mensagens.unshift(nova)
    // a outra pessoa lê depois de 2 s: o ✓✓
    setTimeout(() => emitir('plt-chat-c:2', 'lida', { conversa_id: 2, min_lida: nova.id }), 2000)
    return nova
  },
  plt_fn_chat_reagir: (a) => a.p_emoji,
  // --- SESSAO-61
  plt_fn_chat_marcar_ouvido: () => true,
  plt_fn_chat_ouvintes: () => [{ usuario_id: PESSOAS.ana.id, nome: 'Ana Souza', foto_caminho: null, ouvido_em: new Date().toISOString(), total: 2 }, { usuario_id: PESSOAS.bruno.id, nome: 'Bruno Lima', foto_caminho: null, ouvido_em: new Date().toISOString(), total: 2 }],
  async plt_fn_chat_midia(a) {
    await espera(250)
    const aba = String(a.p_aba)
    const antes = a.p_antes_id ? Number(a.p_antes_id) : Infinity
    const msgs = estado.mensagens.filter((m) => !m.apagada_em && Number(m.id) < antes)
    if (aba === 'link') {
      return msgs
        .filter((m) => /https?:\/\//.test(String(m.texto ?? '')))
        .slice(0, 30)
        .map((m) => ({ mensagem_id: m.id, autor_id: m.autor_id, autor_nome: m.autor_nome, criada_em: m.criada_em, texto: m.texto, links: String(m.texto).match(/https?:\/\/[^\s<>"]+/g) }))
    }
    const itens: Dados[] = []
    for (const m of msgs) {
      if (m.tipo !== 'anexo') continue
      const arquivos = ((m.dados as Dados)?.arquivos as Dados[]) ?? []
      arquivos.forEach((arq, ordem) => {
        const midia = !arq.documento && /^(image|video)\//.test(String(arq.mime))
        if ((aba === 'midia') === midia) itens.push({ mensagem_id: m.id, ordem, autor_id: m.autor_id, autor_nome: m.autor_nome, criada_em: m.criada_em, arquivo: arq })
      })
    }
    return itens.slice(0, 30)
  },
  async plt_fn_chat_espaco() {
    await espera(300)
    const cheio = cena === 'espaco-cheio'
    const chat = cheio ? 742_000_000 : 186_000_000
    return {
      baldes: [
        { balde: 'plt-chat', arquivos: cheio ? 9_812 : 2_431, bytes: chat },
        { balde: 'plt-anexos', arquivos: 1_204, bytes: 98_000_000 },
        { balde: 'plt-imagens', arquivos: 388, bytes: 41_000_000 },
      ],
      total_bytes: chat + 98_000_000 + 41_000_000,
      limite_bytes: 1_073_741_824,
      banco_bytes: 243_000_000,
      banco_limite_bytes: 524_288_000,
      medido_em: new Date().toISOString(),
    }
  },
  plt_fn_chat_favoritar: (a) => a.p_favorita,
  async plt_fn_chat_fixar_mensagem(a) {
    if (a.p_fixar && estado.fixadas.length >= 3) {
      throw new Error('Esta conversa já tem 3 mensagens fixadas. Desafixe uma para fixar esta.')
    }
    const m = estado.mensagens.find((x) => x.id === a.p_mensagem_id)
    if (a.p_fixar && m) {
      const f = { mensagem_id: m.id, autor_nome: m.autor_nome, tipo: m.tipo, texto: m.texto, previa_dados: null, fixada_por_nome: PESSOAS.eu.nome, fixada_em: new Date().toISOString() }
      estado.fixadas.push(f)
      emitir('plt-chat-c:2', 'fixada', { ...f, fixada: true, conversa_id: 2 })
    } else {
      estado.fixadas = estado.fixadas.filter((f) => f.mensagem_id !== a.p_mensagem_id)
      emitir('plt-chat-c:2', 'fixada', { mensagem_id: a.p_mensagem_id, fixada: false, conversa_id: 2 })
    }
    return null
  },
  async plt_fn_chat_preferir(a) {
    const c = estado.conversas.find((x) => x.conversa_id === a.p_conversa_id) ?? estado.arquivadas.find((x) => x.conversa_id === a.p_conversa_id)
    if (!c) throw new Error('Você não participa desta conversa.')
    switch (a.p_acao) {
      case 'fixar':
        if (estado.conversas.filter((x) => x.fixada_em).length >= 5) throw new Error('Você já tem 5 conversas fixadas. Desafixe uma para fixar esta.')
        c.fixada_em = new Date().toISOString()
        break
      case 'desafixar':
        c.fixada_em = null
        break
      case 'silenciar':
        c.silenciada_ate = a.p_ate
        break
      case 'dessilenciar':
        c.silenciada_ate = null
        break
      case 'nao_lida':
        c.marcada_nao_lida = true
        break
      case 'lida':
        c.marcada_nao_lida = false
        break
      case 'arquivar':
        estado.conversas = estado.conversas.filter((x) => x !== c)
        estado.arquivadas.push(c)
        c.arquivada = true
        c.fixada_em = null
        break
      case 'desarquivar':
        estado.arquivadas = estado.arquivadas.filter((x) => x !== c)
        estado.conversas.push(c)
        c.arquivada = false
        break
    }
    return { conversa_id: c.conversa_id, fixada_em: c.fixada_em, arquivada: c.arquivada === true, silenciada_ate: c.silenciada_ate, marcada_nao_lida: c.marcada_nao_lida === true }
  },
  plt_fn_chat_leitores: (a) =>
    (a.p_lida
      ? [PESSOAS.ana, PESSOAS.bruno, PESSOAS.davi]
      : [PESSOAS.carla, PESSOAS.elisa]
    ).map((p, _i, l) => ({ usuario_id: p.id, nome: p.nome, foto_caminho: null, total: l.length })),
  plt_fn_chat_reacoes: () => [
    { usuario_id: PESSOAS.ana.id, nome: 'Ana Souza', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: PESSOAS.bruno.id, nome: 'Bruno Lima', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: PESSOAS.davi.id, nome: 'Davi Rocha', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: EU, nome: 'Wellington Prado', foto_caminho: null, emoji: '😂', total: 4 },
  ],
  plt_fn_chat_favoritas: (a) => (cena === 'vazia' ? [] : a.p_antes_id ? [] : estado.favoritas),
  async plt_fn_chat_buscar(a) {
    const termo = String(a.p_termo).toLowerCase()
    return estado.mensagens
      .filter((m) => String(m.texto ?? '').toLowerCase().includes(termo))
      .filter((m) => !a.p_antes_id || Number(m.id) < Number(a.p_antes_id))
      .slice(0, 20)
      .map((m) => ({ mensagem_id: m.id, conversa_id: 2, conversa_tipo: 'canal', conversa_titulo: 'Montagem — turno da manhã', autor_id: m.autor_id, autor_nome: m.autor_nome, tipo: m.tipo, texto: m.texto, criada_em: m.criada_em }))
  },
  plt_fn_chat_encaminhar: (a) => (a.p_conversas as number[]).map((c, i) => ({ conversa_id: c, mensagem_id: 9000 + i })),
  plt_fn_chat_editar: () => null,
  plt_fn_chat_apagar: () => null,
  plt_fn_chat_membros: () => [],
  plt_fn_chat_versoes: () => [{ texto: 'Segue o procedimento novo (versão antiga)', trocada_por: 'Wellington Prado', trocada_em: new Date().toISOString() }],
}

function consultaPessoas() {
  const todos = Object.values(PESSOAS).filter((p) => p.id !== EU)
  const corrente = {
    select: () => corrente,
    eq: () => corrente,
    neq: () => corrente,
    order: () => corrente,
    range: () => corrente,
    ilike: () => corrente,
    then: (ok: (r: unknown) => void) => ok({ data: todos, error: null, count: todos.length }),
  }
  return corrente
}

export const supabase = {
  async rpc(fn: string, args: Dados) {
    if (semRede) return { data: null, error: { message: 'TypeError: Failed to fetch' } }
    try {
      const r = respostas[fn]
      if (!r) return { data: null, error: { message: `A vitrine não conhece ${fn}.` } }
      return { data: await r(args ?? {}), error: null }
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e) } }
    }
  },
  channel(topico: string) {
    const entrada = { ouvintes: [] as Ouvinte[], status: null as ((s: string) => void) | null, presenca: null as (() => void) | null }
    canais.set(topico, entrada)
    const api = {
      topic: `realtime:${topico}`,
      on(tipo: string, _f: unknown, cb: (m: unknown) => void) {
        if (tipo === 'broadcast') entrada.ouvintes.push(cb as Ouvinte)
        if (tipo === 'presence') entrada.presenca = cb as () => void
        return api
      },
      subscribe(cb: (s: string) => void) {
        entrada.status = cb
        setTimeout(() => {
          cb('SUBSCRIBED')
          entrada.presenca?.()
        }, 50)
        return api
      },
      send: async () => 'ok',
      track: async () => 'ok',
      presenceState: () => ({ [PESSOAS.bruno.id]: [{}], [PESSOAS.carla.id]: [{}], [EU]: [{}] }),
    }
    return api
  },
  async removeChannel(api: { topic: string }) {
    canais.delete(api.topic.replace('realtime:', ''))
    return 'ok'
  },
  getChannels: () => [],
  from: (tabela: string) => {
    if (tabela === 'plt_usuarios') return consultaPessoas()
    throw new Error(`A vitrine não lê ${tabela}.`)
  },
  auth: { getSession: async () => ({ data: { session: { access_token: 'vitrine' } } }) },
  storage: {
    /** O envio com andamento (o caminho de verdade é o XMLHttpRequest ao armário). */
    async subirComProgresso(caminho: string, arquivo: Blob, _tipo: string, aoAndar: (f: number) => void, sinal: AbortSignal) {
      const passos = Math.max(4, Math.min(20, Math.round(arquivo.size / 60_000)))
      for (let i = 1; i <= passos; i++) {
        if (sinal.aborted) throw Object.assign(new Error('Envio cancelado.'), { cancelado: true })
        if (semRede) throw new Error('Sem conexão com a internet. Confira a rede e tente de novo.')
        await espera(cena === 'envio-lento' ? 700 : 120)
        aoAndar(i / passos)
      }
      guardarArquivo(caminho, arquivo)
    },
    from: () => ({
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
      async createSignedUrls(caminhos: string[]) {
        armario.idas += 1
        armario.ultimos = caminhos.length
        await espera(150)
        return { data: await Promise.all(caminhos.map(async (c) => ({ path: c, signedUrl: await arquivoFalso(c), error: null }))), error: null }
      },
      async createSignedUrl(c: string) {
        return { data: { signedUrl: await arquivoFalso(c) }, error: null }
      },
      async remove(c: string[]) {
        return { data: c, error: null }
      },
    }),
  },
}
const armario = { idas: 0, ultimos: 0 }

/** Os eventos à mão (para os prints): window.vitrine.digitando() etc. */
const vitrine = {
  digitando: (quem = PESSOAS.ana) => emitir('plt-chat-e:2', 'digitando', { usuario_id: quem.id, nome: quem.nome }),
  gravando: (quem = PESSOAS.bruno) => emitir('plt-chat-e:2', 'gravando_audio', { usuario_id: quem.id, nome: quem.nome }),
  chega: (texto = 'Acabei de conferir o tampo 👍') => {
    const nova = { id: estado.proximoId++, conversa_id: 2, autor_id: PESSOAS.davi.id, autor_nome: 'Davi Rocha', autor_foto: null, tipo: 'texto', texto, criada_em: new Date().toISOString(), reacoes: [], favorita: false, editada_vezes: 0 }
    emitir('plt-chat-c:2', 'mensagem', nova)
    emitir(`plt-chat-u:${EU}`, 'mensagem', { conversa_id: 2, tipo_conversa: 'canal', nome_conversa: 'Montagem — turno da manhã', mensagem_id: nova.id, autor_id: nova.autor_id, autor_nome: nova.autor_nome, autor_foto: null, tipo: 'texto', previa: texto, criada_em: nova.criada_em })
  },
  reacao: (emoji = '🙏') => emitir('plt-chat-c:2', 'reacao', { conversa_id: 2, mensagem_id: 2037, usuario_id: PESSOAS.davi.id, emoji, anterior: null }),
  /** a internet cai: o navegador avisa "offline" e toda chamada falha como no navegador de verdade */
  cairRede: () => {
    semRede = true
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
    window.dispatchEvent(new Event('offline'))
  },
  voltarRede: () => {
    semRede = false
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true })
    window.dispatchEvent(new Event('online'))
  },
  falharProximo: () => {
    estado.falharProximoEnvio = true
  },
  // --- SESSAO-61
  /** idas ao armário pedindo links (a régua: 1 por página) */
  armario: () => ({ ...armario }),
  /** a Ana ouviu o meu áudio (o microfone fica azul, sem reler) */
  ouviu: () => emitir('plt-chat-c:2', 'ouvido', { conversa_id: 2, mensagem_id: 2046, usuario_id: PESSOAS.ana.id }),
  chegaAudio: (segundos = 15) => {
    const nova = { id: estado.proximoId++, conversa_id: 2, autor_id: PESSOAS.davi.id, autor_nome: 'Davi Rocha', autor_foto: null, tipo: 'audio', texto: '', dados: audio(PESSOAS.davi, segundos, 9), ouvido: false, criada_em: new Date().toISOString(), reacoes: [], favorita: false, editada_vezes: 0 }
    estado.mensagens.unshift(nova)
    emitir('plt-chat-c:2', 'mensagem', nova)
  },
  chegaFotos: (qtd = 2) => {
    const nova = { id: estado.proximoId++, conversa_id: 2, autor_id: PESSOAS.ana.id, autor_nome: 'Ana Souza', autor_foto: null, tipo: 'anexo', texto: '', dados: anexo(Array.from({ length: qtd }, (_, i) => foto(PESSOAS.ana, 40 + i, 1600, 1200))), criada_em: new Date().toISOString(), reacoes: [], favorita: false, editada_vezes: 0 }
    estado.mensagens.unshift(nova)
    emitir('plt-chat-c:2', 'mensagem', nova)
  },
  /** o próximo pedido de microfone é negado (o aviso de como liberar) */
  negarMicrofone: () => {
    ;(window as unknown as { __negarMic?: boolean }).__negarMic = true
  },
}
;(window as unknown as { vitrine: typeof vitrine }).vitrine = vitrine
