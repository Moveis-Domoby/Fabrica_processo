import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Building2, Check, Pencil, Plus } from 'lucide-react'
import { Botao, Campo, Modal, Selecao, Tabela, useNotificacao } from '@/componentes/ui'
import type { ColunaTabela } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ArvorePermissoes } from '@/permissoes/ArvorePermissoes'
import { arquivarCargo, buscarCargos, salvarArea, salvarCargo } from '@/permissoes/api'
import type { AreaDaEmpresa, Cargo, TelaCargos } from '@/permissoes/api'
import { ROTULO_NIVEL } from '@/permissoes/catalogo'
import type { Nivel } from '@/permissoes/catalogo'
import { usePermissao } from '@/permissoes/usePermissao'

const MODOS = [
  { valor: 'nenhum', rotulo: 'Não — abre a plataforma normalmente' },
  { valor: 'entregador', rotulo: 'Sim — só as Entregas do dia' },
  { valor: 'tv', rotulo: 'Sim — só o Modo TV' },
]

/**
 * Configurações › Cargos e permissões (SESSAO-74): cargo = nível + área + a lista
 * do que ele libera. Quem está abaixo não vê o que está acima: os níveis, os
 * cargos e as permissões que aparecem aqui já vêm filtrados do banco.
 */
export function Cargos() {
  const { pode } = usePermissao()
  const consulta = useQuery({ queryKey: ['cargos'], queryFn: buscarCargos })
  const dados = consulta.data
  const [nivel, setNivel] = useState('todos')
  const [area, setArea] = useState('todas')
  const [verArquivados, setVerArquivados] = useState(false)
  const [editando, setEditando] = useState<Cargo | 'novo' | null>(null)
  const [arquivando, setArquivando] = useState<Cargo | null>(null)
  const [areasAbertas, setAreasAbertas] = useState(false)

  const nomeDaArea = (codigo: string | null) => dados?.areas.find((a) => a.codigo === codigo)?.nome ?? '—'
  const lista = useMemo(
    () =>
      (dados?.cargos ?? []).filter(
        (c) =>
          (c.arquivado_em !== null) === verArquivados &&
          (nivel === 'todos' || c.nivel === nivel) &&
          (area === 'todas' || c.area === area),
      ),
    [dados, nivel, area, verArquivados],
  )
  const niveisNaLista = [...new Set((dados?.cargos ?? []).map((c) => c.nivel))]

  const colunas: ColunaTabela<Cargo>[] = [
    { chave: 'nome', cabecalho: 'Cargo', celula: (c) => <span className="font-medium">{c.nome}</span>, ocultarNoCelular: true },
    { chave: 'nivel', cabecalho: 'Nível', celula: (c) => ROTULO_NIVEL[c.nivel] },
    { chave: 'area', cabecalho: 'Área', celula: (c) => nomeDaArea(c.area) },
    {
      chave: 'permissoes',
      cabecalho: 'Permissões',
      celula: (c) => (c.completo ? 'Todas' : <span className="tabular-nums">{c.permissoes.length}</span>),
    },
    { chave: 'pessoas', cabecalho: 'Pessoas', alinhamento: 'direita', celula: (c) => <span className="tabular-nums">{c.pessoas}</span> },
    {
      chave: 'acoes',
      cabecalho: 'Ações',
      celula: (c) => (
        <span className="flex gap-2">
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<Pencil />}
            aria-label={`${c.pode_editar && !c.arquivado_em ? 'Editar' : 'Ver'} ${c.nome}`}
            className="toque-seguro px-2"
            onClick={() => setEditando(c)}
          />
          {c.pode_editar && !c.arquivado_em && (
            <Botao
              variante="secundaria"
              tamanho="sm"
              icone={<Archive />}
              aria-label={`Arquivar ${c.nome}`}
              className="toque-seguro px-2"
              onClick={() => setArquivando(c)}
            />
          )}
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Cargos e permissões"
        rotuloAjuda="Sobre os cargos"
        ajuda="Cada cargo tem um nível, uma área e a lista do que ele libera. Toda pessoa tem um cargo; mudar o cargo muda na hora todo mundo que está nele."
      >
        <Botao
          variante="secundaria"
          icone={<Archive />}
          aria-pressed={verArquivados}
          className={verArquivados ? 'border-acao-ativa' : undefined}
          onClick={() => setVerArquivados((v) => !v)}
        >
          {verArquivados ? 'Voltar aos cargos' : 'Arquivados'}
        </Botao>
        {pode('super.areas') && (
          <Botao variante="secundaria" icone={<Building2 />} onClick={() => setAreasAbertas(true)}>
            Áreas da empresa
          </Botao>
        )}
        {pode('configuracoes.cargos.gerir') && (
          <Botao icone={<Plus />} onClick={() => setEditando('novo')}>
            Novo cargo
          </Botao>
        )}
      </CabecalhoDaTela>

      <div className="grid grid-cols-1 gap-3 sm:max-w-xl sm:grid-cols-2">
        <Selecao
          rotulo="Nível"
          valor={nivel}
          aoMudar={setNivel}
          opcoes={[{ valor: 'todos', rotulo: 'Todos os níveis' }, ...niveisNaLista.map((n) => ({ valor: n, rotulo: ROTULO_NIVEL[n] }))]}
        />
        <Selecao
          rotulo="Área"
          valor={area}
          aoMudar={setArea}
          opcoes={[{ valor: 'todas', rotulo: 'Todas as áreas' }, ...(dados?.areas ?? []).map((a) => ({ valor: a.codigo, rotulo: a.nome }))]}
        />
      </div>

      {consulta.error && (
        <p className="text-sm text-danificado-forte" role="alert">
          {consulta.error.message}
        </p>
      )}
      <Tabela
        legenda="Cargos da empresa"
        colunas={colunas}
        dados={lista}
        chaveDe={(c) => c.id}
        tituloCelular={(c) => c.nome}
        vazio={consulta.isPending ? 'Carregando…' : 'Nenhum cargo com esse filtro.'}
      />

      {editando && dados && <EditarCargo key={editando === 'novo' ? 'novo' : editando.id} cargo={editando === 'novo' ? null : editando} tela={dados} aoFechar={() => setEditando(null)} />}
      {arquivando && dados && <ArquivarCargo cargo={arquivando} cargos={dados.cargos} aoFechar={() => setArquivando(null)} />}
      {areasAbertas && dados && <Areas areas={dados.areas} aoFechar={() => setAreasAbertas(false)} />}
    </div>
  )
}

function EditarCargo({ cargo, tela, aoFechar }: { cargo: Cargo | null; tela: TelaCargos; aoFechar: () => void }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const podeEditar = cargo ? cargo.pode_editar && !cargo.arquivado_em : true
  // SESSAO-76: o nível Admin só aparece para quem tem a permissão dos cargos de Admin (o banco confere de novo)
  const { pode } = usePermissao()
  const niveis = tela.niveis.filter((n) => n !== 'super_admin' && (n !== 'admin' || (tela.niveis.includes('super_admin') && pode('super.cargos_admin'))))
  const [nome, setNome] = useState(cargo?.nome ?? '')
  const [nivel, setNivel] = useState<Nivel>(cargo?.nivel ?? 'operador')
  const [area, setArea] = useState(cargo?.area ?? '')
  const [modo, setModo] = useState<string>(cargo?.modo ?? 'nenhum')
  const [completo, setCompleto] = useState(cargo?.completo ?? false)
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(cargo?.permissoes ?? []))
  const possoDar = useMemo(() => new Set(tela.posso_dar), [tela.posso_dar])

  const salvar = useMutation({
    mutationFn: () =>
      salvarCargo({
        id: cargo?.id ?? null,
        nome: nome.trim(),
        nivel,
        area,
        permissoes: completo && nivel === 'admin' ? ['*'] : [...marcadas],
        modo: modo === 'nenhum' || nivel !== 'operador' ? null : (modo as Cargo['modo']),
      }),
    onSuccess: async () => {
      notificar({
        titulo: `Cargo ${nome.trim()} salvo`,
        descricao: cargo?.pessoas ? `Já vale para ${cargo.pessoas === 1 ? 'a pessoa' : `as ${cargo.pessoas} pessoas`} deste cargo.` : undefined,
        tom: 'perfeito',
      })
      await cliente.invalidateQueries({ queryKey: ['cargos'] })
      await cliente.invalidateQueries({ queryKey: ['equipe'] })
      aoFechar()
    },
  })

  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={cargo ? cargo.nome : 'Novo cargo'}
      descricao={podeEditar ? 'O nível diz quem está acima de quem; a lista diz o que o cargo libera.' : 'Só para ver: este cargo é do seu nível ou de cima.'}
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            {podeEditar ? 'Cancelar' : 'Fechar'}
          </Botao>
          {podeEditar && (
            <Botao icone={<Check />} carregando={salvar.isPending} disabled={!nome.trim() || !area} onClick={() => salvar.mutate()}>
              Salvar cargo
            </Botao>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {podeEditar && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo rotulo="Nome do cargo" placeholder="Ex.: Gestor da Loja" value={nome} onChange={(e) => setNome(e.target.value)} />
            <Selecao rotulo="Nível" valor={nivel} aoMudar={(v) => setNivel(v as Nivel)} opcoes={niveis.map((n) => ({ valor: n, rotulo: ROTULO_NIVEL[n] }))} />
            <Selecao rotulo="Área" valor={area} aoMudar={setArea} opcoes={tela.areas.map((a) => ({ valor: a.codigo, rotulo: a.nome }))} />
            {nivel === 'operador' && cargo?.modo !== 'tablet' && (
              <Selecao rotulo="A conta vive numa tela só?" valor={modo} aoMudar={setModo} opcoes={MODOS} />
            )}
            {nivel === 'admin' && (
              <Selecao
                rotulo="O que este Admin pode"
                valor={completo ? 'tudo' : 'lista'}
                aoMudar={(v) => setCompleto(v === 'tudo')}
                opcoes={[
                  { valor: 'tudo', rotulo: 'Tudo, e o que for criado depois' },
                  { valor: 'lista', rotulo: 'Só o que estiver marcado' },
                ]}
              />
            )}
          </div>
        )}
        {salvar.error && (
          <p className="text-sm text-danificado-forte" role="alert">
            {salvar.error.message}
          </p>
        )}
        {podeEditar && completo && nivel === 'admin' ? (
          <p className="rounded-dm border border-borda p-4 text-sm text-texto-suave">
            Este cargo abre a plataforma inteira. Para cortar alguma coisa, escolha “Só o que estiver marcado”.
          </p>
        ) : (
          <ArvorePermissoes marcadas={marcadas} aoMudar={podeEditar ? setMarcadas : undefined} possoDar={possoDar} soMarcadas={!podeEditar} />
        )}
      </div>
    </Modal>
  )
}

function ArquivarCargo({ cargo, cargos, aoFechar }: { cargo: Cargo; cargos: Cargo[]; aoFechar: () => void }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const [destino, setDestino] = useState('')
  const arquivar = useMutation({
    mutationFn: () => arquivarCargo(cargo.id, destino ? Number(destino) : null),
    onSuccess: async () => {
      notificar({ titulo: `Cargo ${cargo.nome} arquivado`, tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: ['cargos'] })
      await cliente.invalidateQueries({ queryKey: ['equipe'] })
      aoFechar()
    },
  })
  const temGente = cargo.pessoas > 0
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={`Arquivar ${cargo.nome}`}
      descricao={temGente ? `${cargo.pessoas === 1 ? 'Uma pessoa está' : `${cargo.pessoas} pessoas estão`} neste cargo. Escolha para qual cargo vão.` : 'Ninguém está neste cargo. Ele sai das opções e a história continua.'}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={<Archive />} carregando={arquivar.isPending} disabled={temGente && !destino} onClick={() => arquivar.mutate()}>
            Arquivar cargo
          </Botao>
        </>
      }
    >
      {temGente && (
        <Selecao
          rotulo="Passar para"
          valor={destino}
          aoMudar={setDestino}
          opcoes={cargos.filter((c) => c.id !== cargo.id && !c.arquivado_em && c.pode_editar && !c.modo).map((c) => ({ valor: String(c.id), rotulo: c.nome }))}
        />
      )}
      {arquivar.error && (
        <p className="mt-3 text-sm text-danificado-forte" role="alert">
          {arquivar.error.message}
        </p>
      )}
    </Modal>
  )
}

function Areas({ areas, aoFechar }: { areas: AreaDaEmpresa[]; aoFechar: () => void }) {
  const cliente = useQueryClient()
  const [nova, setNova] = useState('')
  const salvar = useMutation({
    mutationFn: (v: { id: number | null; nome: string; arquivar?: boolean }) => salvarArea(v.id, v.nome, v.arquivar),
    onSuccess: async (_, v) => {
      if (v.id === null) setNova('')
      await cliente.invalidateQueries({ queryKey: ['cargos'] })
      await cliente.invalidateQueries({ queryKey: ['equipe'] })
    },
  })
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo="Áreas da empresa"
      descricao="Toda pessoa e todo cargo têm uma área. O nome muda em toda a plataforma."
      rodape={
        <Botao variante="secundaria" onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2">
          {areas.map((a) => (
            <li key={`${a.id}-${a.nome}`}>
              <LinhaDaArea area={a} ocupado={salvar.isPending} aoSalvar={(nome, arquivar) => salvar.mutate({ id: a.id, nome, arquivar })} />
            </li>
          ))}
        </ul>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (nova.trim()) salvar.mutate({ id: null, nome: nova.trim() })
          }}
        >
          <div className="min-w-0 flex-1">
            <Campo rotulo="Nova área" value={nova} onChange={(e) => setNova(e.target.value)} />
          </div>
          <Botao type="submit" icone={<Plus />} disabled={!nova.trim()} carregando={salvar.isPending}>
            Criar
          </Botao>
        </form>
        {salvar.error && (
          <p className="text-sm text-danificado-forte" role="alert">
            {salvar.error.message}
          </p>
        )}
      </div>
    </Modal>
  )
}

function LinhaDaArea({ area, ocupado, aoSalvar }: { area: AreaDaEmpresa; ocupado: boolean; aoSalvar: (nome: string, arquivar: boolean) => void }) {
  const [nome, setNome] = useState(area.nome)
  const mudou = nome.trim() !== '' && nome.trim() !== area.nome
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Campo rotulo={`Nome da área ${area.nome}`} value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <Botao variante="secundaria" icone={<Check />} aria-label={`Salvar o nome da área ${area.nome}`} disabled={!mudou || ocupado} onClick={() => aoSalvar(nome.trim(), false)} />
      <Botao variante="secundaria" icone={<Archive />} aria-label={`Arquivar a área ${area.nome}`} disabled={ocupado} onClick={() => aoSalvar(area.nome, true)} />
    </div>
  )
}
