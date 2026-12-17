import { supabase } from '@/lib/supabase'
import type { Nivel } from './catalogo'

export interface AreaDaEmpresa {
  id: number
  codigo: string
  nome: string
}

export interface CargoResumo {
  id: number
  nome: string
  nivel: Nivel
  area: string | null
  modo: 'tablet' | 'tv' | 'entregador' | null
}

export interface Cargo extends CargoResumo {
  /** "Tudo do Admin", inclusive o que ainda vai nascer. */
  completo: boolean
  permissoes: string[]
  arquivado_em: string | null
  pessoas: number
  pode_editar: boolean
}

export interface TelaCargos {
  areas: AreaDaEmpresa[]
  niveis: Nivel[]
  posso_dar: string[]
  pode_gerir: boolean
  cargos: Cargo[]
}

export interface PessoaDaEquipe {
  id: string
  nome: string
  usuario: string
  email: string
  telefone: string | null
  matricula: string
  senha_padrao: boolean
  ativo: boolean
  arquivado_em: string | null
  foto_caminho: string | null
  conta_teste: boolean
  nivel: Nivel
  areas: string[]
  cargo_id: number | null
  cargo: string | null
  personalizado: boolean
  ultima_atividade: string | null
  pode_mexer: boolean
  setores: { setor_id: number; nome: string; gestor: boolean }[]
}

export interface TelaEquipe {
  areas: AreaDaEmpresa[]
  niveis: Nivel[]
  posso_dar: string[]
  /** Só os cargos prontos que quem olha pode dar. */
  cargos: CargoResumo[]
  setores_que_giro: number[]
  pessoas: PessoaDaEquipe[]
}

export interface PermissoesDaPessoa {
  usuario_id: string
  nome: string
  nivel: Nivel
  cargo_id: number | null
  cargo: string | null
  do_cargo: string[]
  extra: string[]
  tiradas: string[]
  efetivas: string[]
  posso_dar: string[]
}

async function porta<T>(nome: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const buscarCargos = () => porta<TelaCargos>('plt_fn_cargos')
/** SESSAO-55 (Lei §2): a Equipe numa requisição. O gestor recebe só o time dele. */
export const buscarEquipe = () => porta<TelaEquipe>('plt_fn_equipe_abertura')
export const buscarPermissoesDe = (usuarioId: string) =>
  porta<PermissoesDaPessoa>('plt_fn_pessoa_permissoes', { p_usuario_id: usuarioId })

export const salvarCargo = (c: {
  id: number | null
  nome: string
  nivel: Nivel
  area: string
  permissoes: string[]
  modo: CargoResumo['modo']
}) =>
  porta<number>('plt_fn_cargo_salvar', {
    p_id: c.id,
    p_nome: c.nome,
    p_nivel: c.nivel,
    p_area: c.area,
    p_permissoes: c.permissoes,
    p_modo: c.modo,
  })

export const arquivarCargo = (id: number, trocarPor: number | null) =>
  porta<number>('plt_fn_cargo_arquivar', { p_id: id, p_trocar_por: trocarPor })

export const salvarArea = (id: number | null, nome: string, arquivar = false) =>
  porta<number>('plt_fn_area_salvar', { p_id: id, p_nome: nome, p_arquivar: arquivar })

export const trocarCargo = (usuarioId: string, cargoId: number, areas: string[] | null) =>
  porta<void>('plt_fn_pessoa_cargo', { p_usuario_id: usuarioId, p_cargo_id: cargoId, p_areas: areas })

export const ajustarPessoa = (usuarioId: string, extra: string[], tiradas: string[]) =>
  porta<PermissoesDaPessoa>('plt_fn_pessoa_ajustar', {
    p_usuario_id: usuarioId,
    p_extra: extra,
    p_tiradas: tiradas,
  })
