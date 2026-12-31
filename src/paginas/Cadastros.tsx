import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  CirclePause,
  ClipboardCheck,
  ListPlus,
  MessageSquareText,
  DoorOpen,
  Pause,
  Pencil,
  Plus,
  Tag,
  Trash2,
  ListChecks,
  X,
} from 'lucide-react'
import { Abas, Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { usePermissao } from '@/permissoes/usePermissao'
import { FiltroPill } from '@/dashboards/componentes/Filtros'
import {
  arquivarCampo,
  arquivarEtiqueta,
  excluirCampo,
  excluirEtiqueta,
  salvarCampo,
  salvarEtiqueta,
} from '@/utilitarios/api'
import { useCampos, useEtiquetas } from '@/utilitarios/consultas'
import { listarMotivosComMarca, salvarMotivoComMarca } from '@/utilitarios/api'
import type { MotivoComMarca } from '@/utilitarios/api'
import { listarMotivos, salvarMotivo } from '@/rotas/api'
import type { TipoMotivo, TipoMotivoComStandby } from '@/rotas/api'
import { PilulaEtiqueta } from '@/utilitarios/PilulaEtiqueta'
import { CORES_ETIQUETA, ROTULO_COR, ROTULO_TIPO_CAMPO, TIPOS_CAMPO } from '@/utilitarios/tipos'
import type { CampoCustomizado, CorEtiqueta, Etiqueta, TipoCampo } from '@/utilitarios/tipos'

// ↪️ SESSAO-87 (o dono, 17/12): "Utilitários" deixou de existir — os motivos viraram a
// tela Motivos (as seis listas como abas) e as etiquetas e os campos, a tela
// Etiquetas e campos. Cada aba continua com a permissão de hoje (as portas conferem).
type AbaMotivos = 'entrega' | 'pausa' | 'saida' | 'standby' | 'mover' | 'conferencia'
type AbaEtiquetasCampos = 'etiquetas' | 'campos'

const ABAS_MOTIVOS: { valor: AbaMotivos; rotulo: string; icone: ReactNode }[] = [
  { valor: 'entrega', rotulo: 'Da entrega', icone: <MessageSquareText aria-hidden className="size-4" /> },
  { valor: 'pausa', rotulo: 'De pausa', icone: <Pause aria-hidden className="size-4" /> },
  { valor: 'saida', rotulo: 'De saída', icone: <DoorOpen aria-hidden className="size-4" /> },
  { valor: 'standby', rotulo: 'De stand-by', icone: <CirclePause aria-hidden className="size-4" /> },
  { valor: 'mover', rotulo: 'Do Mover', icone: <ArrowRightLeft aria-hidden className="size-4" /> },
  { valor: 'conferencia', rotulo: 'De conferência', icone: <ClipboardCheck aria-hidden className="size-4" /> },
]

/**
 * Configurações › Produção › Motivos (SESSAO-87 — antes, as seis abas de motivos de
 * Utilitários, SESSAO-27 · D-101): as listas de motivos que as telas pedem.
 */
export function ConfigMotivos() {
  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('aba')
  const aba: AbaMotivos = ABAS_MOTIVOS.some((a) => a.valor === pedida) ? (pedida as AbaMotivos) : 'entrega'

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Motivos"
        icone={<ListChecks />}
        rotuloAjuda="Para que servem os motivos"
        ajuda={
          <span className="flex flex-col gap-2">
            <span>
              Motivos da entrega são as frases curtas escolhidas ao marcar "não entregue", ao
              desfazer uma entrega, ao marcar o pedido como devolvido, na entrega parcial e ao recusar
              um pedido de vaga.
            </span>
            <span>
              Motivos de pausa são escolhidos ao pausar um card em execução ou ao soltá-lo numa
              etapa de parada. O motivo marcado como especial não conta o tempo parado contra o
              funcionário (quem pausa não vê a marca).
            </span>
            <span>
              Motivos de stand-by são escolhidos pelo PCP ao segurar um pedido (o pedido para de
              contar tempo e sai das rotas até voltar).
            </span>
            <span>
              Motivos do Mover são escolhidos pelo líder ou admin ao mandar um card para a fila de
              outro setor pelo botão Mover.
            </span>
            <span>
              Motivos de conferência são escolhidos pelo líder ou admin ao considerar ou descartar
              um tempo em Dashboards → Tempos de produção → Conferir.
            </span>
            <span>Usado não se exclui: arquiva, e a história fica.</span>
          </span>
        }
      >
        <Abas
          rotulo="Que lista de motivos"
          idBase="motivos"
          className="mr-auto"
          valor={aba}
          aoMudar={(valor) => setParametros(valor === 'entrega' ? {} : { aba: valor }, { replace: true })}
          abas={ABAS_MOTIVOS}
        />
      </CabecalhoDaTela>

      <div role="tabpanel" id="motivos-painel" aria-labelledby={`motivos-aba-${aba}`}>
        {aba === 'pausa' ? (
          <PainelMotivos listas={MOTIVOS_PAUSA} />
        ) : aba === 'saida' ? (
          <PainelMotivos listas={MOTIVOS_SAIDA} />
        ) : aba === 'standby' ? (
          <PainelMotivos listas={MOTIVOS_STANDBY} />
        ) : aba === 'mover' ? (
          <PainelMotivos listas={MOTIVOS_MOVER} />
        ) : aba === 'conferencia' ? (
          <PainelMotivos listas={MOTIVOS_CONFERENCIA} />
        ) : (
          <PainelMotivos listas={MOTIVOS_ENTREGA} />
        )}
      </div>
    </div>
  )
}

/**
 * Configurações › Produção › Etiquetas e campos (SESSAO-87 — antes, as duas
 * primeiras abas de Utilitários, SESSAO-27 · D-101). Cada aba aparece para quem
 * tem a permissão dela (as portas conferem de novo).
 */
export function ConfigEtiquetasCampos() {
  const [parametros, setParametros] = useSearchParams()
  const { pode } = usePermissao()
  const veEtiquetas = pode('configuracoes.etiquetas.gerir')
  const veCampos = pode('configuracoes.campos.gerir')
  const pedida = parametros.get('aba')
  const aba: AbaEtiquetasCampos =
    (pedida === 'campos' && veCampos) || !veEtiquetas ? 'campos' : 'etiquetas'
  const abas: { valor: AbaEtiquetasCampos; rotulo: string; icone: ReactNode }[] = [
    ...(veEtiquetas ? [{ valor: 'etiquetas' as const, rotulo: 'Etiquetas', icone: <Tag aria-hidden className="size-4" /> }] : []),
    ...(veCampos ? [{ valor: 'campos' as const, rotulo: 'Campos customizados', icone: <ListPlus aria-hidden className="size-4" /> }] : []),
  ]

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Etiquetas e campos"
        icone={<Tag />}
        rotuloAjuda="Para que servem as etiquetas e os campos"
        ajuda={
          <span className="flex flex-col gap-2">
            <span>
              Etiquetas são marcas coloridas que as automações põem e tiram dos cards — um card pode
              ter várias, e elas aparecem no quadro e no tablet.
            </span>
            <span>
              Campos customizados são informações a mais que você define: valem nas peças, nos
              pedidos ou nos dois. A automação preenche, e o admin também pode preencher à mão no
              card.
            </span>
            <span>Usado não se exclui: arquiva, e a história fica.</span>
          </span>
        }
      >
        {abas.length > 1 && (
          <Abas
            rotulo="O que cadastrar"
            idBase="etiquetas-campos"
            className="mr-auto"
            valor={aba}
            aoMudar={(valor) => setParametros(valor === 'etiquetas' ? {} : { aba: valor }, { replace: true })}
            abas={abas}
          />
        )}
      </CabecalhoDaTela>

      <div role="tabpanel" id="etiquetas-campos-painel" aria-labelledby={`etiquetas-campos-aba-${aba}`}>
        {aba === 'campos' ? <PainelCampos /> : <PainelEtiquetas />}
      </div>
    </div>
  )
}

function useErro() {
  const notificar = useNotificacao()
  return (excecao: unknown) =>
    notificar({
      titulo: 'Não deu certo',
      descricao: excecao instanceof Error ? excecao.message : 'Tente de novo.',
      tom: 'danificado',
    })
}

// ---------------------------------------------------------------------------
// Etiquetas
// ---------------------------------------------------------------------------

function PainelEtiquetas() {
  const notificar = useNotificacao()
  const aoErro = useErro()
  const clienteQuery = useQueryClient()
  const { data: etiquetas = [], isPending } = useEtiquetas()
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false)
  const [editando, setEditando] = useState<Etiqueta | 'nova' | null>(null)
  const [excluindo, setExcluindo] = useState<Etiqueta | null>(null)

  const invalidar = () => clienteQuery.invalidateQueries({ queryKey: ['etiquetas'] })
  const arquivar = useMutation({
    mutationFn: ({ id, arquivar: a }: { id: number; arquivar: boolean }) => arquivarEtiqueta(id, a),
    onSuccess: async (_d, { arquivar: a }) => {
      notificar({ titulo: a ? 'Etiqueta arquivada' : 'Etiqueta reativada', tom: 'perfeito' })
      await invalidar()
    },
    onError: aoErro,
  })
  const excluir = useMutation({
    mutationFn: excluirEtiqueta,
    onSuccess: async () => {
      notificar({ titulo: 'Etiqueta excluída', tom: 'perfeito' })
      setExcluindo(null)
      await invalidar()
    },
    onError: (excecao) => {
      setExcluindo(null)
      aoErro(excecao)
    },
  })

  const visiveis = etiquetas.filter((e) => mostrarArquivadas || e.arquivada_em === null)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroPill
          rotulo="Mostrar"
          opcoes={[
            { valor: 'ativas', rotulo: 'Ativas' },
            { valor: 'todas', rotulo: 'Com as arquivadas' },
          ]}
          valor={mostrarArquivadas ? 'todas' : 'ativas'}
          aoMudar={(v) => setMostrarArquivadas(v === 'todas')}
        />
        <Botao icone={<Plus />} onClick={() => setEditando('nova')}>
          Nova etiqueta
        </Botao>
      </div>

      {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
      {!isPending && visiveis.length === 0 && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          Nenhuma etiqueta cadastrada ainda.
        </p>
      )}
      {visiveis.length > 0 && (
        <ul className="rounded-dm-lg border border-borda bg-superficie">
          {visiveis.map((e) => (
            <li
              key={e.id}
              className={cn(
                'flex flex-wrap items-center gap-3 border-b border-borda px-4 py-2 last:border-b-0',
                e.arquivada_em && 'opacity-70',
              )}
            >
              <PilulaEtiqueta etiqueta={e} />
              <span className="text-xs text-texto-suave">{ROTULO_COR[e.cor]}</span>
              {e.arquivada_em && (
                <span className="rounded-full bg-superficie-sutil px-2 py-0.5 text-xs text-texto-suave">
                  arquivada
                </span>
              )}
              <span className="ml-auto flex items-center gap-1">
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={<Pencil />}
                  onClick={() => setEditando(e)}
                >
                  Editar
                </Botao>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={e.arquivada_em ? <ArchiveRestore /> : <Archive />}
                  carregando={arquivar.isPending && arquivar.variables?.id === e.id}
                  onClick={() => arquivar.mutate({ id: e.id, arquivar: e.arquivada_em === null })}
                >
                  {e.arquivada_em ? 'Reativar' : 'Arquivar'}
                </Botao>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={<Trash2 />}
                  aria-label={`Excluir a etiqueta ${e.nome}`}
                  onClick={() => setExcluindo(e)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <ModalEtiqueta
          etiqueta={editando === 'nova' ? null : editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={async () => {
            setEditando(null)
            await invalidar()
          }}
        />
      )}
      <Modal
        aberto={excluindo !== null}
        aoFechar={(aberto) => !aberto && setExcluindo(null)}
        titulo="Excluir a etiqueta?"
        descricao="Só dá para excluir etiqueta que nunca foi usada. Se já foi usada, arquive — a história fica."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setExcluindo(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              carregando={excluir.isPending}
              onClick={() => excluindo && excluir.mutate(excluindo.id)}
            >
              Excluir
            </Botao>
          </>
        }
      >
        {excluindo && <PilulaEtiqueta etiqueta={excluindo} />}
      </Modal>
    </div>
  )
}

function ModalEtiqueta({
  etiqueta,
  aoFechar,
  aoSalvar,
}: {
  etiqueta: Etiqueta | null
  aoFechar: () => void
  aoSalvar: () => Promise<void>
}) {
  const notificar = useNotificacao()
  const aoErro = useErro()
  const [nome, setNome] = useState(etiqueta?.nome ?? '')
  const [cor, setCor] = useState<CorEtiqueta>(etiqueta?.cor ?? 'azul')
  const [erro, setErro] = useState('')

  const salvar = useMutation({
    mutationFn: () => salvarEtiqueta({ id: etiqueta?.id ?? null, nome: nome.trim(), cor }),
    onSuccess: async () => {
      notificar({ titulo: etiqueta ? 'Etiqueta alterada' : 'Etiqueta cadastrada', tom: 'perfeito' })
      await aoSalvar()
    },
    onError: aoErro,
  })

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (!nome.trim()) {
      setErro('Dê um nome à etiqueta.')
      return
    }
    setErro('')
    salvar.mutate()
  }

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo={etiqueta ? 'Editar etiqueta' : 'Nova etiqueta'}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form="form-etiqueta" carregando={salvar.isPending}>
            Salvar
          </Botao>
        </>
      }
    >
      <form id="form-etiqueta" onSubmit={aoEnviar} className="flex flex-col gap-4">
        <Campo
          rotulo="Nome"
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
          erro={erro}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-texto">Cor</legend>
          <div className="flex flex-wrap gap-2">
            {CORES_ETIQUETA.map((c) => (
              <label
                key={c}
                className={cn(
                  'inline-flex min-h-toque-md cursor-pointer items-center gap-2 rounded-dm border px-2',
                  cor === c ? 'border-acao-ativa bg-superficie-sutil' : 'border-borda',
                )}
              >
                <input
                  type="radio"
                  name="cor-etiqueta"
                  value={c}
                  checked={cor === c}
                  onChange={() => setCor(c)}
                  className="size-4 accent-marca-500"
                />
                <PilulaEtiqueta etiqueta={{ nome: ROTULO_COR[c], cor: c }} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-2 text-sm text-texto-suave">
          Como vai ficar: <PilulaEtiqueta etiqueta={{ nome: nome.trim() || 'Etiqueta', cor }} />
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Campos customizados
// ---------------------------------------------------------------------------

function ondeVale(c: Pick<CampoCustomizado, 'em_pecas' | 'em_pedidos' | 'em_avulsos'>): string {
  const onde = [
    c.em_pecas && 'nas peças',
    c.em_pedidos && 'nos pedidos',
    c.em_avulsos && 'nos cards avulsos',
  ].filter(Boolean) as string[]
  if (onde.length === 0) return 'Em lugar nenhum'
  const texto =
    onde.length === 1 ? onde[0] : `${onde.slice(0, -1).join(', ')} e ${onde[onde.length - 1]}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function PainelCampos() {
  const notificar = useNotificacao()
  const aoErro = useErro()
  const clienteQuery = useQueryClient()
  const { data: campos = [], isPending } = useCampos()
  const [mostrarArquivados, setMostrarArquivados] = useState(false)
  const [editando, setEditando] = useState<CampoCustomizado | 'novo' | null>(null)
  const [excluindo, setExcluindo] = useState<CampoCustomizado | null>(null)

  const invalidar = () => clienteQuery.invalidateQueries({ queryKey: ['campos'] })
  const arquivar = useMutation({
    mutationFn: ({ id, arquivar: a }: { id: number; arquivar: boolean }) => arquivarCampo(id, a),
    onSuccess: async (_d, { arquivar: a }) => {
      notificar({ titulo: a ? 'Campo arquivado' : 'Campo reativado', tom: 'perfeito' })
      await invalidar()
    },
    onError: aoErro,
  })
  const excluir = useMutation({
    mutationFn: excluirCampo,
    onSuccess: async () => {
      notificar({ titulo: 'Campo excluído', tom: 'perfeito' })
      setExcluindo(null)
      await invalidar()
    },
    onError: (excecao) => {
      setExcluindo(null)
      aoErro(excecao)
    },
  })

  const visiveis = campos.filter((c) => mostrarArquivados || c.arquivado_em === null)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroPill
          rotulo="Mostrar"
          opcoes={[
            { valor: 'ativos', rotulo: 'Ativos' },
            { valor: 'todos', rotulo: 'Com os arquivados' },
          ]}
          valor={mostrarArquivados ? 'todos' : 'ativos'}
          aoMudar={(v) => setMostrarArquivados(v === 'todos')}
        />
        <Botao icone={<Plus />} onClick={() => setEditando('novo')}>
          Novo campo
        </Botao>
      </div>

      {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
      {!isPending && visiveis.length === 0 && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          Nenhum campo customizado cadastrado ainda.
        </p>
      )}
      {visiveis.length > 0 && (
        <ul className="rounded-dm-lg border border-borda bg-superficie">
          {visiveis.map((c) => (
            <li
              key={c.id}
              className={cn(
                'flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-borda px-4 py-2 last:border-b-0',
                c.arquivado_em && 'opacity-70',
              )}
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-medium text-texto">{c.nome}</span>
                <span className="text-xs text-texto-suave">
                  {ROTULO_TIPO_CAMPO[c.tipo]} · {ondeVale(c)}
                  {c.tipo === 'lista' && c.opcoes.length > 0 && ` · ${c.opcoes.join(', ')}`}
                </span>
              </span>
              {c.arquivado_em && (
                <span className="rounded-full bg-superficie-sutil px-2 py-0.5 text-xs text-texto-suave">
                  arquivado
                </span>
              )}
              <span className="ml-auto flex items-center gap-1">
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={<Pencil />}
                  onClick={() => setEditando(c)}
                >
                  Editar
                </Botao>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={c.arquivado_em ? <ArchiveRestore /> : <Archive />}
                  carregando={arquivar.isPending && arquivar.variables?.id === c.id}
                  onClick={() => arquivar.mutate({ id: c.id, arquivar: c.arquivado_em === null })}
                >
                  {c.arquivado_em ? 'Reativar' : 'Arquivar'}
                </Botao>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={<Trash2 />}
                  aria-label={`Excluir o campo ${c.nome}`}
                  onClick={() => setExcluindo(c)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <ModalCampo
          campo={editando === 'novo' ? null : editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={async () => {
            setEditando(null)
            await invalidar()
          }}
        />
      )}
      <Modal
        aberto={excluindo !== null}
        aoFechar={(aberto) => !aberto && setExcluindo(null)}
        titulo="Excluir o campo?"
        descricao="Só dá para excluir campo que nunca teve valor. Se já foi usado, arquive — a história fica."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setExcluindo(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              carregando={excluir.isPending}
              onClick={() => excluindo && excluir.mutate(excluindo.id)}
            >
              Excluir
            </Botao>
          </>
        }
      >
        {excluindo && <p className="font-medium text-texto">{excluindo.nome}</p>}
      </Modal>
    </div>
  )
}

function ModalCampo({
  campo,
  aoFechar,
  aoSalvar,
}: {
  campo: CampoCustomizado | null
  aoFechar: () => void
  aoSalvar: () => Promise<void>
}) {
  const notificar = useNotificacao()
  const aoErro = useErro()
  const [nome, setNome] = useState(campo?.nome ?? '')
  const [tipo, setTipo] = useState<TipoCampo>(campo?.tipo ?? 'texto')
  const [opcoes, setOpcoes] = useState<string[]>(campo?.opcoes.length ? campo.opcoes : [''])
  const [emPecas, setEmPecas] = useState(campo?.em_pecas ?? true)
  const [emPedidos, setEmPedidos] = useState(campo?.em_pedidos ?? false)
  const [emAvulsos, setEmAvulsos] = useState(campo?.em_avulsos ?? false)
  const [erro, setErro] = useState('')

  const salvar = useMutation({
    mutationFn: () =>
      salvarCampo({
        id: campo?.id ?? null,
        nome: nome.trim(),
        tipo,
        opcoes: tipo === 'lista' ? opcoes.map((o) => o.trim()).filter(Boolean) : [],
        emPecas,
        emPedidos,
        emAvulsos,
      }),
    onSuccess: async () => {
      notificar({ titulo: campo ? 'Campo alterado' : 'Campo cadastrado', tom: 'perfeito' })
      await aoSalvar()
    },
    onError: aoErro,
  })

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (!nome.trim()) return setErro('Dê um nome ao campo.')
    if (!emPecas && !emPedidos && !emAvulsos)
      return setErro('Escolha onde o campo vale: nas peças, nos pedidos ou nos cards avulsos.')
    if (tipo === 'lista' && opcoes.every((o) => !o.trim()))
      return setErro('A lista precisa de pelo menos uma opção.')
    setErro('')
    salvar.mutate()
  }

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo={campo ? 'Editar campo' : 'Novo campo'}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form="form-campo" carregando={salvar.isPending}>
            Salvar
          </Botao>
        </>
      }
    >
      <form id="form-campo" onSubmit={aoEnviar} className="flex flex-col gap-4">
        <Campo
          rotulo="Nome"
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
        />
        <Selecao
          rotulo="Tipo"
          valor={tipo}
          aoMudar={(v) => setTipo(v as TipoCampo)}
          opcoes={TIPOS_CAMPO.map((t) => ({ valor: t, rotulo: ROTULO_TIPO_CAMPO[t] }))}
          ajuda={campo ? 'Campo que já tem valores não muda de tipo.' : undefined}
        />
        {tipo === 'lista' && (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-texto">Opções</legend>
            {opcoes.map((opcao, indice) => (
              <div key={indice} className="flex items-end gap-2">
                <Campo
                  rotulo={`Opção ${indice + 1}`}
                  rotuloOculto
                  value={opcao}
                  maxLength={60}
                  onChange={(e) =>
                    setOpcoes((atual) => atual.map((o, i) => (i === indice ? e.target.value : o)))
                  }
                />
                <Botao
                  variante="fantasma"
                  icone={<X />}
                  aria-label={`Tirar a opção ${indice + 1}`}
                  onClick={() =>
                    setOpcoes((atual) =>
                      atual.length > 1 ? atual.filter((_, i) => i !== indice) : [''],
                    )
                  }
                />
              </div>
            ))}
            <Botao
              variante="secundaria"
              tamanho="sm"
              icone={<Plus />}
              onClick={() => setOpcoes((atual) => [...atual, ''])}
              className="self-start"
            >
              Mais uma opção
            </Botao>
          </fieldset>
        )}
        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-medium text-texto">Onde o campo vale</legend>
          <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto">
            <input
              type="checkbox"
              className="size-5 accent-marca-500"
              checked={emPecas}
              onChange={(e) => setEmPecas(e.target.checked)}
            />
            Nas peças (os cards que andam pelos setores)
          </label>
          <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto">
            <input
              type="checkbox"
              className="size-5 accent-marca-500"
              checked={emPedidos}
              onChange={(e) => setEmPedidos(e.target.checked)}
            />
            Nos pedidos (o card do pedido no PCP e a lista de todos os pedidos)
          </label>
          <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto">
            <input
              type="checkbox"
              className="size-5 accent-marca-500"
              checked={emAvulsos}
              onChange={(e) => setEmAvulsos(e.target.checked)}
            />
            Nos cards avulsos (os do Lançamento manual do PCP)
          </label>
        </fieldset>
        {erro && <p className="text-sm text-danificado-forte">{erro}</p>}
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Motivos da entrega (SESSAO-30 · D-116 — "a possibilidade de criar um motivo
// deve estar dentro de configurações, na mesma parte que configura etiquetas e
// campos customizados")
// ---------------------------------------------------------------------------

type ListaDeMotivos = {
  tipo: TipoMotivoComStandby
  titulo: string
  explica: string
  /** SESSAO-38 (D-164): a lista de pausa tem a marca "especial". */
  comMarca?: boolean
}

const MOTIVOS_ENTREGA: ListaDeMotivos[] = [
  {
    tipo: 'nao_entregue',
    titulo: 'Não entregue',
    // SESSAO-100: a "Outra opção" é fixa na janela (não é linha daqui)
    explica:
      'O entregador escolhe um destes ao marcar "não entregue". A opção "Outra opção", escrita na hora, sempre aparece junto.',
  },
  {
    tipo: 'desfazer_entrega',
    titulo: 'Desfazer a entrega',
    explica: 'Escolhido ao desfazer uma entrega do dia.',
  },
  {
    // SESSAO-31 (D-129): o "Pedido devolvido" é da logística, com motivo.
    tipo: 'devolucao',
    titulo: 'Pedido devolvido',
    explica: 'A logística escolhe um destes ao marcar o pedido como devolvido.',
  },
  {
    // SESSAO-41 (D-195): a entrega parcial — o entregador ou a logística.
    tipo: 'entrega_parcial',
    titulo: 'Entrega parcial',
    explica:
      'Escolhido ao marcar uma entrega parcial (parte dos móveis voltou para a fábrica). Também dá para escrever uma observação no lugar.',
  },
  {
    // SESSAO-82b: a logística recusa (ou desfaz) o pedido de vaga do vendedor com um destes
    tipo: 'vaga_recusa',
    titulo: 'Recusa do pedido de vaga',
    explica:
      'Escolhido pela logística ao recusar um pedido de vaga de um vendedor ou ao desfazer uma reserva (Rotas › Programação › Pedidos de vaga). A opção "Outro", escrita na hora, sempre aparece junto.',
  },
]

// SESSAO-31 (§4): pausar um card em execução — e parar na etapa que pede o motivo.
const MOTIVOS_PAUSA: ListaDeMotivos[] = [
  {
    tipo: 'pausa',
    titulo: 'Motivos de pausa',
    explica:
      'Escolhido ao pausar um card em execução ou ao soltá-lo numa etapa de parada. A opção "Outro", escrita na hora, sempre aparece junto.',
    // SESSAO-38 (D-164): o motivo especial não conta o tempo do funcionário.
    comMarca: true,
  },
]

const EXPLICA_ESPECIAL =
  'Especial: enquanto a pessoa estiver parada por este motivo, o tempo não conta para ela — não entra como ausente nos tempos por pessoa. Quem pausa não vê diferença nenhuma: para o funcionário é um motivo como outro qualquer.'

// SESSAO-36 (D-146 resposta 6): sair do setor pede o motivo, como a pausa —
// mas a lista é OUTRA (pausa e saída não se misturam).
const MOTIVOS_SAIDA: ListaDeMotivos[] = [
  {
    tipo: 'saida',
    titulo: 'Motivos de saída do setor',
    explica:
      'Escolhido quando a pessoa SAI do setor pelo ícone do tablet (os cards dela pausam juntos). A opção "Outro", escrita na hora, sempre aparece junto.',
  },
]

// SESSAO-38 (D-169): segurar um pedido no PCP pede o motivo — ele vai para a auditoria.
const MOTIVOS_STANDBY: ListaDeMotivos[] = [
  {
    tipo: 'standby',
    titulo: 'Motivos de stand-by',
    explica:
      'Escolhido pelo PCP ao pôr um pedido em stand-by (o motivo é obrigatório e fica na auditoria). A opção "Outro", escrita na hora, sempre aparece junto.',
  },
]

// SESSAO-39 (D-173): o botão Mover pede o motivo — ele entra no painel de motivos.
const MOTIVOS_MOVER: ListaDeMotivos[] = [
  {
    tipo: 'mover',
    titulo: 'Motivos do Mover',
    explica:
      'Escolhido pelo líder ou admin ao mandar um card para a fila de outro setor pelo botão Mover (o motivo é obrigatório e aparece no histórico do card e no painel de motivos). A opção "Outro", escrita na hora, sempre aparece junto.',
  },
]

// SESSAO-43 (F2): considerar ou descartar um tempo pede o motivo — ele vai para a auditoria.
const MOTIVOS_CONFERENCIA: ListaDeMotivos[] = [
  {
    tipo: 'conferencia',
    titulo: 'Motivos de conferência',
    explica:
      'Escolhido pelo líder do setor ou admin ao considerar ou descartar um tempo na conferência (o motivo é obrigatório e fica na auditoria). A opção "Outro", escrita na hora, sempre aparece junto.',
  },
]

function PainelMotivos({ listas }: { listas: ListaDeMotivos[] }) {
  // Uma lista só (a de pausa) ocupa a largura toda, como as outras abas.
  return (
    <div className={cn('grid grid-cols-1 gap-4', listas.length > 1 && 'lg:grid-cols-2')}>
      {listas.map((l) => (
        <ListaMotivos key={l.tipo} {...l} />
      ))}
    </div>
  )
}

/** A caixinha "Especial" (SESSAO-38 · D-164) — no cadastro e na edição do motivo de pausa. */
function CaixaEspecial({
  marcada,
  aoMudar,
}: {
  marcada: boolean
  aoMudar: (marcada: boolean) => void
}) {
  return (
    <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto">
      <input
        type="checkbox"
        className="size-5 accent-marca-500"
        checked={marcada}
        onChange={(e) => aoMudar(e.target.checked)}
      />
      Especial (o tempo parado não conta para o funcionário)
    </label>
  )
}

function ListaMotivos({
  tipo,
  titulo,
  explica,
  comMarca = false,
}: {
  tipo: TipoMotivoComStandby
  titulo: string
  explica: string
  comMarca?: boolean
}) {
  const notificar = useNotificacao()
  const aoErro = useErro()
  const clienteQuery = useQueryClient()
  const [novo, setNovo] = useState('')
  const [novoEspecial, setNovoEspecial] = useState(false)
  const [editando, setEditando] = useState<{ id: number; texto: string; especial: boolean } | null>(
    null,
  )
  // A lista de pausa vem pela porta do admin, que traz a marca (a lista do
  // funcionário não a traz). As outras listas seguem como sempre.
  const { data: motivos = [], isPending } = useQuery<MotivoComMarca[]>({
    queryKey: ['motivos', tipo, comMarca ? 'com-marca' : 'todos'],
    queryFn: async () =>
      comMarca
        ? // a lista com a marca é só a de pausa (o stand-by nunca é especial)
          listarMotivosComMarca(tipo as TipoMotivo)
        : (await listarMotivos(tipo, true)).map((m) => ({ ...m, especial: false })),
  })
  const salvar = useMutation({
    mutationFn: (m: {
      id: number | null
      texto: string
      ordem?: number | null
      ativo?: boolean
      especial?: boolean
    }) =>
      comMarca
        ? salvarMotivoComMarca({ ...m, tipo: tipo as TipoMotivo })
        : salvarMotivo({ id: m.id, texto: m.texto, ordem: m.ordem, ativo: m.ativo, tipo }),
    onSuccess: async (_d, m) => {
      notificar({ titulo: m.id === null ? 'Motivo cadastrado' : 'Motivo salvo', tom: 'perfeito' })
      setNovo('')
      setNovoEspecial(false)
      setEditando(null)
      await clienteQuery.invalidateQueries({ queryKey: ['motivos', tipo] })
    },
    onError: aoErro,
  })

  function aoCadastrar(e: FormEvent) {
    e.preventDefault()
    if (novo.trim().length >= 2)
      salvar.mutate({ id: null, texto: novo, ...(comMarca ? { especial: novoEspecial } : {}) })
  }

  return (
    <section
      className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4"
      aria-label={titulo}
    >
      <div>
        <h2 className="text-base font-semibold text-texto">{titulo}</h2>
        <p className="text-sm text-texto-suave">{explica}</p>
        {comMarca && <p className="mt-1 text-sm text-texto-suave">{EXPLICA_ESPECIAL}</p>}
      </div>
      {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
      <ul className="flex flex-col divide-y divide-borda">
        {motivos.map((m: MotivoComMarca) => (
          <li key={m.id} className="flex flex-wrap items-center gap-2 py-2">
            {editando?.id === m.id ? (
              <form
                className="flex flex-1 flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  salvar.mutate({
                    id: m.id,
                    texto: editando.texto,
                    ativo: m.ativo,
                    ...(comMarca ? { especial: editando.especial } : {}),
                  })
                }}
              >
                <div className="min-w-48 flex-1">
                  <Campo
                    rotulo="Motivo"
                    value={editando.texto}
                    maxLength={80}
                    onChange={(e) => setEditando({ ...editando, texto: e.target.value })}
                  />
                </div>
                {comMarca && (
                  <CaixaEspecial
                    marcada={editando.especial}
                    aoMudar={(especial) => setEditando({ ...editando, especial })}
                  />
                )}
                <Botao type="submit" tamanho="sm" carregando={salvar.isPending}>
                  Salvar
                </Botao>
                <Botao
                  type="button"
                  variante="fantasma"
                  tamanho="sm"
                  icone={<X />}
                  onClick={() => setEditando(null)}
                >
                  Cancelar
                </Botao>
              </form>
            ) : (
              <>
                <span
                  className={cn(
                    'flex-1 text-sm',
                    m.ativo ? 'text-texto' : 'text-texto-fraco line-through',
                  )}
                >
                  {m.texto}
                  {comMarca && m.especial && (
                    <span className="ml-2 inline-flex items-center rounded-full bg-superficie-sutil px-2 py-0.5 text-xs font-medium text-texto-suave">
                      Especial · não conta o tempo
                    </span>
                  )}
                </span>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={<Pencil />}
                  aria-label={`Editar "${m.texto}"`}
                  onClick={() => setEditando({ id: m.id, texto: m.texto, especial: m.especial })}
                />
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  icone={m.ativo ? <Archive /> : <ArchiveRestore />}
                  carregando={salvar.isPending && salvar.variables?.id === m.id}
                  onClick={() => salvar.mutate({ id: m.id, texto: m.texto, ativo: !m.ativo })}
                >
                  {m.ativo ? 'Desligar' : 'Religar'}
                </Botao>
              </>
            )}
          </li>
        ))}
      </ul>
      <form className="flex flex-wrap items-end gap-2" onSubmit={aoCadastrar}>
        <div className="min-w-48 flex-1">
          <Campo
            rotulo="Novo motivo"
            placeholder="Uma frase curta"
            maxLength={80}
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
          />
        </div>
        {comMarca && <CaixaEspecial marcada={novoEspecial} aoMudar={setNovoEspecial} />}
        <Botao
          type="submit"
          icone={<Plus />}
          disabled={novo.trim().length < 2}
          carregando={salvar.isPending && salvar.variables?.id === null}
        >
          Cadastrar
        </Botao>
      </form>
    </section>
  )
}
