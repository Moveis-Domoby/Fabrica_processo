import type { Nivel } from '@/permissoes/catalogo'

/**
 * A pessoa logada, como o front a enxerga. Vem inteira da abertura (uma leitura):
 * as colunas de acesso da tabela não são lidas por ninguém (SESSAO-74).
 * CPF e convite_token NÃO aparecem aqui de propósito: a tela identifica pela matrícula.
 *
 * Para liberar tela ou botão, pergunte pela PERMISSÃO (`@/permissoes/motor`),
 * nunca pelo nível.
 */
export interface Perfil {
  id: string
  nome: string
  usuario: string
  email: string
  telefone: string | null
  matricula: string
  senha_padrao: boolean
  ativo: boolean
  /** SESSAO-22 (D-49): quando foi arquivado — tudo fica no nome dele; pendências foram ao gestor. */
  arquivado_em: string | null
  /** Tema visual escolhido no Meu Perfil (SESSAO-13): um dos 10 temas Domoby. */
  tema: string
  /** Caminho da foto de perfil no bucket plt-imagens, quando existir. */
  foto_caminho: string | null
  /** SESSAO-36 (D-146): a conta de dispositivo do tablet de um setor — vive só no /tablet. */
  conta_tablet?: boolean
  nivel: Nivel
  /** As áreas da empresa da pessoa (rótulo e filtro; não cortam permissão). */
  areas: string[]
  /** O nome do cargo ("Gestor de Produção"). */
  cargo: string | null
  /** A conta presa numa tela só (tablet, TV, entregador); nulo para gente comum. */
  modo: 'tablet' | 'tv' | 'entregador' | null
  /** A conta pronta: cargo + extras − tiradas. */
  permissoes: string[]
  /** SESSAO-75: o teste do modo espião em que a pessoa está (nulo = o real). */
  espiao?: string | null
  /** SESSAO-75: a conta temporária, que só existe dentro do teste. */
  espiao_temporaria?: boolean
  /** SESSAO-75: os testes para os quais a pessoa foi convidada. */
  espiao_convites?: string[]
}

export interface VinculoSetor {
  setor_id: number
  /** "Gestor deste setor": as ações de gestor valem aqui. */
  gestor: boolean
  setor: { id: number; nome: string; codigo: string }
}
