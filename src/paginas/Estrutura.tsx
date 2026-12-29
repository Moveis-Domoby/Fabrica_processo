import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Ban,
  ChevronDown,
  ChevronRight,
  CircleCheckBig,
  Pause,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  TriangleAlert,
} from 'lucide-react'
import { AVISO_FIM_DE_LINHA, avisarFimDeLinha } from '@/kanban/etapaDesativada'
import { Botao, Campo, Dica, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { setorPinDefinir } from '@/autenticacao/api'
import {
  atualizarEtapa,
  atualizarSetor,
  buscarEtapasDoSetor,
  buscarSetores,
  codigoDeSetor,
  criarEtapa,
  criarSetor,
  definirLimiteExecucoes,
  definirCorDoSetor,
  definirQualidadeSetor,
} from '@/kanban/api'
import type { Etapa, Setor, TipoQualidade } from '@/kanban/tipos'
import { pode, podeComoGestor } from '@/permissoes/motor'
import { BolinhaDoSetor } from '@/setores/BolinhaDoSetor'
import { CORES_DO_SETOR, NOME_DA_COR, ehCorDoSetor } from '@/setores/corDoSetor'

const ROTULO_PAPEL_FLUXO: Record<Setor['papel_no_fluxo'], string> = {
  entrada: 'entrada do fluxo',
  producao: 'produção',
  terminal: 'fim de linha',
}

/**
 * Estrutura do kanban (RF-07/D-12/D-14): setores e as etapas internas de cada
 * um. Admin mexe em tudo; líder, nas etapas dos setores em que é líder — o
 * RLS da SESSAO-02 garante isso por baixo. Desativar, nunca apagar: o
 * histórico de eventos aponta para setores e etapas para sempre.
 */
export function Estrutura() {
  const { perfil, vinculos } = useSessao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [parametros] = useSearchParams()

  const editaSetores = pode(perfil, 'configuracoes.setores.editar')
  const podeGerirEtapasDe = (setorId: number) => podeComoGestor(perfil, vinculos, 'configuracoes.setores.etapas', setorId)

  const { data: setores = [] } = useQuery({
    queryKey: ['setores', 'todos'],
    queryFn: () => buscarSetores(true),
  })

  const setorDaUrl = Number(parametros.get('setor'))
  const [expandido, setExpandido] = useState<number | null>(
    Number.isFinite(setorDaUrl) && setorDaUrl > 0 ? setorDaUrl : null,
  )

  const [modalNovoSetor, setModalNovoSetor] = useState(false)
  const [nomeNovoSetor, setNomeNovoSetor] = useState('')
  const [setorEmEdicao, setSetorEmEdicao] = useState<Setor | null>(null)
  const [nomeEditado, setNomeEditado] = useState('')
  const [setorParaDesativar, setSetorParaDesativar] = useState<Setor | null>(null)
  const [erroModal, setErroModal] = useState('')

  function aoErro(excecao: unknown) {
    notificar({
      titulo: 'Não deu certo',
      descricao: excecao instanceof Error ? excecao.message : 'Tente de novo.',
      tom: 'danificado',
    })
  }

  async function invalidarEstrutura() {
    await Promise.all([
      clienteQuery.invalidateQueries({ queryKey: ['setores'] }),
      clienteQuery.invalidateQueries({ queryKey: ['etapas'] }),
      clienteQuery.invalidateQueries({ queryKey: ['etapas-ativas'] }),
    ])
  }

  const criarSetorMutacao = useMutation({
    mutationFn: ({ nome, ordem }: { nome: string; ordem: number }) => criarSetor(nome, ordem),
    onSuccess: async () => {
      notificar({ titulo: 'Setor criado', tom: 'perfeito' })
      setModalNovoSetor(false)
      setNomeNovoSetor('')
      await invalidarEstrutura()
    },
    onError: (e) => setErroModal(e instanceof Error ? e.message : 'Não deu certo.'),
  })

  const atualizarSetorMutacao = useMutation({
    mutationFn: ({
      id,
      mudancas,
    }: {
      id: number
      mudancas: Parameters<typeof atualizarSetor>[1]
    }) => atualizarSetor(id, mudancas),
    onSuccess: invalidarEstrutura,
    onError: aoErro,
  })

  function trocarOrdemSetor(indice: number, direcao: -1 | 1) {
    const a = setores[indice]
    const b = setores[indice + direcao]
    if (!a || !b) return
    const ordemA = a.ordem === b.ordem ? indice + direcao + 1 : b.ordem
    const ordemB = a.ordem === b.ordem ? indice + 1 : a.ordem
    atualizarSetorMutacao.mutate({ id: a.id, mudancas: { ordem: ordemA } })
    atualizarSetorMutacao.mutate({ id: b.id, mudancas: { ordem: ordemB } })
  }

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Setores e etapas"
        rotuloAjuda="Como funcionam setores e etapas"
        ajuda={
          <>
            {/* D-14: toda etapa nasce com timer — código fora da tela (D-27). */}
            Setores e as etapas internas de cada um. Toda etapa cadastrada já nasce contando tempo —
            não existe timer para ligar. Nada aqui se apaga: desativar preserva o histórico.
          </>
        }
      >
        {editaSetores && (
          <Botao
            icone={<Plus />}
            onClick={() => {
              setModalNovoSetor(true)
              setErroModal('')
            }}
          >
            Novo setor
          </Botao>
        )}
      </CabecalhoDaTela>

      <ul className="flex flex-col gap-3">
        {setores.map((setor, indice) => (
          <li key={setor.id}>
            <SecaoSetor
              setor={setor}
              expandido={expandido === setor.id}
              aoExpandir={() => setExpandido(expandido === setor.id ? null : setor.id)}
              podeGerirSetor={editaSetores}
              podeGerirEtapas={podeGerirEtapasDe(setor.id)}
              podeLimite={pode(perfil, 'configuracoes.setores.limite') && (pode(perfil, 'producao.setor.qualquer') || podeComoGestor(perfil, vinculos, 'configuracoes.setores.limite', setor.id))}
              podeQualidade={pode(perfil, 'configuracoes.setores.qualidade')}
              podePin={pode(perfil, 'configuracoes.setores.pin')}
              aoSubir={indice > 0 ? () => trocarOrdemSetor(indice, -1) : undefined}
              aoDescer={indice < setores.length - 1 ? () => trocarOrdemSetor(indice, 1) : undefined}
              aoRenomear={() => {
                setSetorEmEdicao(setor)
                setNomeEditado(setor.nome)
                setErroModal('')
              }}
              aoAlternarAtivo={() => {
                if (setor.ativo) setSetorParaDesativar(setor)
                else atualizarSetorMutacao.mutate({ id: setor.id, mudancas: { ativo: true } })
              }}
              setores={setores}
              aoErro={aoErro}
              aoMudar={invalidarEstrutura}
            />
          </li>
        ))}
      </ul>

      {/* ---------- Novo setor (admin) ---------- */}
      <Modal
        aberto={modalNovoSetor}
        aoFechar={(aberto) => {
          if (!aberto) setModalNovoSetor(false)
        }}
        titulo="Novo setor"
        descricao="O setor nasce como setor de produção, sem etapas — cadastre as etapas dele em seguida."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setModalNovoSetor(false)}>
              Cancelar
            </Botao>
            <Botao
              carregando={criarSetorMutacao.isPending}
              onClick={() => {
                if (nomeNovoSetor.trim().length < 2) {
                  setErroModal('Informe o nome do setor.')
                  return
                }
                setErroModal('')
                criarSetorMutacao.mutate({
                  nome: nomeNovoSetor,
                  ordem: (setores[setores.length - 1]?.ordem ?? 0) + 1,
                })
              }}
            >
              Criar setor
            </Botao>
          </>
        }
      >
        <Campo
          rotulo="Nome do setor"
          ajuda="Como a equipe fala — vira caixa alta: METALURGICA, PINTURA…"
          value={nomeNovoSetor}
          onChange={(e) => setNomeNovoSetor(e.target.value)}
          erro={erroModal || undefined}
        />
      </Modal>

      {/* ---------- Renomear setor (admin) ---------- */}
      <Modal
        aberto={setorEmEdicao !== null}
        aoFechar={(aberto) => {
          if (!aberto) setSetorEmEdicao(null)
        }}
        titulo={setorEmEdicao ? `Renomear ${setorEmEdicao.nome}` : 'Renomear'}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setSetorEmEdicao(null)}>
              Cancelar
            </Botao>
            <Botao
              carregando={atualizarSetorMutacao.isPending}
              onClick={() => {
                if (!setorEmEdicao) return
                if (nomeEditado.trim().length < 2) {
                  setErroModal('Informe o nome.')
                  return
                }
                atualizarSetorMutacao.mutate(
                  { id: setorEmEdicao.id, mudancas: { nome: nomeEditado } },
                  { onSuccess: () => setSetorEmEdicao(null) },
                )
              }}
            >
              Salvar
            </Botao>
          </>
        }
      >
        <Campo
          rotulo="Nome do setor"
          value={nomeEditado}
          onChange={(e) => setNomeEditado(e.target.value)}
          erro={erroModal || undefined}
        />
      </Modal>

      {/* ---------- Desativar setor (admin) ---------- */}
      <Modal
        aberto={setorParaDesativar !== null}
        aoFechar={(aberto) => {
          if (!aberto) setSetorParaDesativar(null)
        }}
        titulo={setorParaDesativar ? `Desativar ${setorParaDesativar.nome}?` : 'Desativar'}
        descricao="O setor some dos quadros e dos destinos de movimentação, mas o histórico continua apontando para ele. Cards que estiverem nele continuam lá até serem movidos. Dá para reativar depois."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setSetorParaDesativar(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              carregando={atualizarSetorMutacao.isPending}
              onClick={() => {
                if (!setorParaDesativar) return
                atualizarSetorMutacao.mutate(
                  { id: setorParaDesativar.id, mudancas: { ativo: false } },
                  { onSuccess: () => setSetorParaDesativar(null) },
                )
              }}
            >
              Desativar setor
            </Botao>
          </>
        }
      />
    </div>
  )
}

// ---------------------------------------------------------------------------

function SecaoSetor(props: {
  setor: Setor
  expandido: boolean
  aoExpandir: () => void
  podeGerirSetor: boolean
  podeGerirEtapas: boolean
  /** SESSAO-76: cada bloco pergunta a sua permissão (o banco confere de novo). */
  podeLimite: boolean
  podeQualidade: boolean
  podePin: boolean
  aoSubir?: () => void
  aoDescer?: () => void
  aoRenomear: () => void
  aoAlternarAtivo: () => void
  /** SESSAO-24: para o "Manda para" das etapas. */
  setores: Setor[]
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor, expandido, podeGerirEtapas } = props
  const producao = setor.papel_no_fluxo === 'producao'
  const mostraLimite = props.podeLimite
  const mostraDelegacao = props.podeGerirSetor
  const mostraEstado = props.podeQualidade && producao
  const mostraPin = props.podePin && producao && setor.ativo
  // SESSAO-100: a cor de referência — quem pode criar e editar setores (nenhuma permissão nova)
  const mostraCor = props.podeGerirSetor

  return (
    <section
      className={cn(
        'rounded-dm-lg border bg-superficie',
        setor.ativo ? 'border-borda' : 'border-borda opacity-60',
      )}
    >
      <header className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4">
        <button
          type="button"
          onClick={props.aoExpandir}
          aria-expanded={expandido}
          className="toque-seguro flex min-h-toque-md flex-1 cursor-pointer items-center gap-2 rounded-dm text-left"
        >
          {expandido ? (
            <ChevronDown aria-hidden className="size-5 shrink-0 text-texto-suave" />
          ) : (
            <ChevronRight aria-hidden className="size-5 shrink-0 text-texto-suave" />
          )}
          {/* SESSAO-100: a cor de referência do setor (a mesma bolinha dos cards de entrega) */}
          <BolinhaDoSetor cor={setor.cor} />
          <span className="font-semibold text-texto">{setor.nome}</span>
          <span className="sr-only">
            {ehCorDoSetor(setor.cor) ? `cor ${NOME_DA_COR[setor.cor]}` : 'sem cor'}
          </span>
          <span className="rounded-full bg-superficie-sutil px-2 py-0.5 text-xs font-medium text-texto-suave">
            {ROTULO_PAPEL_FLUXO[setor.papel_no_fluxo]}
          </span>
          {!setor.ativo && (
            <span className="rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
              desativado
            </span>
          )}
        </button>

        {props.podeGerirSetor && (
          <span className="flex items-center gap-1">
            <Botao
              variante="fantasma"
              tamanho="sm"
              icone={<ArrowUp />}
              aria-label={`Subir ${setor.nome}`}
              disabled={!props.aoSubir}
              onClick={props.aoSubir}
            />
            <Botao
              variante="fantasma"
              tamanho="sm"
              icone={<ArrowDown />}
              aria-label={`Descer ${setor.nome}`}
              disabled={!props.aoDescer}
              onClick={props.aoDescer}
            />
            <Botao variante="fantasma" tamanho="sm" icone={<Pencil />} onClick={props.aoRenomear}>
              Renomear
            </Botao>
            {setor.ativo ? (
              <Botao variante="fantasma" tamanho="sm" onClick={props.aoAlternarAtivo}>
                Desativar
              </Botao>
            ) : (
              <Botao
                variante="fantasma"
                tamanho="sm"
                icone={<RotateCcw />}
                onClick={props.aoAlternarAtivo}
              >
                Reativar
              </Botao>
            )}
          </span>
        )}
      </header>

      {expandido && (
        <>
          {/* ↩️ Ajuste do dono (06/11 — "muito texto, muita informação, deixe mais
              enxuto, porém sem remover funcionalidades"): as configurações do setor
              num bloco só — limite · delegação · PIN lado a lado (descem quando não
              cabem), o estado da peça numa linha embaixo; as explicações no "i". */}
          {(mostraLimite || mostraDelegacao || mostraPin || mostraEstado || mostraCor) && (
            <div className="flex flex-col gap-3 border-t border-borda px-3 py-3 sm:px-4">
              {(mostraLimite || mostraDelegacao || mostraPin) && (
                <div className="relative flex flex-wrap items-start gap-x-8 gap-y-3">
                  {/* D-48 (SESSAO-22): o limite é configuração do setor que o LÍDER
                      também ajusta (a RPC valida no banco); a delegação segue do admin. */}
                  {mostraLimite && (
                    <LimiteExecucoes setor={setor} aoErro={props.aoErro} aoMudar={props.aoMudar} />
                  )}
                  {mostraDelegacao && (
                    <ModoDelegacao setor={setor} aoErro={props.aoErro} aoMudar={props.aoMudar} />
                  )}
                  {/* SESSAO-36 (D-146): o PIN de entrada do tablet do setor — só admin. */}
                  {mostraPin && <PinDoSetor setor={setor} aoErro={props.aoErro} />}
                </div>
              )}
              {/* SESSAO-31 (D-126): o estado da peça é chave do setor — só admin. */}
              {mostraEstado && (
                <EstadoDaPeca setor={setor} aoErro={props.aoErro} aoMudar={props.aoMudar} />
              )}
              {mostraCor && (
                <CorDeReferencia
                  setor={setor}
                  setores={props.setores}
                  aoErro={props.aoErro}
                  aoMudar={props.aoMudar}
                />
              )}
            </div>
          )}
          <ListaEtapas
            setor={setor}
            setores={props.setores}
            podeGerir={podeGerirEtapas}
            aoErro={props.aoErro}
            aoMudar={props.aoMudar}
          />
        </>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------

/**
 * SESSAO-100 (frente 1 — pedido do dono, 23/12): cada setor tem uma "cor de
 * referência" — a bolinha dos cards de entrega. As 12 cores com o nome; a que
 * já é de outro setor mostra de quem é, e escolhê-la pergunta "Esta cor é do X.
 * Trocar as duas?" e troca no mesmo gesto. O banco confere a permissão e
 * registra na Auditoria (de que cor, para que cor).
 */
function CorDeReferencia(props: {
  setor: Setor
  setores: Setor[]
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor } = props
  const notificar = useNotificacao()
  const [confirmar, setConfirmar] = useState<{ cor: string; dono: Setor } | null>(null)
  const donoDa = (cor: string) => props.setores.find((s) => s.id !== setor.id && s.cor === cor) ?? null
  const salvar = useMutation({
    mutationFn: (cor: string) => definirCorDoSetor({ setorId: setor.id, cor }),
    onSuccess: async (_, cor) => {
      const dono = donoDa(cor)
      notificar({
        titulo: `${setor.nome}: cor ${ehCorDoSetor(cor) ? NOME_DA_COR[cor] : cor}`,
        descricao: dono ? `O ${dono.nome} ficou com a cor de antes.` : undefined,
        tom: 'perfeito',
      })
      setConfirmar(null)
      await props.aoMudar()
    },
    onError: props.aoErro,
  })
  function escolher(cor: string) {
    if (cor === setor.cor || salvar.isPending) return
    const dono = donoDa(cor)
    if (dono) setConfirmar({ cor, dono })
    else salvar.mutate(cor)
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-texto">Cor de referência</legend>
      <p className="text-xs text-texto-suave">
        A bolinha do setor nos cards de entrega (Programação e Entregas).
      </p>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
        {CORES_DO_SETOR.map((cor) => {
          const dono = donoDa(cor)
          const minha = setor.cor === cor
          return (
            <button
              key={cor}
              type="button"
              aria-pressed={minha}
              onClick={() => escolher(cor)}
              className={cn(
                'flex min-h-toque-md items-center gap-2 rounded-dm border px-2.5 py-1.5 text-left text-sm transition-colors',
                minha
                  ? 'border-acao-ativa bg-acao/15 font-medium text-texto'
                  : 'border-borda bg-superficie text-texto hover:bg-superficie-sutil',
              )}
            >
              <BolinhaDoSetor cor={cor} tamanho={16} />
              <span className="flex min-w-0 flex-col leading-tight">
                <span>{NOME_DA_COR[cor]}</span>
                {dono && <span className="truncate text-xs text-texto-suave">do {dono.nome}</span>}
              </span>
            </button>
          )
        })}
      </div>
      <Modal
        aberto={confirmar !== null}
        aoFechar={(v) => !v && setConfirmar(null)}
        titulo="Trocar as cores?"
        descricao={
          confirmar
            ? `Esta cor é do ${confirmar.dono.nome}. Trocar as duas? O ${setor.nome} fica com ${NOME_DA_COR[confirmar.cor as keyof typeof NOME_DA_COR] ?? confirmar.cor} e o ${confirmar.dono.nome} fica com ${ehCorDoSetor(setor.cor) ? NOME_DA_COR[setor.cor] : 'nenhuma cor'}.`
            : undefined
        }
      >
        <div className="flex flex-wrap gap-2">
          <Botao carregando={salvar.isPending} onClick={() => confirmar && salvar.mutate(confirmar.cor)}>
            Trocar as duas
          </Botao>
          <Botao variante="secundaria" onClick={() => setConfirmar(null)}>
            Cancelar
          </Botao>
        </div>
      </Modal>
    </fieldset>
  )
}

// ---------------------------------------------------------------------------

/**
 * ↩️ Ajuste do dono (06/11 — tela enxuta): o rótulo visível curto e o "i" com a
 * explicação ao lado. O controle leva o nome inteiro para o leitor de tela (o
 * rótulo dele fica `sr-only`); a LINHA em volta é `relative` — o balão do "i"
 * ancora nela e abre largo (no bloco, ficava estreito como o campo).
 */
function RotuloComDica({ texto, dica }: { texto: string; dica: ReactNode }) {
  return (
    <span className="flex items-center gap-0.5">
      <span aria-hidden className="text-sm font-medium text-texto">
        {texto}
      </span>
      <Dica rotulo={`Sobre: ${texto}`} compacta>
        {dica}
      </Dica>
    </span>
  )
}

/**
 * SESSAO-36 (D-146 resposta 1): o PIN de entrada do tablet do setor — exatamente
 * 2 dígitos (SESSAO-37), cadastrado/trocado pelo admin. O valor nunca volta do servidor
 * (só hash no banco) e a troca fica na trilha. Quem digita esse PIN na tela de
 * login abre o tablet DESTE setor.
 */
function PinDoSetor(props: { setor: Setor; aoErro: (excecao: unknown) => void }) {
  const notificar = useNotificacao()
  const [pin, setPin] = useState('')
  const gravar = useMutation({
    mutationFn: () => setorPinDefinir(props.setor.id, pin),
    onSuccess: () => {
      setPin('')
      notificar({
        titulo: `PIN do setor ${props.setor.nome} gravado`,
        descricao: 'A tela de login (Modo tablet) já aceita o PIN novo.',
        tom: 'perfeito',
      })
    },
    onError: props.aoErro,
  })

  return (
    <form
      className="flex min-w-0 flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (/^[0-9]{2}$/.test(pin)) gravar.mutate()
      }}
    >
      <RotuloComDica
        texto="PIN do tablet"
        dica="É com este PIN de 2 dígitos que o tablet entra neste setor pela tela de login. Ele não pode repetir o PIN de nenhuma pessoa nem de outro setor; o valor não aparece depois — para trocar, grave um novo."
      />
      <div className="flex items-center gap-2">
        <div className="w-28">
          <Campo
            rotulo="PIN de entrada do tablet"
            rotuloOculto
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="2 dígitos"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 2))}
          />
        </div>
        <Botao
          type="submit"
          tamanho="sm"
          variante="secundaria"
          icone={<Save />}
          aria-label="Gravar o PIN do tablet"
          carregando={gravar.isPending}
          disabled={!/^[0-9]{2}$/.test(pin)}
        >
          Gravar
        </Botao>
      </div>
    </form>
  )
}

const TIPOS_QUALIDADE: { valor: TipoQualidade; rotulo: string }[] = [
  { valor: 'peca_pedido', rotulo: 'Peça de pedido' },
  { valor: 'peca_estoque', rotulo: 'Reposição' },
  { valor: 'avulso', rotulo: 'Card avulso' },
]

/**
 * SESSAO-31 (D-126 — pedido do dono): "deve ter a opção de confirmar situação
 * no envio e no recebimento … bem personalizado". Duas chaves independentes,
 * cada uma com os tipos de card em que vale. Tudo nasce desligado: sem chave,
 * mover e concluir não perguntam nada. Só admin (o banco confere e guarda o
 * antes → depois na trilha).
 */
function EstadoDaPeca(props: {
  setor: Setor
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor } = props
  const notificar = useNotificacao()
  const [envio, setEnvio] = useState<TipoQualidade[]>(setor.qualidade_envio_tipos ?? [])
  const [recebimento, setRecebimento] = useState<TipoQualidade[]>(
    setor.qualidade_recebimento_tipos ?? [],
  )
  const mudou =
    [...envio].sort().join() !== [...(setor.qualidade_envio_tipos ?? [])].sort().join() ||
    [...recebimento].sort().join() !== [...(setor.qualidade_recebimento_tipos ?? [])].sort().join()

  const salvarMutacao = useMutation({
    mutationFn: () => definirQualidadeSetor({ setorId: setor.id, envio, recebimento }),
    onSuccess: async () => {
      notificar({
        titulo: `${setor.nome}: estado da peça salvo`,
        descricao:
          envio.length === 0 && recebimento.length === 0
            ? 'Desligado — mover e concluir não perguntam o estado.'
            : undefined,
        tom: 'perfeito',
      })
      await props.aoMudar()
    },
    onError: props.aoErro,
  })

  function grupo(
    titulo: string,
    nomeInteiro: string,
    ajuda: string,
    valores: TipoQualidade[],
    aoMudar: (v: TipoQualidade[]) => void,
  ) {
    return (
      <fieldset className="flex min-w-0 flex-col gap-1">
        <legend className="sr-only">{nomeInteiro}</legend>
        <RotuloComDica texto={titulo} dica={ajuda} />
        <div className="flex flex-wrap gap-1.5">
          {TIPOS_QUALIDADE.map((tipo) => {
            const ligado = valores.includes(tipo.valor)
            return (
              <label
                key={tipo.valor}
                className={cn(
                  'toque-seguro flex min-h-toque-md cursor-pointer items-center gap-1.5 rounded-dm border px-2.5 text-[0.8125rem] [@media(pointer:fine)]:min-h-8',
                  ligado
                    ? 'border-acao-ativa bg-superficie-sutil text-texto'
                    : 'border-borda text-texto-suave',
                )}
              >
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--dm-acao)]"
                  checked={ligado}
                  onChange={() =>
                    aoMudar(
                      ligado ? valores.filter((v) => v !== tipo.valor) : [...valores, tipo.valor],
                    )
                  }
                />
                {tipo.rotulo}
              </label>
            )
          })}
        </div>
      </fieldset>
    )
  }

  return (
    // ↩️ 06/11: uma linha — "ao enviar" | "ao receber" | Salvar; as explicações no "i".
    <div className="relative flex flex-wrap items-end gap-x-6 gap-y-3">
      {grupo(
        'Pedir o estado ao enviar',
        'Pedir o estado da peça (perfeito · atenção · danificado) ao enviar',
        'Quem tira a peça deste setor marca o estado em que ela saiu — perfeito, atenção ou danificado. Vale só para os tipos de card marcados; nada marcado = não pergunta.',
        envio,
        setEnvio,
      )}
      {grupo(
        'Pedir o estado ao receber',
        'Pedir o estado da peça (perfeito · atenção · danificado) ao receber',
        'Este setor confirma o estado em que a peça chegou, antes de começar. Vale só para os tipos de card marcados; nada marcado = não pergunta.',
        recebimento,
        setRecebimento,
      )}
      <Botao
        variante="secundaria"
        tamanho="sm"
        aria-label="Salvar o estado da peça"
        disabled={!mudou}
        carregando={salvarMutacao.isPending}
        onClick={() => salvarMutacao.mutate()}
      >
        Salvar
      </Botao>
    </div>
  )
}

// ---------------------------------------------------------------------------

/**
 * D-34: como o card que chega neste setor ganha dono. O sorteio só considera
 * quem está com a plataforma aberta agora, balanceando por carga.
 */
function ModoDelegacao(props: {
  setor: Setor
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor } = props
  const notificar = useNotificacao()

  const salvarMutacao = useMutation({
    mutationFn: (modo: Setor['modo_delegacao']) =>
      atualizarSetor(setor.id, { modo_delegacao: modo }),
    onSuccess: async (_dados, modo) => {
      notificar({
        titulo: `${setor.nome}: delegação ${
          modo === 'aleatoria'
            ? 'por sorteio entre quem está logado'
            : modo === 'direta'
              ? 'direta (líder atribui)'
              : 'desativada — card fica sem dono na fila'
        }`,
        tom: 'perfeito',
      })
      await props.aoMudar()
    },
    onError: props.aoErro,
  })

  return (
    <div className="flex w-[21rem] max-w-full min-w-0 flex-col gap-1">
      <RotuloComDica
        texto="Delegação dos cards que chegam"
        dica="Como o card que chega neste setor ganha dono. No sorteio, só entra quem está com a plataforma aberta, balanceando por carga. Delegar organiza — não trava gesto nenhum."
      />
      <Selecao
        rotulo="Delegação dos cards que chegam"
        classeRotulo="sr-only"
        opcoes={[
          { valor: 'desativada', rotulo: 'Desativada — card sem dono na fila' },
          { valor: 'direta', rotulo: 'Direta — líder/admin atribui' },
          { valor: 'aleatoria', rotulo: 'Aleatória — sorteia entre os logados' },
        ]}
        valor={setor.modo_delegacao}
        aoMudar={(v) => salvarMutacao.mutate(v as Setor['modo_delegacao'])}
      />
    </div>
  )
}

/**
 * D-24/D-48: limite de cards em execução pela MESMA pessoa neste setor, por
 * vez. O padrão da casa é 1 ("uma pessoa, um pedido por vez"); líder do setor
 * e admin ajustam aqui — a RPC valida no banco e registra na trilha. O banco
 * recusa o Iniciar (e o Retomar) de quem estiver no teto, para interface e
 * API igualmente; execução pausada não conta.
 */
function LimiteExecucoes(props: {
  setor: Setor
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor } = props
  const notificar = useNotificacao()
  const [valor, setValor] = useState(
    setor.limite_execucoes_por_pessoa === null ? '' : String(setor.limite_execucoes_por_pessoa),
  )

  const salvarMutacao = useMutation({
    mutationFn: (limite: number | null) => definirLimiteExecucoes(setor.id, limite),
    onSuccess: async (_dados, limite) => {
      notificar({
        titulo:
          limite === null
            ? `${setor.nome} sem limite de execuções`
            : `${setor.nome}: até ${limite} card(s) em execução por pessoa`,
        tom: 'perfeito',
      })
      await props.aoMudar()
    },
    onError: props.aoErro,
  })

  function aoSalvar() {
    const texto = valor.trim()
    // `|| null`: vazio/0 nunca é limite válido — vira "sem limite" (D-24).
    const limite = Number(texto) || null
    if (limite !== null && (!Number.isInteger(limite) || limite < 1)) {
      props.aoErro(
        new Error(
          'O limite precisa ser um número inteiro maior que zero — ou vazio para sem limite.',
        ),
      )
      return
    }
    salvarMutacao.mutate(limite)
  }

  return (
    <div className="flex min-w-0 flex-col gap-1">
      {/* D-24/D-48: limite configurável por setor — código fora da tela (D-27). */}
      <RotuloComDica
        texto="Limite de cards por pessoa"
        dica="Quantos cards a mesma pessoa pode ter em execução ao mesmo tempo neste setor. Padrão da casa: 1 — uma pessoa, um pedido por vez. Vazio = sem limite. Execução pausada não conta."
      />
      <div className="flex items-center gap-2">
        <div className="w-28">
          <Campo
            rotulo="Limite de cards em execução por pessoa"
            rotuloOculto
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="sem limite"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
        <Botao
          variante="secundaria"
          tamanho="sm"
          aria-label="Salvar o limite"
          carregando={salvarMutacao.isPending}
          onClick={aoSalvar}
        >
          Salvar
        </Botao>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

/**
 * SESSAO-48: em quantos dias a peça cancelada some da coluna que cancela (de 1
 * a 90; padrão 7). Salva ao sair do campo ou no Enter — só quando mudou.
 */
function DiasNaColuna({
  etapaNome,
  dias,
  salvando,
  aoSalvar,
}: {
  etapaNome: string
  dias: number
  salvando: boolean
  aoSalvar: (dias: number) => void
}) {
  const [texto, setTexto] = useState(String(dias))
  const [erro, setErro] = useState('')
  const salvar = () => {
    const n = Number(texto)
    if (!Number.isInteger(n) || n < 1 || n > 90) {
      setErro('Use de 1 a 90 dias.')
      return
    }
    setErro('')
    if (n !== dias) aoSalvar(n)
  }
  return (
    <span className="flex flex-col gap-1 @md:col-span-2 @md:row-start-3 @lg:col-span-1 @lg:col-start-2 @lg:row-start-2 @lg:self-end @4xl:col-start-3 @4xl:row-start-1 @4xl:self-center">
      <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto">
        {/* largo, a coluna "Ao parar" fica estreita — o texto encurta */}
        <span className="@4xl:hidden">Some da coluna em</span>
        <span className="hidden @4xl:inline">Some em</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={90}
          value={texto}
          disabled={salvando}
          aria-label={`Em quantos dias a peça cancelada some da coluna ${etapaNome}`}
          aria-invalid={erro ? true : undefined}
          onChange={(ev) => setTexto(ev.target.value)}
          onBlur={salvar}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter') salvar()
          }}
          className="h-11 w-16 rounded-dm border border-borda bg-superficie px-2 text-base text-texto tabular-nums"
        />
        <span>dias</span>
      </label>
      {erro && (
        <span role="alert" className="text-xs text-danificado-forte">
          {erro}
        </span>
      )}
    </span>
  )
}

function ListaEtapas(props: {
  setor: Setor
  setores: Setor[]
  podeGerir: boolean
  aoErro: (excecao: unknown) => void
  aoMudar: () => Promise<void>
}) {
  const { setor, podeGerir } = props
  const notificar = useNotificacao()

  const { data: etapas = [], isPending } = useQuery({
    queryKey: ['etapas', 'gestao', setor.id],
    queryFn: () => buscarEtapasDoSetor(setor.id, true),
  })

  // SESSAO-24: para onde uma etapa pode mandar o card — os OUTROS setores de
  // produção (quem leva ao estoque ou a Pedidos em aguardo é o Concluir).
  const setoresDestino = props.setores.filter(
    (s) => s.ativo && s.papel_no_fluxo === 'producao' && s.id !== setor.id,
  )
  const nomeDoSetor = new Map(props.setores.map((s) => [s.id, s.nome]))
  const SEM_DESTINO = 'nenhum'
  // SESSAO-31 (D-127): a etapa que CONCLUI a produção (a EXPEDIÇÃO da LIMPEZA E
  // EMBALAGEM) — Pedidos em aguardo ou ESTOQUE, o banco decide pela peça.
  const CONCLUI = 'concluir'
  // SESSAO-48: a etapa que CANCELA a fabricação (o CANCELADO e o NÃO ENCONTRADO
  // da LIMPEZA E EMBALAGEM) — soltar a peça ali tira ela da produção na hora.
  const CANCELA = 'cancela'
  const NAO_ENCONTRADA = 'nao_encontrada'
  const producao = setor.papel_no_fluxo === 'producao'
  // No computador, as etapas do setor de produção viram uma grade alinhada
  // (nome · para onde manda · motivo · ações) com cabeçalho; no celular,
  // cada etapa empilha e cada controle diz o que é.
  const comColunas = podeGerir && producao

  const [nomeNova, setNomeNova] = useState('')
  const [novaEhFila, setNovaEhFila] = useState(false)
  const [erroNova, setErroNova] = useState('')
  const [etapaEmEdicao, setEtapaEmEdicao] = useState<Etapa | null>(null)
  const [nomeEditado, setNomeEditado] = useState('')

  // SESSAO-24 (dono: "etapa com nome de setor move o card para o setor"): a
  // etapa nova que tem nome de setor já nasce mandando para ele.
  const destinoPeloNome =
    nomeNova.trim().length >= 2 && !novaEhFila
      ? setoresDestino.find((s) => codigoDeSetor(s.nome) === codigoDeSetor(nomeNova))
      : undefined

  const criarMutacao = useMutation({
    mutationFn: () => criarEtapa(setor.id, nomeNova, novaEhFila, destinoPeloNome?.id ?? null),
    onSuccess: async () => {
      notificar({
        titulo: `Etapa "${nomeNova.trim()}" criada`,
        // D-14: timer é propriedade da etapa — código fora da tela (D-27).
        descricao: 'Ela já nasce contando tempo para todo card que chegar.',
        tom: 'perfeito',
      })
      setNomeNova('')
      setNovaEhFila(false)
      setErroNova('')
      await props.aoMudar()
    },
    onError: (e) => setErroNova(e instanceof Error ? e.message : 'Não deu certo.'),
  })

  const atualizarMutacao = useMutation({
    mutationFn: ({
      id,
      mudancas,
    }: {
      id: number
      mudancas: Parameters<typeof atualizarEtapa>[1]
    }) => atualizarEtapa(id, mudancas),
    onSuccess: props.aoMudar,
    onError: props.aoErro,
  })

  function trocarOrdem(indice: number, direcao: -1 | 1) {
    const a = etapas[indice]
    const b = etapas[indice + direcao]
    if (!a || !b) return
    const ordemA = a.ordem === b.ordem ? indice + direcao + 1 : b.ordem
    const ordemB = a.ordem === b.ordem ? indice + 1 : a.ordem
    atualizarMutacao.mutate({ id: a.id, mudancas: { ordem: ordemA } })
    atualizarMutacao.mutate({ id: b.id, mudancas: { ordem: ordemB } })
  }

  return (
    <div className="@container border-t border-borda px-3 py-3 sm:px-4">
      {isPending && <p className="text-sm text-texto-fraco">Carregando etapas…</p>}
      {!isPending && etapas.length === 0 && (
        <p className="text-sm text-texto-suave">
          Nenhuma etapa cadastrada — os cards ficam na Chegada do setor.
        </p>
      )}

      <div
        className={cn(
          comColunas && '@4xl:grid @4xl:grid-cols-[minmax(0,1fr)_16rem_13rem_auto] @4xl:gap-x-3',
        )}
      >
        {comColunas && etapas.length > 0 && (
          <div
            aria-hidden
            className="hidden pb-1 text-xs font-medium text-texto-suave @4xl:col-span-full @4xl:grid @4xl:grid-cols-subgrid"
          >
            <span>Etapa</span>
            <span>Manda para</span>
            <span>Ao parar</span>
            <span />
          </div>
        )}
        <ul
          className={cn(
            'flex flex-col divide-y divide-borda',
            comColunas && '@4xl:col-span-full @4xl:grid @4xl:grid-cols-subgrid',
          )}
        >
          {etapas.map((etapa, indice) => {
            const mandaPara = podeGerir && producao && !etapa.eh_fila && !etapa.eh_danificado
            // SESSAO-48: a coluna que cancela não pede motivo de parada (o motivo é o
            // dela) — no lugar da caixinha vai o prazo em dias.
            const cancela = Boolean(etapa.cancela_fabricacao)
            const pedeMotivo =
              mandaPara && etapa.setor_destino_id === null && !etapa.conclui_producao && !cancela
            return (
              <li
                key={etapa.id}
                // Estreito (celular): empilhado — nome, a seleção, a caixinha e as
                // ações por último, à direita. Médio: nome e ações em cima, a
                // seleção e a caixinha embaixo (lado a lado a partir de @lg).
                // Largo (bloco ≥ 56rem): uma linha da grade alinhada, com o
                // cabeçalho de colunas.
                className={cn(
                  'flex flex-col gap-2 py-2 @md:grid @md:grid-cols-[minmax(0,1fr)_auto] @md:items-center @md:gap-x-3',
                  comColunas && '@4xl:col-span-full @4xl:grid-cols-subgrid',
                )}
              >
                {/* O nome e as pílulas: cada pílula desce inteira para a linha de
                    baixo e, se não couber na coluna, termina em "…". */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm @md:col-start-1 @md:row-start-1">
                  <span
                    className={cn(
                      'min-w-0 break-words',
                      etapa.ativa ? 'text-texto' : 'text-texto-fraco line-through',
                    )}
                  >
                    {etapa.nome}
                  </span>
                  {etapa.eh_fila && (
                    <span className="rounded-full bg-info-fundo px-2 py-0.5 text-xs font-medium text-info-texto">
                      fila
                    </span>
                  )}
                  {/* SESSAO-24: soltar o card nesta etapa o leva para outro setor.
                      ↩️ 06/11: a pílula só aparece onde não há a seleção ao lado
                      (dizia o mesmo que ela — texto repetido). */}
                  {etapa.setor_destino_id !== null && !mandaPara && (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-superficie-sutil px-2 py-0.5 text-xs font-medium text-texto">
                      <ArrowRight aria-hidden className="size-3 shrink-0" />
                      <span className="truncate">
                        manda para {nomeDoSetor.get(etapa.setor_destino_id) ?? 'outro setor'}
                      </span>
                    </span>
                  )}
                  {etapa.conclui_producao && !mandaPara && (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-perfeito-fundo px-2 py-0.5 text-xs font-medium text-perfeito-texto">
                      <CircleCheckBig aria-hidden className="size-3 shrink-0" />
                      <span className="truncate">conclui a produção</span>
                    </span>
                  )}
                  {/* SESSAO-48: soltar a peça aqui tira ela da produção (a pílula só
                      onde não há a seleção ao lado). */}
                  {cancela && !mandaPara && (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-medium text-danificado-texto">
                      <Ban aria-hidden className="size-3 shrink-0" />
                      <span className="truncate">
                        {etapa.cancela_motivo === 'nao_encontrada'
                          ? 'peça não encontrada · tira da produção'
                          : 'cancela a fabricação'}
                      </span>
                    </span>
                  )}
                  {/* SESSAO-31 (§4): parar aqui um card em execução pede o motivo
                      (a pílula só onde não há a caixinha ao lado — 06/11). */}
                  {/* SESSAO-79 (provisória): a etapa de nome de fim de linha que não conclui */}
                  {etapa.ativa &&
                    avisarFimDeLinha({
                      nome: etapa.nome,
                      papelDoSetor: setor.papel_no_fluxo,
                      concluiProducao: etapa.conclui_producao,
                    }) && (
            <p role="status" className="flex basis-full items-start gap-1.5 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto">
              <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
              {AVISO_FIM_DE_LINHA}
            </p>
          )}
                  {etapa.pede_motivo && !pedeMotivo && (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
                      <Pause aria-hidden className="size-3 shrink-0" />
                      <span className="truncate">pede o motivo</span>
                    </span>
                  )}
                </span>
                {mandaPara ? (
                  <Selecao
                    rotulo={`Soltar o card em ${etapa.nome} manda para`}
                    classeRotulo="@4xl:sr-only"
                    className="@md:col-span-2 @md:row-start-2 @lg:col-span-1 @lg:col-start-1 @4xl:col-start-2 @4xl:row-start-1"
                    opcoes={[
                      { valor: SEM_DESTINO, rotulo: 'Fica no setor (não manda)' },
                      {
                        valor: CONCLUI,
                        rotulo: 'Conclui a produção (Expedição ou ESTOQUE)',
                      },
                      // SESSAO-48: a peça solta aqui sai da produção (o motivo fica gravado)
                      { valor: CANCELA, rotulo: 'Cancela a fabricação' },
                      {
                        valor: NAO_ENCONTRADA,
                        rotulo: 'Peça não encontrada',
                      },
                      ...setoresDestino.map((s) => ({ valor: String(s.id), rotulo: s.nome })),
                    ]}
                    valor={
                      cancela
                        ? etapa.cancela_motivo === 'nao_encontrada'
                          ? NAO_ENCONTRADA
                          : CANCELA
                        : etapa.conclui_producao
                          ? CONCLUI
                          : etapa.setor_destino_id === null
                            ? SEM_DESTINO
                            : String(etapa.setor_destino_id)
                    }
                    aoMudar={(v) =>
                      atualizarMutacao.mutate({
                        id: etapa.id,
                        mudancas:
                          v === CANCELA || v === NAO_ENCONTRADA
                            ? {
                                setor_destino_id: null,
                                conclui_producao: false,
                                cancela_fabricacao: true,
                                cancela_motivo: v === CANCELA ? 'cancelada' : 'nao_encontrada',
                              }
                            : v === CONCLUI
                              ? {
                                  setor_destino_id: null,
                                  conclui_producao: true,
                                  cancela_fabricacao: false,
                                  cancela_motivo: null,
                                }
                              : {
                                  setor_destino_id: v === SEM_DESTINO ? null : Number(v),
                                  conclui_producao: false,
                                  cancela_fabricacao: false,
                                  cancela_motivo: null,
                                },
                      })
                    }
                  />
                ) : null}
                {/* SESSAO-48: na coluna que cancela, em quantos dias a peça some dela
                    (depois, a rotina da madrugada a arquiva — o admin recupera). */}
                {mandaPara && cancela ? (
                  <DiasNaColuna
                    // o valor do servidor mudou → o campo recomeça dele
                    key={`${etapa.id}-${etapa.cancela_dias ?? 7}`}
                    etapaNome={etapa.nome}
                    dias={etapa.cancela_dias ?? 7}
                    salvando={atualizarMutacao.isPending}
                    aoSalvar={(dias) =>
                      atualizarMutacao.mutate({ id: etapa.id, mudancas: { cancela_dias: dias } })
                    }
                  />
                ) : null}
                {pedeMotivo ? (
                  <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto @md:col-span-2 @md:row-start-3 @lg:col-span-1 @lg:col-start-2 @lg:row-start-2 @lg:self-end @4xl:col-start-3 @4xl:row-start-1 @4xl:self-center">
                    <input
                      type="checkbox"
                      className="size-5 accent-marca-500"
                      aria-label={`Parar em ${etapa.nome} pede o motivo`}
                      checked={etapa.pede_motivo}
                      onChange={(ev) =>
                        atualizarMutacao.mutate({
                          id: etapa.id,
                          mudancas: { pede_motivo: ev.target.checked },
                        })
                      }
                    />
                    {/* largo, o cabeçalho "Ao parar" já diz o resto */}
                    <span className="@4xl:hidden">Parar aqui pede o motivo</span>
                    <span className="hidden @4xl:inline">Pede o motivo</span>
                  </label>
                ) : null}
                {podeGerir && (
                  <span className="flex items-center justify-end gap-1 self-end @md:col-start-2 @md:row-start-1 @md:self-center @4xl:col-start-4">
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      icone={<ArrowUp />}
                      aria-label={`Subir ${etapa.nome}`}
                      disabled={indice === 0}
                      onClick={() => trocarOrdem(indice, -1)}
                    />
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      icone={<ArrowDown />}
                      aria-label={`Descer ${etapa.nome}`}
                      disabled={indice === etapas.length - 1}
                      onClick={() => trocarOrdem(indice, 1)}
                    />
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      icone={<Pencil />}
                      aria-label={`Renomear ${etapa.nome}`}
                      onClick={() => {
                        setEtapaEmEdicao(etapa)
                        setNomeEditado(etapa.nome)
                      }}
                    />
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() =>
                        atualizarMutacao.mutate({ id: etapa.id, mudancas: { ativa: !etapa.ativa } })
                      }
                    >
                      {etapa.ativa ? 'Desativar' : 'Reativar'}
                    </Botao>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {podeGerir && (
        <form
          // ↩️ 06/11: uma linha — o nome, "é a fila" (a explicação no "i") e Criar.
          className="relative mt-3 flex flex-wrap items-center gap-2 rounded-dm border border-borda bg-superficie-sutil p-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (nomeNova.trim().length < 2) {
              setErroNova('Informe o nome da etapa.')
              return
            }
            criarMutacao.mutate()
          }}
        >
          <div className="min-w-48 flex-1 sm:max-w-sm">
            <Campo
              rotulo="Nova etapa"
              rotuloOculto
              placeholder="Nova etapa — ex.: EM CORTE, EMBALANDO…"
              value={nomeNova}
              onChange={(e) => setNomeNova(e.target.value)}
              erro={erroNova || undefined}
            />
          </div>
          <span className="flex items-center">
            <label className="flex min-h-toque-md cursor-pointer items-center gap-2 text-sm text-texto-suave">
              <input
                type="checkbox"
                className="size-5 accent-[var(--dm-acao)]"
                checked={novaEhFila}
                onChange={() => setNovaEhFila(!novaEhFila)}
              />
              É a fila do setor
            </label>
            <Dica rotulo="Sobre a fila do setor" compacta>
              Na fila o card espera sem dono até alguém começar. Só uma por setor.
            </Dica>
          </span>
          {destinoPeloNome && (
            <p className="flex items-center gap-1 text-xs text-texto-suave sm:self-center">
              <ArrowRight aria-hidden className="size-3.5" />
              Tem nome de setor: soltar o card nela manda para {destinoPeloNome.nome}.
            </p>
          )}
          {/* SESSAO-79 (provisória): nome de fim de linha sem concluir a produção — só avisa */}
          {avisarFimDeLinha({ nome: nomeNova, papelDoSetor: setor.papel_no_fluxo, concluiProducao: false }) && (
            <p role="status" className="flex basis-full items-start gap-1.5 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto">
              <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
              {AVISO_FIM_DE_LINHA}
            </p>
          )}
          <Botao
            type="submit"
            variante="secundaria"
            tamanho="sm"
            carregando={criarMutacao.isPending}
            icone={<Plus />}
          >
            Criar etapa
          </Botao>
        </form>
      )}

      {/* ---------- Renomear etapa ---------- */}
      <Modal
        aberto={etapaEmEdicao !== null}
        aoFechar={(aberto) => {
          if (!aberto) setEtapaEmEdicao(null)
        }}
        titulo={etapaEmEdicao ? `Renomear ${etapaEmEdicao.nome}` : 'Renomear'}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setEtapaEmEdicao(null)}>
              Cancelar
            </Botao>
            <Botao
              carregando={atualizarMutacao.isPending}
              onClick={() => {
                if (!etapaEmEdicao || nomeEditado.trim().length < 2) return
                atualizarMutacao.mutate(
                  { id: etapaEmEdicao.id, mudancas: { nome: nomeEditado } },
                  { onSuccess: () => setEtapaEmEdicao(null) },
                )
              }}
            >
              Salvar
            </Botao>
          </>
        }
      >
        <Campo
          rotulo="Nome da etapa"
          value={nomeEditado}
          onChange={(e) => setNomeEditado(e.target.value)}
        />
        {/* SESSAO-79 (provisória): renomear para nome de fim de linha sem concluir — só avisa */}
        {etapaEmEdicao !== null &&
          avisarFimDeLinha({
            nome: nomeEditado,
            papelDoSetor: setor.papel_no_fluxo,
            concluiProducao: etapaEmEdicao.conclui_producao,
          }) && (
            <p role="status" className="flex basis-full items-start gap-1.5 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto mt-2">
              <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
              {AVISO_FIM_DE_LINHA}
            </p>
          )}
      </Modal>
    </div>
  )
}
