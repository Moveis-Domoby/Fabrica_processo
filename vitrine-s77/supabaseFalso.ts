/* eslint-disable @typescript-eslint/no-explicit-any -- o banco de mentira da vitrine */
import { avisar } from './canaisFalsos'
import { catalogoDeModelos } from '../supabase/functions/_shared/interleads-puro.ts'

const opcoes = new URLSearchParams(location.search)
const corpo = (text: string) => ({ type: 'BODY', text })
const meta = (name: string, category: string, ...components: any[]) => ({ name, category, status: 'APPROVED', language: 'pt_BR', components })
const CATALOGO = {
  modelos: catalogoDeModelos([
    // o modelo de teste do dono (08/12, 23:28), com o texto como está na Meta
    meta('status_atualizado', 'UTILITY', corpo('Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}. Caso tenha alguma dúvida, é só responder esta mensagem.')),
    meta('domoby_ainda_procurando', 'MARKETING', corpo('Oi, {{nome}}! Ainda está procurando o seu móvel?\n\nÉ só me responder que eu continuo com você.')),
    meta('domoby_ultima_passadinha', 'MARKETING', corpo('Oi, {{1}}! Passando para lembrar: {{2}}.')),
    meta('domoby_atendimento_aberto', 'UTILITY', corpo('Olá! O seu atendimento continua aberto.')),
    meta('domoby_visite_a_loja', 'MARKETING', { type: 'HEADER', format: 'LOCATION' }, corpo('Venha nos visitar!')),
    meta('domoby_novidades', 'MARKETING', corpo('Novidades'), { type: 'CAROUSEL' }),
  ]),
  atendentes: [{ id: 1, nome: 'Gabriel' }, { id: 2, nome: 'Gessica' }, { id: 3, nome: 'Logística' }],
  times: [{ id: 1, nome: 'vendas' }, { id: 2, nome: 'logistica' }],
  etiquetas: [{ titulo: 'disparo-dezembro', cor: '#1f93ff' }, { titulo: 'cliente-antigo', cor: '#e27d60' }, { titulo: 'respondeu-disparo', cor: '#41b3a3' }],
  vendedores: [{ valor: 'gabriel', atendente_id: 1 }, { valor: 'gessica', atendente_id: 2 }],
}

const membro = (id: string, nome_cliente: string, mais: any = {}) => ({
  id, lista_id: 'L', nome_cliente, telefone: `8490000000${id}`, status: 'aguardando_envio', motivo_perda: null, data_envio: null,
  prazo_resposta_limite: null, data_resposta: null, prazo_resultado_limite: null, snapshot_total_gasto: 100, ...mais,
})
const tabelas: Record<string, any[]> = {
  listas_disparo: [{ id: 'L', nome: 'Lista da vitrine', status: opcoes.get('status') ?? 'rascunho', modelo: null, atendimento: null, categoria_mensagem: null }],
  listas_disparo_membros: [membro('1', 'ANA SOUZA'), membro('2', 'Bruno Lima'), membro('3', 'Carla Dias')],
  listas_disparo_eventos: [],
  vw_scorecards_lista: [{ lista_id: 'L', total_membros: 3, total_enviados: 0 }],
  tarifas_mensagem_whatsapp: [{ valor_unitario: 0.4125 }],
}
let n = 1
const evento = (e: any) => tabelas.listas_disparo_eventos.unshift({ id: `e${n++}`, criado_em: new Date().toISOString(), ...e })

function from(tabela: string) {
  let id: string | null = null, um = false, mudanca: any = null
  const q: any = new Proxy({}, {
    get: (_a, nome: string) => {
      if (nome === 'then') return (ok: any) => {
        const l = tabelas[tabela].filter((x) => !id || x.id === id)
        if (mudanca) l.forEach((x) => Object.assign(x, mudanca))
        return Promise.resolve({ data: structuredClone(um ? l[0] : l), error: null }).then(ok)
      }
      return (...a: any[]) => {
        if (nome === 'eq' && a[0] === 'id') id = a[1]
        if (nome === 'single') um = true
        if (nome === 'update') mudanca = a[0]
        if (nome === 'insert') evento(a[0])
        return q
      }
    },
  })
  return q
}

const estado = { chave: opcoes.get('chave') !== 'falta', chave_ok: !opcoes.get('chave'), chave_problema: opcoes.get('chave') === 'recusada' ? 'chave_recusada' : opcoes.get('chave') ? 'sem_chave' : null, respostas_ligadas: false, ligado_em: null as string | null }
const erro = (mensagem: string) => ({ data: null, error: { context: new Response(JSON.stringify({ mensagem }), { status: 502 }) } })
async function invoke(nome: string, { body }: any) {
  console.info('[vitrine] função', nome, JSON.stringify(body))
  await new Promise((r) => setTimeout(r, 400))
  if (nome === 'interleads') {
    if (body.acao === 'catalogo') return estado.chave ? { data: CATALOGO, error: null } : erro('A Interleads ainda não está ligada: falta cadastrar a chave.')
    if (body.acao !== 'estado') Object.assign(estado, { respostas_ligadas: body.acao === 'ligar_respostas', ligado_em: new Date().toISOString() })
    return { data: { ...estado }, error: null }
  }
  if (!estado.chave_ok) return erro('A Interleads recusou a chave. Confira a chave cadastrada.')
  const m = tabelas.listas_disparo_membros.find((x) => x.id === body.membro_id)
  Object.assign(m, { status: 'aguardando_resposta', data_envio: new Date().toISOString(), prazo_resposta_limite: new Date(Date.now() + 3 * 864e5).toISOString(), interleads_conversa_id: 77 })
  evento({ membro_id: m.id, tipo_evento: 'envio_registrado', descricao: "Modelo 'Ainda procurando' enviado pela Interleads." })
  return { data: { ok: true }, error: null }
}

/** No console: a resposta do cliente chegando ao vivo. */
;(window as any).vitrine = {
  responder: () => {
    const m = tabelas.listas_disparo_membros.find((x) => x.status === 'aguardando_resposta')
    Object.assign(m, { status: 'respondido_aguardando_resultado', data_resposta: new Date().toISOString(), prazo_resultado_limite: new Date(Date.now() + 7 * 864e5).toISOString() })
    evento({ membro_id: m.id, tipo_evento: 'resposta_recebida', descricao: 'Cliente respondeu pelo WhatsApp.' })
    evento({ membro_id: m.id, tipo_evento: 'erro_envio_mensagem', descricao: 'Não consegui passar a conversa para Gabriel: A Interleads não respondeu agora. Tente de novo em instantes.', payload: { etapa: 'atendimento' } })
    avisar()
  },
}
export const supabase: any = { from, functions: { invoke }, rpc: async () => ({ data: null, error: null }) }
