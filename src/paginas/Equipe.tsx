import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  Check,
  Copy,
  Crown,
  Eye,
  MessageCircle,
  Pencil,
  SlidersHorizontal,
  Trash2,
  UserRoundPlus,
} from 'lucide-react'
import { nomeNoMenu } from '@/navegacao/rotas'
import {
  AvatarPessoa,
  Botao,
  Campo,
  Modal,
  Selecao,
  Tabela,
  useNotificacao,
} from '@/componentes/ui'
import type { ColunaTabela } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useSessao } from '@/autenticacao/sessao-contexto'
import {
  arquivarUsuario,
  criarUsuario,
  desarquivarUsuario,
  excluirUsuario,
} from '@/autenticacao/api'
import type { UsuarioCriado } from '@/autenticacao/api'
import { buscarEquipe } from '@/permissoes/api'
import type { PessoaDaEquipe } from '@/permissoes/api'
import { ROTULO_NIVEL } from '@/permissoes/catalogo'
import { usePermissao } from '@/permissoes/usePermissao'
import { buscarSetores } from '@/kanban/api'
import { EditarUsuario } from './equipe/EditarUsuario'
import { CamposDeAcesso } from './equipe/CamposDeAcesso'


const FORMULARIO_VAZIO = {
  nome: '',
  email: '',
  usuario: '',
  cpf: '',
  telefone: '',
  pin: '',
  cargoId: null as number | null,
  areas: [] as string[],
}

/**
 * Configurações › Gestão da equipe. ↩️ SESSAO-74: cada pessoa com o nível, a área,
 * o cargo, os setores, o selo "personalizado" e a última atividade. O admin vê todo
 * mundo e mexe em quem está abaixo; o gestor vê e mexe só no time dele.
 */
export function Equipe() {
  const { perfil } = useSessao()
  const { pode } = usePermissao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()


  const {
    data: tela,
    isPending: carregandoEquipe,
    error: erroEquipe,
  } = useQuery({ queryKey: ['equipe'], queryFn: buscarEquipe })
  const [filtroNivel, setFiltroNivel] = useState('todos')
  const [filtroArea, setFiltroArea] = useState('todas')
  const equipe = useMemo(
    () =>
      (tela?.pessoas ?? []).filter(
        (p) => (filtroNivel === 'todos' || p.nivel === filtroNivel) && (filtroArea === 'todas' || p.areas.includes(filtroArea)),
      ),
    [tela, filtroNivel, filtroArea],
  )
  const niveisNaLista = [...new Set((tela?.pessoas ?? []).map((p) => p.nivel))]
  const nomesDasAreas = (codigos: string[]) =>
    codigos.map((c) => tela?.areas.find((a) => a.codigo === c)?.nome ?? c).join(', ') || '—'
  // D-49: arquivado sai da lista do dia a dia — vive atrás do botão "Arquivados".
  const [verArquivados, setVerArquivados] = useState(false)
  const ativos = useMemo(() => equipe.filter((p) => !p.arquivado_em), [equipe])
  const arquivados = useMemo(() => equipe.filter((p) => p.arquivado_em), [equipe])
  const { data: setores = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })

  // O gestor só cadastra e vincula nos setores que gere (o servidor confere de novo).
  const setoresDisponiveis = setores.filter((s) => tela?.setores_que_giro.includes(s.id))

  const [modalNovo, setModalNovo] = useState(false)
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO)
  const [setoresEscolhidos, setSetoresEscolhidos] = useState<Map<number, boolean>>(new Map())
  const [erroFormulario, setErroFormulario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [criado, setCriado] = useState<(UsuarioCriado & { nome: string }) | null>(null)
  const [linkCopiado, setLinkCopiado] = useState(false)

  // Pedido do dono (19/10): UMA caneta por pessoa — edita tudo num lugar só.
  const [alvoEdicao, setAlvoEdicao] = useState<PessoaDaEquipe | null>(null)

  // Arquivar / excluir (SESSAO-22 / D-49) — modais da casa, nada do navegador.
  const [alvoArquivar, setAlvoArquivar] = useState<PessoaDaEquipe | null>(null)
  const [alvoExcluir, setAlvoExcluir] = useState<PessoaDaEquipe | null>(null)
  const [erroDestino, setErroDestino] = useState('')
  const [processando, setProcessando] = useState(false)

  async function aoArquivar() {
    if (!alvoArquivar) return
    setProcessando(true)
    setErroDestino('')
    try {
      const resumo = await arquivarUsuario(alvoArquivar.id)
      notificar({
        titulo: `${alvoArquivar.nome} arquivado(a)`,
        descricao:
          `Tudo segue registrado no nome dele(a). Realocado ao gestor: ` +
          `${resumo.cards_realocados} card(s) delegado(s) e ${resumo.tarefas_realocadas} tarefa(s)` +
          (resumo.execucoes_encerradas > 0
            ? `; ${resumo.execucoes_encerradas} execução(ões) encerrada(s) no ato.`
            : '.'),
        tom: 'perfeito',
      })
      setAlvoArquivar(null)
      await clienteQuery.invalidateQueries({ queryKey: ['equipe'] })
    } catch (excecao) {
      setErroDestino(excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.')
    } finally {
      setProcessando(false)
    }
  }

  async function aoReativar(pessoa: PessoaDaEquipe) {
    try {
      await desarquivarUsuario(pessoa.id)
      notificar({
        titulo: `${pessoa.nome} reativado(a)`,
        descricao:
          'As pendências realocadas no arquivamento não voltam — realoque à mão se precisar.',
        tom: 'perfeito',
      })
      await clienteQuery.invalidateQueries({ queryKey: ['equipe'] })
    } catch (excecao) {
      notificar({
        titulo: 'Não deu para reativar',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    }
  }

  async function aoExcluir() {
    if (!alvoExcluir) return
    setProcessando(true)
    setErroDestino('')
    try {
      await excluirUsuario(alvoExcluir.id)
      notificar({
        titulo: `${alvoExcluir.nome} excluído(a)`,
        descricao: 'Cadastro, vínculos, tarefas e a conta de acesso foram apagados de verdade.',
        tom: 'perfeito',
      })
      setAlvoExcluir(null)
      await clienteQuery.invalidateQueries({ queryKey: ['equipe'] })
    } catch (excecao) {
      setErroDestino(excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.')
    } finally {
      setProcessando(false)
    }
  }

  async function aoCriar() {
    const dados = formulario
    if (!dados.nome.trim()) return setErroFormulario('Informe o nome.')
    if (!dados.email.includes('@')) return setErroFormulario('Informe um e-mail válido.')
    if (!/^[a-z0-9._-]{3,32}$/.test(dados.usuario.trim().toLowerCase()))
      return setErroFormulario(
        'Nome de usuário: 3 a 32 caracteres, só letras, números, ponto, hífen ou underline.',
      )
    if (dados.cpf.replace(/\D/g, '').length !== 11)
      return setErroFormulario('Informe o CPF completo — a matrícula é gerada a partir dele.')
    if (dados.cargoId === null) return setErroFormulario('Escolha o cargo da pessoa.')
    if (dados.pin && !/^[0-9]{2,4}$/.test(dados.pin))
      return setErroFormulario('PIN: 2 a 4 dígitos, só números.')

    setErroFormulario('')
    setEnviando(true)
    try {
      const resultado = await criarUsuario({
        nome: dados.nome.trim(),
        email: dados.email.trim(),
        usuario: dados.usuario.trim().toLowerCase(),
        cpf: dados.cpf.replace(/\D/g, ''),
        telefone: dados.telefone.trim() || undefined,
        cargo_id: dados.cargoId,
        areas: dados.areas.length > 0 ? dados.areas : undefined,
        setores: [...setoresEscolhidos.entries()].map(([setor_id, gestor]) => ({ setor_id, gestor })),
        pin: dados.pin || undefined,
      })
      setCriado({ ...resultado, nome: dados.nome.trim() })
      setModalNovo(false)
      setFormulario(FORMULARIO_VAZIO)
      setSetoresEscolhidos(new Map())
      setLinkCopiado(false)
      await clienteQuery.invalidateQueries({ queryKey: ['equipe'] })
    } catch (excecao) {
      setErroFormulario(
        excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.',
      )
    } finally {
      setEnviando(false)
    }
  }

  const linkConvite = criado ? `${window.location.origin}/convite/${criado.convite_token}` : ''
  const mensagemWhats = criado
    ? `Olá, ${criado.nome}! Seu acesso à Plataforma Domoby está pronto. Abra este link para o primeiro acesso: ${linkConvite}`
    : ''

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(linkConvite)
      setLinkCopiado(true)
      notificar({ titulo: 'Link copiado', tom: 'perfeito' })
    } catch {
      notificar({
        titulo: 'Não consegui copiar',
        descricao: 'Selecione o link e copie à mão.',
        tom: 'atencao',
      })
    }
  }

  const colunas: ColunaTabela<PessoaDaEquipe>[] = [
    {
      chave: 'matricula',
      cabecalho: 'Matrícula',
      // ↩️ 06/11 (pedido do dono): a matrícula numa linha só — quebrava em três.
      celula: (p) => <span className="text-sm whitespace-nowrap tabular-nums">{p.matricula}</span>,
    },
    {
      chave: 'nome',
      cabecalho: 'Nome',
      // SESSAO-36 (D-146): a foto do cadastro em todo ícone de pessoa.
      celula: (p) => (
        <span className="flex items-center gap-2">
          <AvatarPessoa nome={p.nome} foto={p.foto_caminho} tamanho="sm" />
          {/* ↩️ 06/11: o nome quebra em duas linhas quando falta espaço (cortado com
              "…" ele empurrava a tabela para fora da tela). */}
          <span className="min-w-36">{p.nome}</span>
        </span>
      ),
      ocultarNoCelular: true,
    },
    { chave: 'usuario', cabecalho: 'Usuário', celula: (p) => p.usuario },
    {
      chave: 'cargo',
      cabecalho: 'Cargo',
      celula: (p) => (
        <span className="flex flex-col items-start gap-0.5">
          <span>{p.cargo ?? '—'}</span>
          <span className="text-xs text-texto-suave">
            {ROTULO_NIVEL[p.nivel]} · {nomesDasAreas(p.areas)}
          </span>
          {p.personalizado && (
            <span className="inline-flex items-center gap-1 rounded-full border border-borda-forte px-2 text-xs text-texto-suave">
              <SlidersHorizontal aria-hidden className="size-3" />
              personalizado
            </span>
          )}
          {p.conta_teste && <span className="text-xs text-texto-fraco">conta de teste</span>}
        </span>
      ),
    },
    {
      chave: 'setores',
      cabecalho: 'Setores',
      celula: (p) => <SetoresDaPessoa lista={p.setores} />,
    },
    {
      chave: 'situacao',
      cabecalho: 'Situação',
      celula: (p) =>
        p.arquivado_em ? (
          <span className="inline-flex items-center gap-1 text-texto-fraco">
            <Archive aria-hidden className="size-3.5" />
            arquivado
          </span>
        ) : p.senha_padrao ? (
          <span className="text-atencao-forte">aguardando 1º acesso</span>
        ) : (
          <span className="text-perfeito-forte">ativo</span>
        ),
    },
    {
      chave: 'atividade',
      cabecalho: 'Última atividade',
      celula: (p) => (
        <span className="text-sm whitespace-nowrap tabular-nums">
          {p.ultima_atividade
            ? new Date(p.ultima_atividade).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
            : '—'}
        </span>
      ),
    },
    {
      chave: 'acoes',
      cabecalho: 'Ficha',
      celula: (p) => (
        <Botao
          variante="secundaria"
          tamanho="sm"
          icone={p.pode_mexer ? <Pencil /> : <Eye />}
          aria-label={`${p.pode_mexer ? 'Editar' : 'Ver'} ${p.nome}`}
          className="toque-seguro px-2"
          onClick={() => setAlvoEdicao(p)}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Gestão da equipe"
        rotuloAjuda="Sobre a gestão da equipe"
        ajuda={
          pode('producao.setor.qualquer')
            ? 'Todas as pessoas da plataforma. Você mexe em quem está abaixo do seu nível.'
            : 'O seu time: quem está abaixo de você nos setores que você gere.'
        }
      >
        {/* D-49: os arquivados moram aqui — fora da lista do dia a dia. */}
        <Botao
          variante="secundaria"
          icone={<Archive />}
          aria-pressed={verArquivados}
          className={verArquivados ? 'border-acao-ativa' : undefined}
          onClick={() => setVerArquivados((v) => !v)}
        >
          {verArquivados ? 'Voltar aos ativos' : `Arquivados (${arquivados.length})`}
        </Botao>
        {pode('configuracoes.equipe.cadastrar') && (
          <Botao icone={<UserRoundPlus />} onClick={() => setModalNovo(true)}>
            Novo usuário
          </Botao>
        )}
      </CabecalhoDaTela>

      <div className="grid grid-cols-1 gap-3 sm:max-w-xl sm:grid-cols-2">
        <Selecao
          rotulo="Nível"
          valor={filtroNivel}
          aoMudar={setFiltroNivel}
          opcoes={[{ valor: 'todos', rotulo: 'Todos os níveis' }, ...niveisNaLista.map((n) => ({ valor: n, rotulo: ROTULO_NIVEL[n] }))]}
        />
        <Selecao
          rotulo="Área"
          valor={filtroArea}
          aoMudar={setFiltroArea}
          opcoes={[{ valor: 'todas', rotulo: 'Todas as áreas' }, ...(tela?.areas ?? []).map((a) => ({ valor: a.codigo, rotulo: a.nome }))]}
        />
      </div>

      {erroEquipe && (
        <p className="text-sm text-danificado-forte" role="alert">
          {erroEquipe.message}
        </p>
      )}

      <Tabela
        legenda={verArquivados ? 'Usuários arquivados' : 'Usuários da plataforma'}
        colunas={colunas}
        dados={verArquivados ? arquivados : ativos}
        chaveDe={(p) => p.id}
        tituloCelular={(p) => p.nome}
        vazio={
          carregandoEquipe
            ? 'Carregando…'
            : verArquivados
              ? 'Ninguém arquivado.'
              : 'Ninguém cadastrado ainda.'
        }
      />

      {/* ---------- Novo usuário ---------- */}
      <Modal
        aberto={modalNovo}
        aoFechar={setModalNovo}
        titulo="Novo usuário"
        descricao="A pessoa nasce com a senha padrão e troca no primeiro acesso. A matrícula sai sozinha do CPF."
        tamanho="galpao"
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setModalNovo(false)}>
              Cancelar
            </Botao>
            <Botao carregando={enviando} onClick={() => void aoCriar()}>
              Cadastrar e gerar convite
            </Botao>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Nome completo"
            value={formulario.nome}
            onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })}
          />
          <Campo
            rotulo="CPF"
            inputMode="numeric"
            ajuda="Só os números. A matrícula MDM vem dos 3 primeiros dígitos."
            value={formulario.cpf}
            onChange={(e) => setFormulario({ ...formulario, cpf: e.target.value })}
          />
          <Campo
            rotulo="E-mail"
            type="email"
            value={formulario.email}
            onChange={(e) => setFormulario({ ...formulario, email: e.target.value })}
          />
          <Campo
            rotulo="Nome de usuário"
            autoCapitalize="none"
            ajuda="É com ele que a pessoa entra (ou com o e-mail)."
            value={formulario.usuario}
            onChange={(e) => setFormulario({ ...formulario, usuario: e.target.value })}
          />
          <Campo
            rotulo="Telefone (opcional)"
            inputMode="tel"
            value={formulario.telefone}
            onChange={(e) => setFormulario({ ...formulario, telefone: e.target.value })}
          />
          <Campo
            rotulo="PIN do tablet (opcional)"
            inputMode="numeric"
            ajuda="2 a 4 dígitos. Identifica a pessoa no tablet do setor."
            value={formulario.pin}
            onChange={(e) => setFormulario({ ...formulario, pin: e.target.value })}
          />
        </div>

        {tela && (
          <div className="mt-4 flex flex-col gap-4">
            <CamposDeAcesso
              tela={tela}
              setores={setoresDisponiveis}
              cargoId={formulario.cargoId}
              aoMudarCargo={(id) => {
                const area = tela.cargos.find((c) => c.id === id)?.area
                setFormulario({ ...formulario, cargoId: id, areas: area ? [area] : [] })
              }}
              areas={formulario.areas}
              aoMudarAreas={(areas) => setFormulario({ ...formulario, areas })}
              vinculos={setoresEscolhidos}
              aoMudarVinculos={setSetoresEscolhidos}
            />
          </div>
        )}

        {erroFormulario && (
          <p className="mt-3 text-sm text-danificado-forte" role="alert">
            {erroFormulario}
          </p>
        )}
      </Modal>

      {/* ---------- Convite gerado ---------- */}
      <Modal
        aberto={criado !== null}
        aoFechar={(aberto) => {
          if (!aberto) setCriado(null)
        }}
        titulo="Convite pronto"
        descricao={
          criado
            ? `${criado.nome} foi cadastrado(a) com a matrícula ${criado.matricula}. Mande o link pelo WhatsApp — a senha padrão você fala pessoalmente.`
            : undefined
        }
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setCriado(null)}>
              Fechar
            </Botao>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(mensagemWhats)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Botao icone={<MessageCircle />} className="w-full sm:w-auto">
                Enviar pelo WhatsApp
              </Botao>
            </a>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="rounded-dm border border-borda bg-superficie-sutil p-3 text-sm break-all text-texto">
            {linkConvite}
          </p>
          <Botao
            variante="secundaria"
            icone={linkCopiado ? <Check /> : <Copy />}
            onClick={() => void copiarLink()}
          >
            {linkCopiado ? 'Copiado' : 'Copiar link'}
          </Botao>
        </div>
      </Modal>

      {/* ---------- A caneta: editar tudo da pessoa (pedido do dono, 19/10) ---------- */}
      {alvoEdicao && tela && (
        <EditarUsuario
          key={alvoEdicao.id}
          pessoa={alvoEdicao}
          tela={tela}
          setores={setoresDisponiveis}
          meuId={perfil?.id}
          aoFechar={() => setAlvoEdicao(null)}
          aoArquivar={(p) => {
            setAlvoEdicao(null)
            setErroDestino('')
            setAlvoArquivar(p)
          }}
          aoExcluir={(p) => {
            setAlvoEdicao(null)
            setErroDestino('')
            setAlvoExcluir(p)
          }}
          aoReativar={(p) => {
            setAlvoEdicao(null)
            void aoReativar(p)
          }}
        />
      )}

      {/* ---------- Arquivar usuário (D-49) ---------- */}
      <Modal
        aberto={alvoArquivar !== null}
        aoFechar={(aberto) => {
          if (!aberto) setAlvoArquivar(null)
        }}
        titulo={alvoArquivar ? `Arquivar ${alvoArquivar.nome}` : 'Arquivar'}
        descricao="A pessoa perde o acesso, mas tudo o que ela fez continua registrado no nome dela."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setAlvoArquivar(null)}>
              Cancelar
            </Botao>
            <Botao icone={<Archive />} carregando={processando} onClick={() => void aoArquivar()}>
              Arquivar agora
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-2 text-sm text-texto">
          <p>No ato do arquivamento:</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-texto-suave">
            <li>
              <strong className="text-texto">Execução aberta é encerrada</strong> — o tempo até aqui
              fica no nome dela.
            </li>
            <li>
              <strong className="text-texto">
                Cards delegados e tarefas abertas passam ao gestor
              </strong>{' '}
              do setor de cada um, para realocar (sem gestor, vêm para você).
            </li>
            <li>Dá para reativar depois — as pendências realocadas não voltam.</li>
          </ul>
          {erroDestino && (
            <p className="text-danificado-forte" role="alert">
              {erroDestino}
            </p>
          )}
        </div>
      </Modal>

      {/* ---------- Excluir usuário (D-49) ---------- */}
      <Modal
        aberto={alvoExcluir !== null}
        aoFechar={(aberto) => {
          if (!aberto) setAlvoExcluir(null)
        }}
        titulo={alvoExcluir ? `Excluir ${alvoExcluir.nome}` : 'Excluir'}
        descricao="Excluir apaga de verdade — não tem volta."
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setAlvoExcluir(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              icone={<Trash2 />}
              carregando={processando}
              onClick={() => void aoExcluir()}
            >
              Excluir de vez
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-sm text-texto">
          <p>
            Somem de verdade: o cadastro, os vínculos com setores, as tarefas dela, a foto e a conta
            de acesso. Serve para <strong>cadastro errado ou nunca usado</strong> — quem já tem
            história na plataforma não pode ser excluído (a história não se apaga); para esses, o
            caminho é arquivar.
          </p>
          {erroDestino && (
            <div className="flex flex-col gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-3">
              <p className="text-atencao-texto" role="alert">
                {erroDestino}
              </p>
              {/* O "não" do sistema vem com a saída certa (padrão da casa). */}
              {alvoExcluir && /história/i.test(erroDestino) && (
                <Botao
                  icone={<Archive />}
                  className="self-start"
                  onClick={() => {
                    const pessoa = alvoExcluir
                    setAlvoExcluir(null)
                    setErroDestino('')
                    setAlvoArquivar(pessoa)
                  }}
                >
                  Arquivar em vez disso
                </Botao>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

/** Até quantas pílulas de setor a linha mostra; o resto vira "+N". */
const PILULAS_VISIVEIS = 3

/**
 * Os setores da pessoa na tabela da Equipe — ↩️ ajuste do dono (06/11: "os
 * setores do usuário ficaram ruins"): pílulas compactas no padrão de nome do
 * menu, até três e um "+N" (a lista inteira no `title` e para o leitor de
 * tela), para a linha da tabela ficar baixa. O gestor ganha a coroa.
 */
function SetoresDaPessoa({ lista }: { lista: { nome: string; gestor: boolean }[] }) {
  if (lista.length === 0) return <span className="text-texto-fraco">—</span>
  const rotulo = (s: { nome: string; gestor: boolean }) =>
    s.gestor ? `${nomeNoMenu(s.nome)} (gestor)` : nomeNoMenu(s.nome)
  const todos = lista.map(rotulo).join(' · ')
  const visiveis = lista.slice(0, PILULAS_VISIVEIS)
  const resto = lista.length - visiveis.length
  return (
    <span className="flex max-w-[22rem] flex-wrap gap-1" title={todos}>
      <span className="sr-only">{todos}</span>
      {visiveis.map((s) => (
        <span
          key={s.nome}
          aria-hidden
          className="inline-flex items-center gap-1 rounded-full bg-superficie-sutil px-2 py-0.5 text-xs whitespace-nowrap text-texto"
        >
          {s.gestor && <Crown className="size-3 shrink-0 text-acao-ativa" />}
          {nomeNoMenu(s.nome)}
        </span>
      ))}
      {resto > 0 && (
        <span
          aria-hidden
          className="inline-flex items-center rounded-full border border-borda px-2 py-0.5 text-xs whitespace-nowrap text-texto-suave tabular-nums"
        >
          +{resto}
        </span>
      )}
    </span>
  )
}
