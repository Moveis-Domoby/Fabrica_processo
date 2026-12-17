/**
 * SESSAO-74 · o banco de MENTIRA da vitrine das permissões: responde as portas de
 * Cargos e permissões, da Equipe e da abertura com um modelo na memória da aba
 * (os 14 cargos padrão, 12 pessoas de mentira). Nenhuma chamada sai do navegador.
 *   ?quem=dono | admin | gestor | operador | administrativo
 */
import { CATALOGO } from '@/permissoes/catalogo'
import type { Nivel } from '@/permissoes/catalogo'

const ORDEM: Record<Nivel, number> = { super_admin: 5, admin: 4, gestor: 3, administrativo: 2, operador: 1 }
const todos = CATALOGO.filter((c) => !c.modo && !c.soSuper && !c.reservada).map((c) => c.codigo)
const de = (...prefixos: string[]) => todos.filter((c) => prefixos.some((p) => c.startsWith(p)))
const BASE = de('chat.conversar', 'chat.grupo.criar', 'chat.mencionar', 'chat.ligar', 'chat.gravar', 'chat.mensagem.fixar', 'inicio.sugestoes.enviar')
const OPERADOR = [...BASE, ...de('producao.quadro.ver', 'producao.card.executar', 'producao.card.mover', 'producao.card.montar', 'producao.qualidade', 'producao.card.comentar', 'producao.card.mensagem_propria', 'producao.anexo.enviar', 'producao.anexo.tirar', 'producao.avulso.editar_meus', 'producao.avulso.concluir', 'dashboards.meu_desempenho', 'dashboards.tempos_pessoas.ver', 'dashboards.tempos_producao.ver')].filter((c) => !c.endsWith('ver_todos') && !c.endsWith('ver_setor'))
const GESTOR = [...OPERADOR, ...de('producao.card.mover_para_fila', 'producao.card.estornar', 'producao.card.pausar_outros', 'producao.card.delegar', 'producao.avulso.criar', 'dashboards.visao', 'dashboards.pessoas', 'dashboards.qualidade', 'dashboards.motivos', 'dashboards.metas.gerir', 'dashboards.tempos_pessoas.ver_todos', 'dashboards.tempos_producao.ver_setor', 'configuracoes.equipe.ver', 'configuracoes.equipe.cadastrar', 'configuracoes.equipe.pin', 'configuracoes.equipe.vinculos', 'configuracoes.permissoes.ajustar', 'configuracoes.setores.ver', 'configuracoes.setores.etapas', 'configuracoes.setores.limite', 'configuracoes.tempo.hora_extra', 'configuracoes.tempo.decidir', 'avisos.lideranca', 'inicio.afazeres.time', 'configuracoes.avisos.ver')]
const LOGISTICA = [...BASE, ...de('pcp.', 'pedidos.', 'logistica.', 'rotas.', 'producao.quadro.ver_todos', 'producao.card.editar_todos', 'avisos.logistica')].filter((c) => !c.startsWith('pcp.pedido.ajustar') && c !== 'pedidos.endereco.editar_entregue' && c !== 'rotas.entrega.desfazer_antiga' && c !== 'rotas.entrega.corrigir_dia')

export const AREAS = [
  ['producao', 'Produção'], ['pcp_pedidos', 'PCP e Pedidos'], ['logistica', 'Logística'], ['rotas', 'Rotas'],
  ['loja', 'Loja'], ['financeiro', 'Financeiro'], ['comercial', 'Comercial'], ['administrativo', 'Administrativo'],
].map(([codigo, nome], i) => ({ id: i + 1, codigo, nome }))

type Cargo = { id: number; nome: string; nivel: Nivel; area: string; permissoes: string[]; modo: null | 'tablet' | 'tv' | 'entregador'; arquivado_em: string | null }
const cargos: Cargo[] = [
  { id: 1, nome: 'Super admin', nivel: 'super_admin', area: 'administrativo', permissoes: ['*'], modo: null, arquivado_em: null },
  { id: 2, nome: 'Admin', nivel: 'admin', area: 'administrativo', permissoes: ['*'], modo: null, arquivado_em: null },
  { id: 3, nome: 'Gestor de Produção', nivel: 'gestor', area: 'producao', permissoes: GESTOR, modo: null, arquivado_em: null },
  { id: 4, nome: 'Administrativo de PCP e Logística', nivel: 'administrativo', area: 'pcp_pedidos', permissoes: [...LOGISTICA, ...OPERADOR, 'avisos.pcp'], modo: null, arquivado_em: null },
  { id: 5, nome: 'Administrativo da Logística', nivel: 'administrativo', area: 'logistica', permissoes: LOGISTICA, modo: null, arquivado_em: null },
  { id: 6, nome: 'Operador de Produção', nivel: 'operador', area: 'producao', permissoes: OPERADOR, modo: null, arquivado_em: null },
  { id: 7, nome: 'Operador de Rotas', nivel: 'operador', area: 'rotas', permissoes: [...OPERADOR, ...de('rotas.', 'logistica.expedicao', 'avisos.logistica')], modo: null, arquivado_em: null },
  { id: 8, nome: 'Entregador', nivel: 'operador', area: 'rotas', permissoes: [...OPERADOR, 'rotas.entregas_do_dia.ver_minhas', 'rotas.entrega.confirmar_minhas'], modo: 'entregador', arquivado_em: null },
  { id: 9, nome: 'Tablet do setor', nivel: 'operador', area: 'producao', permissoes: OPERADOR, modo: 'tablet', arquivado_em: null },
  { id: 10, nome: 'Modo TV', nivel: 'operador', area: 'producao', permissoes: ['modos.tv.abrir'], modo: 'tv', arquivado_em: null },
  { id: 11, nome: 'Operador do Comercial', nivel: 'operador', area: 'comercial', permissoes: [...BASE, ...de('comercial.')], modo: null, arquivado_em: null },
  { id: 12, nome: 'Operador da Loja', nivel: 'operador', area: 'loja', permissoes: BASE, modo: null, arquivado_em: null },
  { id: 13, nome: 'Administrativo Financeiro', nivel: 'administrativo', area: 'financeiro', permissoes: BASE, modo: null, arquivado_em: null },
  { id: 14, nome: 'Administrativo', nivel: 'administrativo', area: 'administrativo', permissoes: BASE, modo: null, arquivado_em: null },
]
const SETORES: Record<number, string> = { 2: 'SECC', 3: 'CNC', 4: 'FITAMENTO', 5: 'FURAÇÃO', 6: 'MONTAGEM', 7: 'LIMPEZA E EMBALAGEM', 8: 'ESTOQUE', 9: 'ROTAS', 1: 'PCP' }
type Pessoa = { id: string; nome: string; usuario: string; cargo_id: number; areas: string[]; extra: string[]; tiradas: string[]; setores: [number, boolean][]; teste?: boolean }
const pessoas: Pessoa[] = [
  { id: 'p-dono', nome: 'Wellington Dono', usuario: 'dono', cargo_id: 1, areas: ['administrativo'], extra: [], tiradas: [], setores: [] },
  { id: 'p-adm1', nome: 'Gustavo Admin', usuario: 'gustavo', cargo_id: 2, areas: ['administrativo'], extra: ['modos.tv.botao'], tiradas: [], setores: Object.keys(SETORES).map((s) => [Number(s), true]) },
  { id: 'p-adm2', nome: 'Paula Admin', usuario: 'paula', cargo_id: 2, areas: ['financeiro'], extra: [], tiradas: [], setores: [] },
  { id: 'p-ges', nome: 'Daniel Gestor', usuario: 'daniel', cargo_id: 3, areas: ['producao'], extra: ['producao.auxiliar', 'producao.pin.qualquer_setor'], tiradas: [], setores: [[2, true], [3, false], [4, false], [5, false], [6, false]] },
  { id: 'p-op1', nome: 'Alice Operadora', usuario: 'alice', cargo_id: 6, areas: ['producao'], extra: ['producao.auxiliar', 'producao.pin.qualquer_setor'], tiradas: [], setores: [[2, false], [3, false]] },
  { id: 'p-op2', nome: 'Franco Operador', usuario: 'franco', cargo_id: 6, areas: ['producao'], extra: [], tiradas: [], setores: [[6, false]] },
  { id: 'p-op3', nome: 'Gil Operador', usuario: 'gil', cargo_id: 6, areas: ['producao'], extra: ['rotas.entregas_do_dia.ver_minhas'], tiradas: ['producao.anexo.tirar'], setores: [[4, false], [7, false]] },
  { id: 'p-adm-log', nome: 'João Administrativo', usuario: 'joao', cargo_id: 4, areas: ['pcp_pedidos', 'logistica', 'rotas'], extra: ['modos.tablet.abrir'], tiradas: [], setores: [[1, false], [8, false], [9, false], [2, false]] },
  { id: 'p-log', nome: 'Andre Logística', usuario: 'andre', cargo_id: 5, areas: ['logistica', 'rotas'], extra: ['producao.pin.mover_logistica', 'modos.tablet.abrir'], tiradas: [], setores: [[7, false], [9, false]] },
  { id: 'p-rotas', nome: 'Vitor Rotas', usuario: 'vitor', cargo_id: 7, areas: ['rotas'], extra: [], tiradas: [], setores: [[4, false], [7, false], [9, false]] },
  { id: 'p-loja', nome: 'Lia Loja', usuario: 'lia', cargo_id: 12, areas: ['loja'], extra: [], tiradas: [], setores: [] },
  { id: 'p-teste', nome: 'Testes', usuario: 'testes', cargo_id: 2, areas: ['administrativo'], extra: [], tiradas: [], setores: [], teste: true },
]
const QUEM: Record<string, string> = { dono: 'p-dono', admin: 'p-adm1', gestor: 'p-ges', operador: 'p-op1', administrativo: 'p-adm-log' }
export const eu = pessoas.find((p) => p.id === (QUEM[new URLSearchParams(location.search).get('quem') ?? 'dono'] ?? 'p-dono'))!

const cargoDe = (p: Pessoa) => cargos.find((c) => c.id === p.cargo_id)!
const calcular = (nivel: Nivel, lista: string[], extra: string[] = [], tiradas: string[] = []) =>
  CATALOGO.filter((k) =>
    nivel === 'super_admin' ? !k.modo : !k.soSuper && (lista.includes(k.codigo) || (lista.includes('*') && !k.explicita) || extra.includes(k.codigo)) && !tiradas.includes(k.codigo),
  ).map((k) => k.codigo)
export const efetivas = (p: Pessoa) => calcular(cargoDe(p).nivel, cargoDe(p).permissoes, p.extra, p.tiradas)
const nivelDe = (p: Pessoa) => cargoDe(p).nivel
const souSuper = () => nivelDe(eu) === 'super_admin'
const possoDar = () => (souSuper() ? CATALOGO.map((k) => k.codigo) : cargoDe(eu).permissoes.includes('*') ? CATALOGO.filter((k) => !k.soSuper).map((k) => k.codigo) : efetivas(eu))
const alcanca = (alvo: Pessoa) => {
  const q = nivelDe(eu)
  if (q === 'super_admin') return true
  if (ORDEM[nivelDe(alvo)] >= ORDEM[q]) return false
  if (q === 'admin') return true
  if (q === 'gestor') return eu.setores.some(([s, g]) => g && alvo.setores.some(([t]) => t === s))
  return false
}
const visiveis = () =>
  cargos.filter((c) => (souSuper() ? true : nivelDe(eu) === 'admin' ? c.nivel !== 'super_admin' : nivelDe(eu) === 'gestor' ? ORDEM[c.nivel] < 3 && eu.areas.includes(c.area) && !c.modo : false))
const posso = (c: Cargo) => souSuper() || ((ORDEM[c.nivel] < ORDEM[nivelDe(eu)] || (nivelDe(eu) === 'admin' && c.nivel === 'admin')) && calcular(c.nivel, c.permissoes).every((x) => possoDar().includes(x)))
const podeGerir = (nivel: Nivel) => souSuper() || ORDEM[nivel] < Math.min(ORDEM[nivelDe(eu)], 4)

export function perfilDaSessao() {
  return {
    id: eu.id, nome: eu.nome, usuario: eu.usuario, email: `${eu.usuario}@domoby.teste`, telefone: null, matricula: 'MDM-000-074',
    senha_padrao: false, ativo: true, arquivado_em: null, tema: new URLSearchParams(location.search).get('tema') ?? 'claro', foto_caminho: null,
    conta_tablet: false, nivel: nivelDe(eu), areas: eu.areas, cargo: cargoDe(eu).nome, modo: cargoDe(eu).modo, permissoes: efetivas(eu),
  }
}
export const vinculosDaSessao = () => eu.setores.map(([s, g]) => ({ setor_id: s, gestor: g, setor: { id: s, nome: SETORES[s], codigo: SETORES[s].toLowerCase() } }))

function respostas(nome: string, a: Record<string, unknown>): unknown {
  switch (nome) {
    case 'plt_fn_cargos':
      return {
        areas: AREAS, niveis: (Object.keys(ORDEM) as Nivel[]).filter((n) => souSuper() || ORDEM[n] < ORDEM[nivelDe(eu)] || (n === 'admin' && nivelDe(eu) === 'admin')),
        posso_dar: possoDar(), pode_gerir: ORDEM[nivelDe(eu)] >= 4,
        cargos: visiveis().map((c) => ({
          ...c, completo: c.permissoes.includes('*'), permissoes: calcular(c.nivel, c.permissoes), pode_editar: podeGerir(c.nivel),
          pessoas: pessoas.filter((p) => p.cargo_id === c.id || (!souSuper() && c.id === 2 && p.cargo_id === 1)).length,
        })),
      }
    case 'plt_fn_equipe_abertura':
      return {
        areas: AREAS, niveis: (Object.keys(ORDEM) as Nivel[]).filter((n) => souSuper() || ORDEM[n] < ORDEM[nivelDe(eu)] || (n === 'admin' && nivelDe(eu) === 'admin')),
        posso_dar: possoDar(), cargos: visiveis().filter(posso).map(({ id, nome, nivel, area, modo }) => ({ id, nome, nivel, area, modo })),
        setores_que_giro: ORDEM[nivelDe(eu)] >= 4 ? Object.keys(SETORES).map(Number) : eu.setores.filter(([, g]) => g).map(([s]) => s),
        pessoas: pessoas.filter((p) => ORDEM[nivelDe(eu)] >= 4 || p.id === eu.id || alcanca(p)).map((p) => {
          const esconde = nivelDe(p) === 'super_admin' && !souSuper()
          return {
            id: p.id, nome: p.nome, usuario: p.usuario, email: `${p.usuario}@domoby.teste`, telefone: null, matricula: `MDM-${p.id.length}74`, senha_padrao: false,
            ativo: true, arquivado_em: null, foto_caminho: null, conta_teste: Boolean(p.teste), nivel: esconde ? 'admin' : nivelDe(p), areas: esconde ? ['administrativo'] : p.areas,
            cargo_id: esconde ? 2 : p.cargo_id, cargo: esconde ? 'Admin' : cargoDe(p).nome, personalizado: !esconde && p.extra.length + p.tiradas.length > 0,
            ultima_atividade: new Date(Date.now() - (p.nome.length % 9) * 3_600_000).toISOString(), pode_mexer: p.id !== eu.id && alcanca(p),
            setores: p.setores.map(([s, g]) => ({ setor_id: s, nome: SETORES[s], gestor: g })),
          }
        }),
      }
    case 'plt_fn_pessoa_permissoes': {
      const p = pessoas.find((x) => x.id === a.p_usuario_id)!
      return { usuario_id: p.id, nome: p.nome, nivel: nivelDe(p), cargo_id: p.cargo_id, cargo: cargoDe(p).nome, do_cargo: calcular(nivelDe(p), cargoDe(p).permissoes), extra: p.extra, tiradas: p.tiradas, efetivas: efetivas(p), posso_dar: possoDar() }
    }
    case 'plt_fn_pessoa_ajustar': {
      const p = pessoas.find((x) => x.id === a.p_usuario_id)!
      p.extra = a.p_extra as string[]
      p.tiradas = a.p_tiradas as string[]
      return respostas('plt_fn_pessoa_permissoes', a)
    }
    case 'plt_fn_pessoa_cargo': {
      const p = pessoas.find((x) => x.id === a.p_usuario_id)!
      p.cargo_id = Number(a.p_cargo_id)
      return null
    }
    case 'plt_fn_cargo_salvar': {
      const c = { id: cargos.length + 1, nome: String(a.p_nome), nivel: a.p_nivel as Nivel, area: String(a.p_area), permissoes: a.p_permissoes as string[], modo: (a.p_modo ?? null) as Cargo['modo'], arquivado_em: null }
      const velho = cargos.find((x) => x.id === a.p_id)
      if (velho) Object.assign(velho, { ...c, id: velho.id })
      else cargos.push(c)
      return c.id
    }
    case 'plt_fn_area_salvar':
      if (a.p_id === null) AREAS.push({ id: AREAS.length + 1, codigo: String(a.p_nome).toLowerCase(), nome: String(a.p_nome) })
      return 1
    default:
      return null
  }
}

const vazio = { data: [], error: null, count: 0 }
function consulta(): unknown {
  const q: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'neq', 'in', 'is', 'not', 'order', 'limit', 'range', 'gte', 'lte', 'gt', 'lt', 'or', 'ilike', 'filter', 'contains', 'match', 'update', 'insert', 'upsert', 'delete'])
    q[m] = () => q
  q.maybeSingle = async () => ({ data: null, error: null })
  q.single = async () => ({ data: null, error: null })
  q.then = (ok: (v: unknown) => unknown) => Promise.resolve(vazio).then(ok)
  return q
}
const canal = () => { const c: Record<string, unknown> = {}; c.on = () => c; c.subscribe = () => c; c.send = async () => 'ok'; c.track = async () => 'ok'; c.unsubscribe = async () => 'ok'; c.presenceState = () => ({}); return c }

export const supabase = {
  rpc: async (nome: string, args: Record<string, unknown> = {}) => ({ data: respostas(nome, args), error: null }),
  from: () => consulta(),
  channel: () => canal(),
  removeChannel: async () => 'ok',
  getChannels: () => [],
  realtime: { setAuth: async () => undefined },
  auth: { getSession: async () => ({ data: { session: { user: { id: eu.id } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
  storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }), createSignedUrl: async () => ({ data: null, error: null }), upload: async () => ({ data: null, error: null }) }) },
  functions: { invoke: async () => ({ data: null, error: null }) },
}
