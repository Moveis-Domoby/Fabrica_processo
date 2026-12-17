/**
 * O motor das permissões na tela — SESSAO-74. Espelho de plt_privado.fn_pode: a
 * tela só decide o que MOSTRAR; quem nega de verdade é o banco.
 *
 * Nenhum outro arquivo pergunta pelo nível da pessoa para liberar algo: pergunte
 * pela permissão (`pode(perfil, 'rotas.entrega.confirmar')`). Os códigos moram em
 * `catalogo.ts` (que NÃO é importado aqui: ele só desce com as telas de cargos).
 */
import type { Perfil, VinculoSetor } from '@/autenticacao/tipos'

export function pode(perfil: Perfil | null | undefined, codigo: string): boolean {
  if (!perfil) return false
  return perfil.nivel === 'super_admin' || (perfil.permissoes ?? []).includes(codigo)
}

export function podeAlguma(perfil: Perfil | null | undefined, codigos: readonly string[]): boolean {
  return codigos.some((c) => pode(perfil, c))
}

/** A permissão E o setor dentro do alcance (os setores da pessoa, ou qualquer um). */
export function podeNoSetor(
  perfil: Perfil | null | undefined,
  vinculos: readonly VinculoSetor[],
  codigo: string,
  setorId: number | null | undefined,
): boolean {
  return (
    pode(perfil, codigo) &&
    (pode(perfil, 'producao.setor.qualquer') || vinculos.some((v) => v.setor_id === setorId))
  )
}

/** A permissão E a marca "gestor deste setor". */
export function podeComoGestor(
  perfil: Perfil | null | undefined,
  vinculos: readonly VinculoSetor[],
  codigo: string,
  setorId: number | null | undefined,
): boolean {
  return (
    pode(perfil, codigo) &&
    (pode(perfil, 'producao.setor.qualquer') ||
      vinculos.some((v) => v.setor_id === setorId && v.gestor))
  )
}

/** O dono da plataforma: só para nomear o próprio nível na tela dele, nunca para liberar. */
export function nivelDaTela(perfil: Perfil): string {
  return perfil.cargo ?? 'Sem cargo'
}
