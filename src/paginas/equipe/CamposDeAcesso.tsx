import { CaixaDeMarcar, Selecao } from '@/componentes/ui'
import type { Setor } from '@/kanban/tipos'
import type { TelaEquipe } from '@/permissoes/api'
import { ROTULO_NIVEL } from '@/permissoes/catalogo'
import { usePermissao } from '@/permissoes/usePermissao'

/**
 * O acesso de uma pessoa (SESSAO-74): o cargo, as áreas e os setores. Serve ao
 * cadastro novo e à caneta. Só aparecem os cargos que quem edita pode dar e os
 * setores que ele gere — as listas já vêm filtradas do banco.
 */
export function CamposDeAcesso({
  tela,
  setores,
  cargoAtual = null,
  cargoId,
  aoMudarCargo,
  areas,
  aoMudarAreas,
  vinculos,
  aoMudarVinculos,
}: {
  tela: TelaEquipe
  setores: Setor[]
  /** O cargo que a pessoa já tem, mesmo que quem edita não possa dá-lo. */
  cargoAtual?: { id: number; nome: string } | null
  cargoId: number | null
  aoMudarCargo: (id: number) => void
  areas: string[]
  aoMudarAreas: (areas: string[]) => void
  vinculos: ReadonlyMap<number, boolean>
  aoMudarVinculos: (v: Map<number, boolean>) => void
}) {
  const { pode } = usePermissao()
  const fazGestor = pode('producao.setor.qualquer')
  // SESSAO-76: pôr e tirar gente dos setores pergunta ao catálogo (o banco confere de novo)
  const mudaSetores = pode('configuracoes.equipe.vinculos')
  const cargo = tela.cargos.find((c) => c.id === cargoId)
  // só o dono define a área de um admin; o gestor não muda a área de ninguém
  const mudaArea = pode('configuracoes.equipe.editar') && (cargo?.nivel !== 'admin' || tela.niveis.includes('super_admin'))
  const opcoes = [
    ...(cargoAtual && !tela.cargos.some((c) => c.id === cargoAtual.id)
      ? [{ valor: String(cargoAtual.id), rotulo: cargoAtual.nome }]
      : []),
    ...tela.cargos.map((c) => ({ valor: String(c.id), rotulo: `${c.nome} · ${ROTULO_NIVEL[c.nivel]}` })),
  ]
  const mudarSetor = (id: number, valor: boolean | null) => {
    const novo = new Map(vinculos)
    if (valor === null) novo.delete(id)
    else novo.set(id, valor)
    aoMudarVinculos(novo)
  }

  return (
    <>
      <Selecao
        rotulo="Cargo"
        ajuda="O cargo diz o nível, a área e o que a pessoa pode fazer."
        opcoes={opcoes}
        valor={cargoId === null ? undefined : String(cargoId)}
        aoMudar={(v) => aoMudarCargo(Number(v))}
      />

      {mudaArea && (
        <fieldset>
          <legend className="text-sm font-medium text-texto">Áreas da empresa</legend>
          <div className="mt-1 grid grid-cols-1 gap-x-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {tela.areas.map((a) => (
              <CaixaDeMarcar
                key={a.codigo}
                rotulo={a.nome}
                marcada={areas.includes(a.codigo)}
                aoMudar={(v) => aoMudarAreas(v ? [...areas, a.codigo] : areas.filter((x) => x !== a.codigo))}
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-medium text-texto">
          Setores <span className="font-normal text-texto-fraco">(onde as ações de produção valem)</span>
        </legend>
        <ul className="mt-2 flex flex-col divide-y divide-borda rounded-dm border border-borda">
          {setores.map((setor) => {
            const marcado = vinculos.has(setor.id)
            return (
              <li key={setor.id} className="flex flex-wrap items-center justify-between gap-x-3 px-3">
                <CaixaDeMarcar
                  className="w-auto flex-1 basis-40"
                  rotulo={setor.nome}
                  marcada={marcado}
                  desabilitado={!mudaSetores}
                  aoMudar={(v) => mudarSetor(setor.id, v ? false : null)}
                />
                {fazGestor && marcado && (
                  <CaixaDeMarcar
                    className="w-auto"
                    rotulo="gestor deste setor"
                    marcada={vinculos.get(setor.id) ?? false}
                    desabilitado={!mudaSetores}
                    aoMudar={(v) => mudarSetor(setor.id, v)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </fieldset>
    </>
  )
}
