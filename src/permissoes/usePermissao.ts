import { useMemo } from 'react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode, podeAlguma, podeComoGestor, podeNoSetor } from './motor'

/** As perguntas do motor, já com a pessoa logada e os setores dela. */
export function usePermissao() {
  const { perfil, vinculos } = useSessao()
  return useMemo(
    () => ({
      pode: (codigo: string) => pode(perfil, codigo),
      podeAlguma: (...codigos: string[]) => podeAlguma(perfil, codigos),
      podeNoSetor: (codigo: string, setorId: number | null | undefined) =>
        podeNoSetor(perfil, vinculos ?? [], codigo, setorId),
      podeComoGestor: (codigo: string, setorId: number | null | undefined) =>
        podeComoGestor(perfil, vinculos ?? [], codigo, setorId),
    }),
    [perfil, vinculos],
  )
}
