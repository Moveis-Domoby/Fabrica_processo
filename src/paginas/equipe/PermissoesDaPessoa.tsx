import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, RotateCcw } from 'lucide-react'
import { Botao, Selecao, useNotificacao } from '@/componentes/ui'
import { ArvorePermissoes } from '@/permissoes/ArvorePermissoes'
import { ajustarPessoa, buscarPermissoesDe, trocarCargo } from '@/permissoes/api'
import type { CargoResumo, PermissoesDaPessoa as Dados, PessoaDaEquipe } from '@/permissoes/api'
import { ROTULO_NIVEL } from '@/permissoes/catalogo'
import { usePermissao } from '@/permissoes/usePermissao'
import { CASA_DO_MODO, TELAS } from '@/permissoes/telas'

/**
 * As permissões de uma pessoa (SESSAO-74): o que vem do cargo e os ajustes só
 * dela. Com `soVer`, é o "ver como esta pessoa vê": as telas e as ações liberadas,
 * para conferir sem entrar como ela.
 */
export function PermissoesDaPessoa({ pessoa, cargos, soVer }: { pessoa: PessoaDaEquipe; cargos: CargoResumo[]; soVer: boolean }) {
  const consulta = useQuery({ queryKey: ['equipe', 'permissoes', pessoa.id], queryFn: () => buscarPermissoesDe(pessoa.id) })
  if (consulta.isPending) return <p className="text-sm text-texto-fraco">Carregando as permissões…</p>
  if (consulta.error)
    return (
      <p className="text-sm text-danificado-forte" role="alert">
        {consulta.error.message}
      </p>
    )
  return soVer ? (
    <ComoVe dados={consulta.data} cargos={cargos} />
  ) : (
    // a chave refaz o rascunho quando o salvo muda (salvar, voltar ao cargo, trocar de cargo)
    <Ajustes key={`${consulta.data.cargo_id}|${consulta.data.efetivas.join()}`} dados={consulta.data} cargos={cargos} />
  )
}

function Ajustes({ dados, cargos }: { dados: Dados; cargos: CargoResumo[] }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const { pode } = usePermissao()
  const doCargo = useMemo(() => new Set(dados.do_cargo), [dados])
  const possoDar = useMemo(() => new Set(dados.posso_dar), [dados])
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(dados.efetivas))
  const extra = [...marcadas].filter((c) => !doCargo.has(c))
  const tiradas = [...doCargo].filter((c) => !marcadas.has(c))
  const mudou = extra.sort().join() !== [...dados.extra].sort().join() || tiradas.sort().join() !== [...dados.tiradas].sort().join()
  const temAjuste = dados.extra.length + dados.tiradas.length > 0

  const salvar = useMutation({
    mutationFn: (v: { extra: string[]; tiradas: string[] }) => ajustarPessoa(dados.usuario_id, v.extra, v.tiradas),
    onSuccess: async (novo) => {
      notificar({ titulo: `Permissões de ${dados.nome} salvas`, descricao: 'Já valem na tela dela.', tom: 'perfeito' })
      cliente.setQueryData(['equipe', 'permissoes', dados.usuario_id], novo)
      await cliente.invalidateQueries({ queryKey: ['equipe'], exact: true })
    },
  })
  // quem edita o cadastro troca o cargo na aba Cadastro; o gestor, aqui
  const trocar = useMutation({
    mutationFn: (cargoId: number) => trocarCargo(dados.usuario_id, cargoId, null),
    onSuccess: async () => {
      notificar({ titulo: `Cargo de ${dados.nome} trocado`, tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: ['equipe'] })
    },
  })
  const erro = salvar.error ?? trocar.error

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-texto-suave">
        O que está marcado vem do cargo <strong className="text-texto">{dados.cargo ?? '—'}</strong>. Marque ou desmarque para
        mudar só esta pessoa.
      </p>
      {!pode('configuracoes.equipe.editar') && cargos.length > 0 && (
        <Selecao
          rotulo="Cargo"
          desabilitado={trocar.isPending}
          valor={dados.cargo_id === null ? undefined : String(dados.cargo_id)}
          opcoes={[
            ...(cargos.some((c) => c.id === dados.cargo_id) ? [] : [{ valor: String(dados.cargo_id), rotulo: dados.cargo ?? '—' }]),
            ...cargos.map((c) => ({ valor: String(c.id), rotulo: `${c.nome} · ${ROTULO_NIVEL[c.nivel]}` })),
          ]}
          aoMudar={(v) => Number(v) !== dados.cargo_id && trocar.mutate(Number(v))}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Botao icone={<Check />} disabled={!mudou} carregando={salvar.isPending} onClick={() => salvar.mutate({ extra, tiradas })}>
          Salvar ajustes
        </Botao>
        <Botao
          variante="secundaria"
          icone={<RotateCcw />}
          disabled={(!temAjuste && !mudou) || salvar.isPending}
          onClick={() => (temAjuste ? salvar.mutate({ extra: [], tiradas: [] }) : setMarcadas(new Set(dados.do_cargo)))}
        >
          Voltar ao cargo
        </Botao>
        <span className="text-sm text-texto-suave tabular-nums" aria-live="polite">
          {extra.length + tiradas.length === 0
            ? 'Sem ajustes: igual ao cargo'
            : `${extra.length} acrescentada(s) · ${tiradas.length} tirada(s)`}
        </span>
      </div>
      {erro && (
        <p className="text-sm text-danificado-forte" role="alert">
          {erro.message}
        </p>
      )}
      <ArvorePermissoes marcadas={marcadas} aoMudar={setMarcadas} possoDar={possoDar} doCargo={doCargo} />
    </div>
  )
}

function ComoVe({ dados, cargos }: { dados: Dados; cargos: CargoResumo[] }) {
  const efetivas = useMemo(() => new Set(dados.efetivas), [dados])
  const modo = cargos.find((c) => c.id === dados.cargo_id)?.modo
  const telas = TELAS.filter((t) =>
    modo ? (CASA_DO_MODO[modo].rotas as readonly string[]).includes(t.rota) : t.livre || t.permissao?.some((c) => efetivas.has(c)),
  ).filter((t) => t.menu)
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-medium text-texto">Telas que {dados.nome} abre</h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {telas.map((t) => (
            <li key={t.rota} className="rounded-full border border-borda bg-superficie-sutil px-2.5 py-1 text-xs text-texto">
              {t.menu?.secao ? `${t.menu.secao} › ` : ''}
              {t.menu?.rotulo}
            </li>
          ))}
        </ul>
      </div>
      <h3 className="text-sm font-medium text-texto">O que ela pode fazer</h3>
      <ArvorePermissoes marcadas={efetivas} possoDar={efetivas} doCargo={new Set(dados.do_cargo)} soMarcadas />
    </div>
  )
}
