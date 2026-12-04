/**
 * SESSAO-70: o banco de MENTIRA da vitrine do contato e do evento — por cima
 * do da SESSAO-68 (que já responde o chat inteiro). Aqui entram só as portas
 * novas (responder, editar e cancelar o evento), o cartão do contato e o
 * resultado das respostas no envio, e uma conversa só de leitura (a pessoa
 * saiu). Nada sai do navegador.
 *
 * `window.vitrine70.*` faz a outra pessoa responder ao vivo (o evento "voto"
 * pelo websocket de mentira) e conta as idas ao "banco" (window.__idas).
 */
import { EU, PESSOAS } from '../vitrine-s68/dados'
import { supabase as base } from '../vitrine-s68/supabaseFalso'

export { papel, recursosIniciais } from '../vitrine-s68/supabaseFalso'

type Dados = Record<string, unknown>
type Ouvinte = (m: { event: string; payload: unknown }) => void

const MIN = 60_000
const daqui = (ms: number) => new Date(Date.now() + ms).toISOString()
const ouvintes = new Map<string, Ouvinte[]>()
function emitir(topico: string, evento: string, payload: unknown) {
  ;(ouvintes.get(topico) ?? []).forEach((o) => o({ event: evento, payload }))
}

/** Os cartões do cadastro (na vitrine, os setores são de mentira). */
const SETORES: Record<string, string> = {
  [PESSOAS.ana.id]: 'MONTAGEM',
  [PESSOAS.bruno.id]: 'SECC · FITAMENTO',
  [PESSOAS.carla.id]: 'Administração',
  [PESSOAS.davi.id]: 'FURAÇÃO',
  [PESSOAS.elisa.id]: 'Expedição',
}
const INATIVO = '00000000-0000-4000-8000-000000000070'
function cartao(id: string): Dados {
  const p = Object.values(PESSOAS).find((x) => x.id === id)
  if (id === INATIVO) return { usuario_id: id, nome: 'Rafael Antunes', foto_caminho: null, ativo: false, funcao: null }
  return { usuario_id: id, nome: p?.nome ?? 'Pessoa', foto_caminho: null, ativo: true, funcao: SETORES[id] ?? null }
}

/** Todas as mensagens desta vitrine que a tela já viu (por id) — para responder/editar. */
const vistas = new Map<number, Dados>()
const respostas = new Map<number, Map<string, number>>()
function resultado(id: number, eu = EU) {
  const r = respostas.get(id) ?? new Map<string, number>()
  const contagem = [0, 0, 0]
  for (const v of r.values()) contagem[v]++
  return { contagem, votantes: r.size, minhas: r.has(eu) ? [r.get(eu)] : [] }
}
function enriquecer(m: Dados): Dados {
  if (m.tipo === 'contato' && (m.dados as Dados | null)?.usuario_id) m.contato = cartao(String((m.dados as Dados).usuario_id))
  if (m.tipo === 'evento') m.enquete = resultado(Number(m.id))
  vistas.set(Number(m.id), m)
  return m
}

// a conversa só de leitura: a outra pessoa saiu da plataforma
const SO_LEITURA = 70
const conversaSoLeitura: Dados = {
  conversa_id: SO_LEITURA, tipo: 'particular', titulo: 'Rafael Antunes', foto_caminho: null, outro_id: INATIVO, outro_ativo: false,
  papel: 'membro', pode_escrever: false, administra: false, membros: 2, atividade_em: new Date(Date.now() - 6 * 60 * MIN).toISOString(),
  ultima_id: 7001, ultima_previa: 'Até mais, pessoal!', ultima_tipo: 'texto', ultima_previa_dados: null, ultima_apagada: false,
  ultima_autor_id: INATIVO, ultima_autor_nome: 'Rafael Antunes', ultima_lida_id: 7001, nao_lidas: 0, mencoes_nao_lidas: 0,
  fixada_em: null, arquivada: false, silenciada_ate: null, marcada_nao_lida: false, total_nao_lidas: null, arquivadas: null,
}
const msgsSoLeitura: Dados[] = [
  { id: 7001, conversa_id: SO_LEITURA, autor_id: INATIVO, autor_nome: 'Rafael Antunes', autor_foto: null, tipo: 'texto', texto: 'Até mais, pessoal!', criada_em: conversaSoLeitura.atividade_em, reacoes: [], favorita: false, editada_vezes: 0 },
]

async function chamar(fn: string, args: Dados) {
  return base.rpc(fn, args)
}

let semeando: Promise<void> | null = null
/** As mensagens de exemplo no grupo "Montagem — turno da manhã" (a conversa 2). */
function semear(): Promise<void> {
  semeando ??= semearAgora()
  return semeando
}
async function semearAgora() {
  const exemplos: { autor: string; tipo: string; texto: string; dados: Dados; resp?: [string, number][] }[] = [
    { autor: PESSOAS.ana.id, tipo: 'evento', texto: 'Treino da CIPA', dados: { inicio: daqui(26 * 60 * MIN), fim: daqui(28 * 60 * MIN), dia_inteiro: false, local: 'Refeitório', descricao: 'Treino de segurança obrigatório para quem opera a SECC e a FURAÇÃO. Levar o EPI e a ficha de presença assinada.' }, resp: [[PESSOAS.bruno.id, 0], [PESSOAS.davi.id, 0], [PESSOAS.elisa.id, 1]] },
    { autor: PESSOAS.davi.id, tipo: 'evento', texto: 'Inventário de novembro', dados: { inicio: daqui(-3 * 24 * 60 * MIN), dia_inteiro: true }, resp: [[PESSOAS.ana.id, 0], [EU, 0]] },
    { autor: PESSOAS.bruno.id, tipo: 'evento', texto: 'Reunião com o fornecedor de MDF', dados: { inicio: daqui(3 * 24 * 60 * MIN), dia_inteiro: false, link: 'https://meet.google.com/abc-defg-hij', cancelado: true }, resp: [[PESSOAS.ana.id, 2]] },
    { autor: PESSOAS.carla.id, tipo: 'contato', texto: '', dados: { usuario_id: PESSOAS.bruno.id } },
    { autor: PESSOAS.ana.id, tipo: 'contato', texto: 'Transportadora Rápida Norte', dados: { telefone: '5584999998888', email: 'frete@rapidanorte.com.br', empresa: 'Rápida Norte Logística' } },
    { autor: PESSOAS.elisa.id, tipo: 'contato', texto: '', dados: { usuario_id: INATIVO } },
  ]
  for (const e of exemplos) {
    const r = await chamar('plt_fn_chat_enviar_v2', { p_conversa_id: 2, p_tipo: e.tipo, p_texto: e.texto, p_dados: e.dados, p_cliente_id: crypto.randomUUID() })
    const m = r.data as Dados
    const autor = Object.values(PESSOAS).find((p) => p.id === e.autor)
    m.autor_id = e.autor
    m.autor_nome = autor?.nome ?? 'Elisa Fontes'
    m.criada_em = new Date(Date.now() - (exemplos.length - exemplos.indexOf(e)) * 3 * MIN).toISOString()
    if (e.resp) respostas.set(Number(m.id), new Map(e.resp))
    enriquecer(m)
  }
}

export const supabase = {
  ...base,
  async rpc(fn: string, args: Dados) {
    ;((window as unknown as { __idas?: string[] }).__idas ??= []).push(fn + (args?.p_antes_id ? '@' + String(args.p_antes_id) : ''))
    if (fn === 'plt_fn_chat_conversas_v2' || fn === 'plt_fn_chat_mensagens_v2') await semear()
    switch (fn) {
      case 'plt_fn_chat_conversas_v2': {
        if (Number(args.p_conversa_id) === SO_LEITURA) return { data: [conversaSoLeitura], error: null }
        const r = await base.rpc(fn, args)
        if (!r.error && !args.p_antes_em && !args.p_conversa_id && (!args.p_filtro || args.p_filtro === 'todas' || args.p_filtro === 'particulares')) {
          const lista = r.data as Dados[]
          ;(r as { data: unknown }).data = [...lista.slice(0, 3), { ...conversaSoLeitura, total_nao_lidas: lista[0]?.total_nao_lidas ?? null }, ...lista.slice(3)]
        }
        return r
      }
      case 'plt_fn_chat_mensagens_v2': {
        if (Number(args.p_conversa_id) === SO_LEITURA) return { data: { mensagens: msgsSoLeitura, fixadas: [], min_lida: 7001, ponteiro: 7001 }, error: null }
        const r = await base.rpc(fn, args)
        for (const m of ((r.data as { mensagens?: Dados[] } | null)?.mensagens ?? [])) enriquecer(m)
        return r
      }
      case 'plt_fn_chat_enviar_v2': {
        if (args.p_tipo === 'contato' && (args.p_dados as Dados)?.usuario_id) args = { ...args, p_texto: '' }
        const r = await base.rpc(fn, args)
        if (r.data) enriquecer(r.data as Dados)
        return r
      }
      case 'plt_fn_chat_abrir_particular': {
        const conhecidas: Record<string, number> = { [PESSOAS.bruno.id]: 3, [PESSOAS.carla.id]: 4, [PESSOAS.davi.id]: 6, [PESSOAS.elisa.id]: 8 }
        return { data: conhecidas[String(args.p_outro)] ?? 3, error: null }
      }
      case 'plt_fn_chat_responder_evento': {
        await new Promise((ok) => setTimeout(ok, 250))
        const id = Number(args.p_mensagem_id)
        const r = respostas.get(id) ?? new Map<string, number>()
        if (args.p_resposta === null || args.p_resposta === undefined) r.delete(EU)
        else r.set(EU, Number(args.p_resposta))
        respostas.set(id, r)
        const res = resultado(id)
        const m = vistas.get(id)
        if (m) m.enquete = res
        return { data: res, error: null }
      }
      case 'plt_fn_chat_editar_evento': {
        await new Promise((ok) => setTimeout(ok, 300))
        const m = vistas.get(Number(args.p_mensagem_id))
        if (!m) return { data: null, error: { message: 'Evento não encontrado.' } }
        m.texto = args.p_nome
        m.dados = args.p_dados
        m.editada_em = new Date().toISOString()
        m.editada_vezes = Number(m.editada_vezes ?? 0) + 1
        return { data: { ...m }, error: null }
      }
      case 'plt_fn_chat_cancelar_evento': {
        await new Promise((ok) => setTimeout(ok, 300))
        const m = vistas.get(Number(args.p_mensagem_id))
        if (!m) return { data: null, error: { message: 'Evento não encontrado.' } }
        m.dados = { ...(m.dados as Dados), cancelado: true }
        return { data: { ...m }, error: null }
      }
      case 'plt_fn_chat_votos': {
        const id = Number(args.p_mensagem_id)
        const r = respostas.get(id) ?? new Map<string, number>()
        const lista = [...r.entries()]
          .filter(([, o]) => args.p_opcao === null || args.p_opcao === undefined || o === Number(args.p_opcao))
          .map(([u, o]) => ({ usuario_id: u, nome: Object.values(PESSOAS).find((p) => p.id === u)?.nome ?? 'Pessoa', foto_caminho: null, opcao: o, total: r.size }))
          .sort((a, b) => a.nome.localeCompare(b.nome))
        return { data: args.p_depois_nome ? [] : lista, error: null }
      }
      default:
        return base.rpc(fn, args)
    }
  },
  channel(topico: string) {
    const api = base.channel(topico)
    const on = api.on.bind(api)
    api.on = (tipo: string, f: unknown, cb: (m: unknown) => void) => {
      if (tipo === 'broadcast') ouvintes.set(topico, [...(ouvintes.get(topico) ?? []), cb as Ouvinte])
      return on(tipo, f, cb)
    }
    return api
  },
  async removeChannel(api: { topic: string }) {
    ouvintes.delete(api.topic.replace('realtime:', ''))
    return base.removeChannel(api)
  },
}

/** Para os prints: a outra pessoa responde ao vivo (o evento "voto" pelo websocket). */
const vitrine70 = {
  /** Davi responde "Vou" (0), "Talvez" (1) ou "Não vou" (2) no evento `id` (o 1º evento, se não disser). */
  responde(opcao = 0, id?: number, quem = PESSOAS.davi.id) {
    const alvo = id ?? [...vistas.values()].find((m) => m.tipo === 'evento' && m.texto === 'Treino da CIPA')?.id
    if (alvo === undefined) return
    const r = respostas.get(Number(alvo)) ?? new Map<string, number>()
    r.set(quem, opcao)
    respostas.set(Number(alvo), r)
    const res = resultado(Number(alvo))
    emitir('plt-chat-c:2', 'voto', { conversa_id: 2, mensagem_id: alvo, usuario_id: quem, opcoes: [opcao], contagem: res.contagem, votantes: res.votantes })
  },
  idas: () => [...((window as unknown as { __idas?: string[] }).__idas ?? [])],
  zerarIdas: () => {
    ;(window as unknown as { __idas?: string[] }).__idas = []
  },
}
;(window as unknown as { vitrine70: typeof vitrine70 }).vitrine70 = vitrine70
