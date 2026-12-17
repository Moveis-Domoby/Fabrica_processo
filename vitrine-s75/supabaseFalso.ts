/**
 * SESSAO-75 · o banco de MENTIRA da vitrine do modo espião: o da vitrine da 74
 * (cargos, equipe) mais as portas do espião. Nenhuma chamada sai do navegador.
 *   ?quem=dono|admin|… · ?espiao=1 (dentro de um teste) · ?convite=1 (convidado, no real)
 */
import { supabase as base, perfilDaSessao as perfil74, vinculosDaSessao } from '../vitrine-s74/supabaseFalso'

const q = new URLSearchParams(location.search)
const TESTE = '7575aaaa-0000-4000-8000-000000000075'
const agora = Date.now()
const testes = [
  { id: TESTE, desde: new Date(agora - 40 * 60_000).toISOString(), dentro: [{ id: 'p-dono', nome: 'Wellington Dono', temporaria: false }, { id: 'p-adm1', nome: 'Gustavo Admin', temporaria: false }, { id: 'p-tmp', nome: 'Testador da fila', temporaria: true }],
    convidados: ['p-adm1'], ocupa: { plt_cards: 3, plt_eventos: 11, plt_chat_mensagens: 6, plt_logs_atividade: 24, plt_usuarios: 1 }, esquecido: false },
  { id: '7575bbbb-0000-4000-8000-000000000075', desde: new Date(agora - 5 * 3_600_000).toISOString(), dentro: [], convidados: [], ocupa: { plt_metas: 1, plt_logs_atividade: 4 }, esquecido: false },
]
export function perfilDaSessao() {
  return { ...perfil74(), espiao: q.get('espiao') ? TESTE : null, espiao_temporaria: false, espiao_convites: q.get('convite') ? [TESTE] : [] }
}
export { vinculosDaSessao }
export const supabase = {
  ...base,
  rpc: async (nome: string, args: Record<string, unknown> = {}) =>
    nome === 'plt_fn_espiao_testes' ? { data: testes, error: null } : nome.startsWith('plt_fn_espiao_') ? { data: TESTE, error: null } : base.rpc(nome, args),
  functions: { invoke: async () => ({ data: { usuario: 'teste.k7m2qa', senha: 'Xr7pQm2vKa9tZw' }, error: null }) },
}
