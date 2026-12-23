import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  BellRing,
  Bot,
  ChevronDown,
  CircleCheck,
  CircleOff,
  Factory,
  HardDrive,
  KeyRound,
  MessageCircle,
  MessagesSquare,
  Package,
  Phone,
  Plug,
  RefreshCw,
  Send,
  Users,
  Video,
} from 'lucide-react'
import { Botao, EscolhaUnica, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ModalConfirmacao } from '@/comercial/components/ModalConfirmacao'
import { cn } from '@/lib/cn'
import { useAoVivo } from '@/lib/aoVivo'
import { usePermissao } from '@/permissoes/usePermissao'
import { ROTA_INTEGRACOES } from '@/permissoes/telas'
import { abrirIntegracoes, CHAVE_INTEGRACOES, dataCurta } from '@/integracoes/api'
import type { EstadoIntegracoes } from '@/integracoes/api'
import { TITULO_DO_BLOCO, blocosVisiveis } from '@/integracoes/blocos'
import type { IdBloco } from '@/integracoes/blocos'
import { FormGravacao } from '@/integracoes/FormGravacao'
import { PainelOutrosProgramas } from '@/integracoes/PainelOutrosProgramas'
import { PainelEspaco } from '@/integracoes/PainelEspaco'
import { QuadroTinyEstoque } from '@/logistica/componentes/EstoqueAdmin'
import {
  desligarReposicao,
  desligarSincronismoTiny,
  ligarReposicao,
  ligarSincronismoTiny,
} from '@/logistica/api'
import { ligarEntregaTiny } from '@/rotas/api'
import { ParadosEntregaTiny } from '@/rotas/CartaoEntregaTiny'
import { ligarMudancasTiny } from '@/auditoria/api'
import { iniciarApiNovaFabrica } from '@/admin/api'
import { buscarEstado, desligarRespostas, ligarRespostas } from '@/comercial/lib/disparo/interleads'
import type { EstadoInterleads } from '@/comercial/lib/disparo/interleads'
import { buscarAvisoEntrega, salvarAvisoEntrega } from '@/rotas/avisoEntrega/api'
import type { EstadoAvisoEntrega } from '@/rotas/avisoEntrega/api'
import { ModalTeste, SituacaoAtual } from '@/rotas/avisoEntrega/SituacaoDaVespera'
import { ROTULO_SITUACAO, textoDaProducao } from '@/rotas/avisoEntrega/situacao'
import { problemasParaLigar } from '../../supabase/functions/_shared/aviso-entrega-puro.ts'
import type { ConfigAviso, SituacaoAviso } from '../../supabase/functions/_shared/aviso-entrega-puro.ts'
import { definirConfigChat } from '@/chat/grupos/api'
import type { ConfigChat } from '@/chat/grupos/tipos'
import { definirRecursos } from '@/chat/recursos'
import type { RecursoChat } from '@/chat/recursos'
import { desligarRecurso, ligarRecurso } from '@/chat/recursosAcoes'

/**
 * Configurações › Sistema › Integrações (SESSAO-87 — o dono, 17/12 17:39: "rota de
 * apenas ligar ou desligar vai para um único lugar"). Tudo o que se liga e desliga,
 * em blocos: Tiny · WhatsApp (Interleads) · O sistema faz sozinho · Chat e chamadas ·
 * Outros programas · Espaço usado.
 *
 * - UMA leitura na abertura (Lei §2): o estado de cada linha que a pessoa pode ver.
 *   Cada linha segue a permissão de hoje, para ver e para mudar; o bloco sem linha some.
 * - A chave da Interleads é conferida lá fora: chega depois e não trava a tela.
 * - As listas e a medida do espaço ficam no clique (Lei §3).
 * - Ao vivo pelo aviso da fila do Tiny (Lei §4) — nada de relógio.
 * - Cada chave chama a MESMA porta de hoje, com as conferências de hoje (permissão,
 *   modo espião, registro na Auditoria), e SEMPRE pergunta antes.
 */
export function Integracoes() {
  const [parametros, setParametros] = useSearchParams()
  const bloco = parametros.get('aba')
  const notificar = useNotificacao()
  const consulta = useQuery({ queryKey: CHAVE_INTEGRACOES, queryFn: abrirIntegracoes })
  const dados = consulta.data
  useAoVivo('estoque', [CHAVE_INTEGRACOES], { eventos: ['tiny'], ligado: Boolean(dados?.tiny_estoque) })

  // A volta da autorização da fábrica no Tiny (SESSAO-33 · D-142): aviso e limpa o endereço.
  const voltaTiny = parametros.get('tiny_fabrica')
  const motivoTiny = parametros.get('motivo') ?? ''
  useEffect(() => {
    if (!voltaTiny) return
    notificar(
      voltaTiny === 'ligada'
        ? {
            titulo: 'Acesso da fábrica no Tiny autorizado',
            descricao: 'O acesso se renova sozinho. A carga do Tiny já pode usar a API nova.',
            tom: 'perfeito',
          }
        : {
            titulo: 'O acesso da fábrica no Tiny não foi autorizado',
            descricao: MOTIVO_ACESSO_TINY[motivoTiny] ?? 'Toque no botão de novo.',
            tom: 'danificado',
          },
    )
    setParametros(
      (atuais) => {
        const novos = new URLSearchParams(atuais)
        novos.delete('tiny_fabrica')
        novos.delete('motivo')
        return novos
      },
      { replace: true },
    )
  }, [voltaTiny, motivoTiny, notificar, setParametros])

  // O bloco pedido no endereço (a busca de Configurações, os avisos do sino, os endereços antigos).
  useEffect(() => {
    if (!dados || !bloco) return
    document.getElementById(`bloco-${bloco}`)?.scrollIntoView({ block: 'start' })
  }, [dados, bloco])

  const blocos = dados ? blocosVisiveis(dados) : []

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Integrações"
        icone={<Plug />}
        rotuloAjuda="Sobre as integrações"
        ajuda={
          <span className="flex flex-col gap-2">
            <span>
              Tudo o que se liga e desliga no sistema, num lugar só: o Tiny, o WhatsApp, o que o sistema faz
              sozinho, o chat e as chamadas, os outros programas e o espaço usado.
            </span>
            <span>Ligar ou desligar sempre pergunta antes e diz o que muda. Tudo fica no registro de atividade.</span>
          </span>
        }
      >
        {blocos.length > 1 && (
          <nav aria-label="Ir para o bloco" className="mr-auto flex flex-wrap gap-1.5">
            {blocos.map((b) => (
              <Link
                key={b}
                to={`${ROTA_INTEGRACOES}?aba=${b}`}
                replace
                className={cn(
                  'inline-flex min-h-9 items-center rounded-full border px-3 text-sm transition-colors',
                  bloco === b
                    ? 'border-acao-ativa bg-acao text-acao-texto'
                    : 'border-borda bg-superficie text-texto-suave hover:text-texto',
                )}
              >
                {TITULO_DO_BLOCO[b]}
              </Link>
            ))}
          </nav>
        )}
      </CabecalhoDaTela>

      {consulta.isPending && (
        <p role="status" className="text-sm text-texto-suave">
          Carregando…
        </p>
      )}
      {consulta.isError && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danificado-texto">{consulta.error.message}</p>
          <Botao variante="secundaria" tamanho="sm" carregando={consulta.isFetching} onClick={() => void consulta.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}

      {dados && (
        <div className="flex max-w-4xl flex-col gap-4">
          {blocos.includes('tiny') && (
            <Bloco id="tiny" destaque={bloco === 'tiny'} icone={<Factory />}>
              {dados.tiny_estoque && <LinhaSaldoTiny estado={dados.tiny_estoque} aberto={bloco === 'tiny'} />}
              {dados.tiny_entrega && <LinhaEntregaTiny estado={dados.tiny_entrega} />}
              {dados.tiny_consulta && <LinhaConsultaTiny estado={dados.tiny_consulta} />}
              {dados.tiny_acesso && <LinhaAcessoFabrica estado={dados.tiny_acesso} />}
            </Bloco>
          )}
          {blocos.includes('whatsapp') && (
            <Bloco id="whatsapp" destaque={bloco === 'whatsapp'} icone={<MessageCircle />}>
              {dados.interleads && <LinhasInterleads estado={dados.interleads} />}
              {dados.vespera && <LinhaVespera estado={dados.vespera} />}
            </Bloco>
          )}
          {blocos.includes('sozinho') && dados.reposicao && (
            <Bloco id="sozinho" destaque={bloco === 'sozinho'} icone={<Bot />}>
              <LinhaReposicao estado={dados.reposicao} />
            </Bloco>
          )}
          {blocos.includes('chat') && dados.chat && (
            <Bloco id="chat" destaque={bloco === 'chat'} icone={<MessagesSquare />}>
              <LinhasChat chat={dados.chat} gravacao={dados.gravacao} />
            </Bloco>
          )}
          {blocos.includes('outros') && dados.outros && (
            <Bloco id="outros" destaque={bloco === 'outros'} icone={<KeyRound />}>
              <LinhaOutros estado={dados.outros} aberto={bloco === 'outros'} />
            </Bloco>
          )}
          {blocos.includes('espaco') && (
            <Bloco id="espaco" destaque={bloco === 'espaco'} icone={<HardDrive />}>
              <LinhaEspaco aberto={bloco === 'espaco'} />
            </Bloco>
          )}
          {blocos.length === 0 && (
            <p className="text-sm text-texto-suave">Nenhuma integração liberada para você.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default Integracoes

// ---------------------------------------------------------------------------
// Os blocos e a linha de cada chave
// ---------------------------------------------------------------------------

/** Por que a autorização da fábrica no Tiny não deu certo, em língua de gente. */
const MOTIVO_ACESSO_TINY: Record<string, string> = {
  autorizacao_vencida: 'A autorização demorou mais de 15 minutos. Toque no botão de novo.',
  recusada_no_tiny: 'O acesso não foi permitido na tela do Tiny.',
  sem_codigo: 'O Tiny não devolveu a autorização. Toque no botão de novo.',
  tiny_recusou: 'O Tiny não aceitou a autorização. Confira o aplicativo da fábrica no Tiny.',
  tiny_nao_respondeu: 'O Tiny não respondeu a tempo. Toque no botão de novo.',
  nao_gravou: 'O Tiny autorizou, mas o banco não guardou o acesso. Toque no botão de novo.',
}

function Bloco({ id, icone, destaque, children }: { id: IdBloco; icone: ReactNode; destaque: boolean; children: ReactNode }) {
  return (
    <section
      id={`bloco-${id}`}
      aria-labelledby={`titulo-${id}`}
      className={cn(
        'flex scroll-mt-28 flex-col rounded-dm-lg border bg-superficie',
        destaque ? 'border-acao-ativa ring-1 ring-acao-ativa' : 'border-borda',
      )}
    >
      <h2 id={`titulo-${id}`} className="flex items-center gap-2 border-b border-borda px-4 py-3 text-base font-semibold text-texto [&>svg]:size-5 [&>svg]:text-texto-suave">
        {icone}
        {TITULO_DO_BLOCO[id]}
      </h2>
      <ul className="flex flex-col divide-y divide-borda">{children}</ul>
    </section>
  )
}

/** Uma linha: o nome, o estado (ícone + texto, nunca só a cor), o que faz e o botão. */
function Linha({
  titulo,
  icone,
  ligado,
  estado,
  ajuda,
  acao,
  children,
}: {
  titulo: string
  icone: ReactNode
  /** null = não se aplica (linha que não é chave de ligar). */
  ligado: boolean | null
  estado: string
  ajuda?: ReactNode
  acao?: ReactNode
  children?: ReactNode
}) {
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden className="text-texto-suave [&>svg]:size-5">
          {icone}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium text-texto">{titulo}</span>
          <span
            className={cn(
              'mt-0.5 inline-flex items-center gap-1 text-xs font-medium',
              ligado === true ? 'text-perfeito-texto' : 'text-texto-suave',
            )}
          >
            {ligado === true && <CircleCheck aria-hidden className="size-3.5 shrink-0" />}
            {ligado === false && <CircleOff aria-hidden className="size-3.5 shrink-0" />}
            {estado}
          </span>
          {ajuda && <span className="mt-0.5 text-xs text-texto-suave">{ajuda}</span>}
        </span>
        {acao}
      </div>
      {children}
    </li>
  )
}

/** O botão que abre/fecha o que fica no clique (as listas, o quadro, a medida). */
function BotaoVerMais({ aberto, aoAlternar, rotulo }: { aberto: boolean; aoAlternar: () => void; rotulo: string }) {
  return (
    <button
      type="button"
      aria-expanded={aberto}
      onClick={aoAlternar}
      className="inline-flex min-h-toque-md items-center gap-1 self-start text-sm font-medium text-texto underline-offset-4 hover:underline"
    >
      <ChevronDown aria-hidden className={cn('size-4 transition-transform', !aberto && '-rotate-90')} />
      {rotulo}
    </button>
  )
}

/** A janela de "tem certeza?" de cada chave — reaproveita os textos de hoje. */
interface Pergunta {
  titulo: string
  descricao: string
  rotulo: string
  perigo?: boolean
}

function useChave<T>(gesto: (ligar: boolean) => Promise<T>, aoDarCerto: (resultado: T, ligar: boolean) => void | Promise<void>, erro: string) {
  const notificar = useNotificacao()
  const [perguntando, setPerguntando] = useState<boolean | null>(null)
  const mutacao = useMutation({
    mutationFn: (ligar: boolean) => gesto(ligar),
    onSuccess: async (r, ligar) => {
      setPerguntando(null)
      await aoDarCerto(r, ligar)
    },
    onError: (e) => {
      setPerguntando(null)
      notificar({ titulo: erro, descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })
    },
  })
  return { perguntando, perguntar: setPerguntando, mutacao }
}

function JanelaDaChave({
  chave,
  ligar,
  desligar,
}: {
  chave: { perguntando: boolean | null; perguntar: (v: boolean | null) => void; mutacao: { isPending: boolean; mutate: (v: boolean) => void } }
  ligar: Pergunta
  desligar: Pergunta
}) {
  const p = chave.perguntando === false ? desligar : ligar
  return (
    <ModalConfirmacao
      aberto={chave.perguntando !== null}
      titulo={p.titulo}
      descricao={p.descricao}
      rotuloConfirmar={p.rotulo}
      perigo={chave.perguntando === false || p.perigo}
      carregando={chave.mutacao.isPending}
      aoConfirmar={() => chave.perguntando !== null && chave.mutacao.mutate(chave.perguntando)}
      aoCancelar={() => chave.perguntar(null)}
    />
  )
}

function BotaoDaChave({ ligado, titulo, onClick, disabled }: { ligado: boolean; titulo: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Botao
      role="switch"
      aria-checked={ligado}
      aria-label={`${ligado ? 'Desligar' : 'Ligar'}: ${titulo}`}
      variante={ligado ? 'secundaria' : 'primaria'}
      disabled={disabled}
      onClick={onClick}
    >
      {ligado ? 'Desligar' : 'Ligar'}
    </Botao>
  )
}

function useReler() {
  const clienteQuery = useQueryClient()
  return async (...outras: readonly (readonly unknown[])[]) => {
    await Promise.all([
      clienteQuery.invalidateQueries({ queryKey: CHAVE_INTEGRACOES }),
      ...outras.map((k) => clienteQuery.invalidateQueries({ queryKey: k })),
    ])
  }
}

// ----- Tiny -----------------------------------------------------------------

function LinhaSaldoTiny({ estado, aberto: abertoDeInicio }: { estado: NonNullable<EstadoIntegracoes['tiny_estoque']>; aberto: boolean }) {
  const notificar = useNotificacao()
  const reler = useReler()
  const [aberto, setAberto] = useState(abertoDeInicio)
  const ligado = Boolean(estado.ligado_desde)
  // a permissão de mudar é a de hoje: configurar o estoque (a mesma de ver esta linha)
  const chave = useChave(
    async (ligar) => (ligar ? ligarSincronismoTiny() : (await desligarSincronismoTiny(), 0)),
    async (produtos, ligar) => {
      notificar({
        titulo: ligar ? 'Sincronismo com o Tiny ligado' : 'Sincronismo com o Tiny desligado',
        descricao: ligar
          ? `${produtos} produtos vão copiar o saldo do Tiny nos próximos minutos.`
          : 'O número daqui deixa de conversar com o Tiny.',
        tom: 'perfeito',
      })
      await reler(['estoque'])
    },
    'Não deu para mudar o sincronismo',
  )
  return (
    <Linha
      titulo="Saldo do estoque"
      icone={<Package />}
      ligado={ligado}
      estado={ligado ? `Ligado desde ${dataCurta(estado.ligado_desde)}` : 'Desligado: o número daqui não conversa com o Tiny'}
      ajuda={`${estado.na_fila} produto(s) na fila · ${estado.parados} parado(s) com erro${estado.ultima_leitura_em ? ` · última leitura ${dataCurta(estado.ultima_leitura_em)}` : ''}`}
      acao={<BotaoDaChave ligado={ligado} titulo="Saldo do estoque com o Tiny" onClick={() => chave.perguntar(!ligado)} />}
    >
      <BotaoVerMais aberto={aberto} aoAlternar={() => setAberto((v) => !v)} rotulo="Ver os produtos parados e a fila" />
      {aberto && <QuadroTinyEstoque />}
      <JanelaDaChave
        chave={chave}
        ligar={{
          titulo: 'Ligar o saldo do estoque com o Tiny?',
          descricao:
            'Cada produto pronto passa a ter aqui o saldo do Tiny (as duas empresas somadas) — o que estiver diferente é acertado para o número do Tiny. Depois disso, os dois andam juntos.',
          rotulo: 'Sim, ligar e copiar o Tiny',
        }}
        desligar={{
          titulo: 'Desligar o saldo do estoque com o Tiny?',
          descricao:
            'Desligado, o que acontecer aqui não vai para o Tiny, o que entrar no Tiny não sobe aqui, e a venda nova não reserva peça.',
          rotulo: 'Sim, desligar',
        }}
      />
    </Linha>
  )
}

function LinhaEntregaTiny({ estado }: { estado: NonNullable<EstadoIntegracoes['tiny_entrega']> }) {
  const notificar = useNotificacao()
  const reler = useReler()
  const { pode } = usePermissao()
  const mandaNoTiny = pode('super.tiny')
  const [aberto, setAberto] = useState(false)
  const ligado = Boolean(estado.ligado_desde)
  const chave = useChave(
    (ligar) => ligarEntregaTiny(ligar),
    async (_r, ligar) => {
      notificar({
        titulo: ligar ? '"Entregue vai ao Tiny" ligado' : '"Entregue vai ao Tiny" desligado',
        descricao: ligar
          ? 'A próxima entrega registrada na plataforma muda o pedido no Tiny.'
          : 'A plataforma para de mexer no Tiny; o fluxo do ClickUp segue como sempre.',
        tom: 'perfeito',
      })
      await reler(['tiny-entrega'], ['caminhoes'])
    },
    'Não deu certo',
  )
  const detalhe = ligado
    ? [
        estado.esperando === 0 ? 'Nada esperando o Tiny.' : `${estado.esperando} pedido(s) esperando o Tiny responder.`,
        estado.pausado ? 'O Tiny não está respondendo — novas tentativas a cada 15 minutos.' : '',
        estado.ultimo_ok_em ? `Última resposta boa: ${dataCurta(estado.ultimo_ok_em)}.` : '',
      ]
        .filter(Boolean)
        .join(' ')
    : 'A entrega registrada aqui vale só na plataforma.'
  return (
    <Linha
      titulo="Entregue vai ao Tiny"
      icone={<Send />}
      ligado={ligado}
      estado={ligado ? `Ligado desde ${dataCurta(estado.ligado_desde)}` : 'Desligado'}
      ajuda={detalhe}
      // só o dono liga e desliga (a permissão de hoje); quem cuida dos caminhões vê o estado
      acao={mandaNoTiny ? <BotaoDaChave ligado={ligado} titulo="Entregue vai ao Tiny" onClick={() => chave.perguntar(!ligado)} /> : undefined}
    >
      {estado.parados > 0 && (
        <>
          <BotaoVerMais
            aberto={aberto}
            aoAlternar={() => setAberto((v) => !v)}
            rotulo={`Ver os ${estado.parados} pedido(s) que o Tiny não aceitou`}
          />
          {aberto && <ParadosEntregaTiny />}
        </>
      )}
      <JanelaDaChave
        chave={chave}
        ligar={{
          titulo: 'Ligar "Entregue vai ao Tiny"?',
          descricao: 'A entrega registrada na plataforma (e o desfazer) passa a mudar a situação do pedido no Tiny.',
          rotulo: 'Ligar',
        }}
        desligar={{
          titulo: 'Desligar "Entregue vai ao Tiny"?',
          descricao:
            'A entrega registrada aqui passa a valer só na plataforma: o pedido não muda mais no Tiny por aqui. O fluxo do ClickUp continua mudando o Tiny como sempre.',
          rotulo: 'Desligar',
        }}
      />
    </Linha>
  )
}

function LinhaConsultaTiny({ estado }: { estado: NonNullable<EstadoIntegracoes['tiny_consulta']> }) {
  const notificar = useNotificacao()
  const reler = useReler()
  const ligada = estado.ligada === true
  const chave = useChave(
    (ligar) => ligarMudancasTiny(ligar),
    async (_r, ligar) => {
      notificar({
        titulo: ligar ? 'Consulta de hora em hora ligada' : 'Consulta de hora em hora desligada',
        descricao: ligar ? 'Das 8h às 20h, o que mudar no Tiny chega em até 1 hora.' : undefined,
        tom: 'perfeito',
      })
      await reler(['auditoria', 'carga-tiny'])
    },
    'Não deu para mudar a consulta',
  )
  return (
    <Linha
      titulo="Consulta de hora em hora"
      icone={<RefreshCw />}
      ligado={ligada}
      estado={
        estado.ligada === null
          ? 'Sem o agendador do banco'
          : ligada
            ? `Ligada${estado.ultima ? ` · última em ${dataCurta(estado.ultima)}` : ''}`
            : 'Desligada'
      }
      ajuda="O que o Tiny não avisa (produtos e clientes alterados): uma consulta por hora, das 8h às 20h."
      acao={<BotaoDaChave ligado={ligada} titulo="Consulta de hora em hora" onClick={() => chave.perguntar(!ligada)} />}
    >
      <JanelaDaChave
        chave={chave}
        ligar={{
          titulo: 'Ligar a consulta de hora em hora?',
          descricao:
            'Das 8h às 20h, uma vez por hora, o sistema pergunta ao Tiny o que mudou em produtos e clientes. Quando nada mudou, é uma pergunta só.',
          rotulo: 'Ligar',
        }}
        desligar={{
          titulo: 'Desligar a consulta de hora em hora?',
          descricao:
            'O que mudar no Tiny em produtos e clientes deixa de chegar a cada hora: só a conferência da madrugada traz.',
          rotulo: 'Desligar',
        }}
      />
    </Linha>
  )
}

function LinhaAcessoFabrica({ estado }: { estado: NonNullable<EstadoIntegracoes['tiny_acesso']> }) {
  const notificar = useNotificacao()
  const [perguntando, setPerguntando] = useState(false)
  const autorizar = useMutation({
    mutationFn: () => iniciarApiNovaFabrica(`${window.location.origin}${ROTA_INTEGRACOES}`),
    onSuccess: (url) => window.location.assign(url),
    onError: (e) => {
      setPerguntando(false)
      notificar({
        titulo: 'Não deu para autorizar o acesso da fábrica',
        descricao: e instanceof Error ? e.message : undefined,
        tom: 'danificado',
      })
    },
  })
  return (
    <Linha
      titulo="Acesso da fábrica no Tiny"
      icone={<Factory />}
      ligado={estado.ligado}
      estado={
        estado.ligado
          ? `Autorizado${estado.renovado_em ? ` · renovado em ${dataCurta(estado.renovado_em)}` : ''}`
          : 'Sem autorização'
      }
      ajuda="A API nova do Tiny traz depósitos, pedidos de compra, marcas, categorias financeiras e a produção de cada fabricado. O acesso se renova sozinho; se cair, chega um aviso no sino."
      acao={
        <Botao variante={estado.ligado ? 'secundaria' : 'primaria'} onClick={() => setPerguntando(true)}>
          {estado.ligado ? 'Autorizar de novo' : 'Autorizar no Tiny'}
        </Botao>
      }
    >
      <ModalConfirmacao
        aberto={perguntando}
        titulo="Autorizar o acesso da fábrica no Tiny?"
        descricao="Você vai para a tela do Tiny: entre com o usuário da fábrica e permita o acesso. Depois volta para cá. Se o Tiny pedir, o aplicativo da fábrica precisa estar criado lá antes."
        rotuloConfirmar="Ir para o Tiny"
        carregando={autorizar.isPending}
        aoConfirmar={() => autorizar.mutate()}
        aoCancelar={() => setPerguntando(false)}
      />
    </Linha>
  )
}

// ----- WhatsApp (Interleads) ------------------------------------------------

const CHAVE_INTERLEADS = ['interleads-estado']

function situacaoDaChave(e: EstadoInterleads): { ok: boolean; texto: string } {
  if (e.chave_ok) return { ok: true, texto: 'Cadastrada e funcionando' }
  if (!e.chave) return { ok: false, texto: 'Falta cadastrar a chave no Supabase' }
  if (e.chave_problema === 'chave_recusada') return { ok: false, texto: 'A Interleads recusou a chave' }
  if (e.chave_problema === 'nao_encontrado') return { ok: false, texto: 'A chave não enxerga a caixa do WhatsApp oficial' }
  return { ok: false, texto: 'Cadastrada, mas a Interleads não respondeu agora' }
}

function LinhasInterleads({ estado }: { estado: NonNullable<EstadoIntegracoes['interleads']> }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const reler = useReler()
  const { pode } = usePermissao()
  // A conferência da chave passa pela Interleads: chega depois e não trava a tela.
  const conferencia = useQuery({ queryKey: CHAVE_INTERLEADS, queryFn: buscarEstado, retry: false, refetchOnWindowFocus: false })
  const ligadas = conferencia.data?.respostas_ligadas ?? estado.respostas_ligadas
  const ligadoEm = conferencia.data?.ligado_em ?? estado.ligado_em
  const chaveOk = conferencia.data?.chave_ok === true
  const situacao = conferencia.data ? situacaoDaChave(conferencia.data) : null
  const chave = useChave(
    (ligar) => (ligar ? ligarRespostas() : desligarRespostas()),
    async (novo, ligar) => {
      clienteQuery.setQueryData(CHAVE_INTERLEADS, novo)
      notificar({ titulo: ligar ? 'Respostas ligadas' : 'Respostas desligadas', tom: 'perfeito' })
      await reler(['aviso-entrega'])
    },
    'Não deu certo',
  )
  return (
    <>
      <Linha
        titulo="Chave da Interleads"
        icone={<KeyRound />}
        ligado={situacao ? situacao.ok : null}
        estado={
          conferencia.isPending
            ? 'Conferindo a ligação com a Interleads…'
            : conferencia.isError
              ? 'A Interleads não respondeu agora'
              : situacao!.texto
        }
        ajuda="A chave fica guardada no Supabase e nunca aparece aqui. Sem ela, nenhum disparo sai."
        acao={
          (conferencia.isError || (situacao && !situacao.ok)) && (
            <Botao variante="secundaria" carregando={conferencia.isFetching} onClick={() => void conferencia.refetch()}>
              Conferir de novo
            </Botao>
          )
        }
      />
      <Linha
        titulo="Respostas dos clientes"
        icone={<MessageCircle />}
        ligado={ligadas}
        estado={ligadas ? `Ligadas${ligadoEm ? ` desde ${dataCurta(ligadoEm)}` : ''}` : 'Desligadas'}
        ajuda="Ligadas: quando o cliente responde a um disparo, ele passa para “Em Negociação” na lista e a conversa vai para quem foi escolhido."
        acao={
          pode('configuracoes.interleads.ligar') && (
            <BotaoDaChave
              ligado={ligadas}
              titulo="Respostas dos clientes"
              // ligar pede a chave funcionando (a regra de hoje); desligar, nunca trava
              disabled={!ligadas && !chaveOk}
              onClick={() => chave.perguntar(!ligadas)}
            />
          )
        }
      >
        {!ligadas && !chaveOk && pode('configuracoes.interleads.ligar') && (
          <p className="text-xs text-texto-suave">Para ligar, a chave precisa estar funcionando.</p>
        )}
        <JanelaDaChave
          chave={chave}
          ligar={{
            titulo: 'Ligar as respostas?',
            descricao:
              'A Interleads passa a avisar a plataforma quando um cliente responde. Nenhuma mensagem é enviada, e as outras ligações da Interleads não mudam.',
            rotulo: 'Ligar respostas',
          }}
          desligar={{
            titulo: 'Desligar as respostas?',
            descricao:
              'A Interleads para de avisar a plataforma. Quem responder a um disparo não será mais marcado, e a conversa não vai para ninguém sozinha. Os botões da mensagem da véspera também param.',
            rotulo: 'Desligar respostas',
          }}
        />
      </Linha>
    </>
  )
}

/**
 * A situação da mensagem da véspera (SESSAO-80), com as travas de hoje: não liga
 * sem as respostas da Interleads e mostra os problemas do modelo. A configuração
 * inteira só é lida no toque (ela é grande; a situação veio na leitura da tela).
 */
function LinhaVespera({ estado }: { estado: NonNullable<EstadoIntegracoes['vespera']> }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const reler = useReler()
  const [janela, setJanela] = useState<{ alvo: SituacaoAviso; atual: EstadoAvisoEntrega } | null>(null)
  const [problemas, setProblemas] = useState<string[]>([])
  const situacao = estado.situacao
  const travarLigar = !estado.respostas_ligadas

  const abrir = useMutation({
    mutationFn: () => clienteQuery.fetchQuery({ queryKey: ['aviso-entrega'], queryFn: buscarAvisoEntrega, staleTime: 0 }),
    onError: (e) => notificar({ titulo: 'Não deu para abrir a mensagem da véspera', descricao: e.message, tom: 'danificado' }),
  })
  const salvar = useMutation({
    mutationFn: salvarAvisoEntrega,
    onSuccess: async (novo, enviado) => {
      clienteQuery.setQueryData(['aviso-entrega'], novo)
      notificar({ titulo: `Mensagens de entrega: ${ROTULO_SITUACAO[enviado.situacao].toLowerCase()}`, tom: 'perfeito' })
      setJanela(null)
      await reler()
    },
    onError: (e) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })

  async function mudar(alvo: SituacaoAviso) {
    const atual = await abrir.mutateAsync().catch(() => null)
    if (!atual) return
    const p = problemasParaLigar(atual.config, alvo === 'teste' ? 'desligada' : alvo)
    setProblemas(p)
    if (p.length) return
    setJanela({ alvo, atual })
  }
  const salvarCom = (c: ConfigAviso) => salvar.mutate(c)

  return (
    <Linha
      titulo="Mensagem da véspera"
      icone={<Send />}
      ligado={situacao === 'desligada' ? false : null}
      estado={ROTULO_SITUACAO[situacao]}
      ajuda="Desligada: nada sai. Teste: só os contatos de teste recebem. Produção: todos os clientes da rota de amanhã."
    >
      <SituacaoAtual situacao={situacao} />
      {travarLigar && (
        <p role="alert" className="flex items-start gap-2 text-sm text-atencao-texto">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
          As respostas da Interleads estão desligadas: os botões não vão funcionar. Ligue as respostas antes de ligar o teste
          ou a produção.
        </p>
      )}
      <div role="group" aria-label="Mudar a situação da mensagem da véspera" className="grid gap-2 sm:grid-cols-3">
        {(['desligada', 'teste', 'producao'] as const).map((s) => (
          <Botao
            key={s}
            variante={situacao === s ? 'primaria' : 'secundaria'}
            aria-pressed={situacao === s}
            disabled={situacao === s || (s !== 'desligada' && travarLigar) || salvar.isPending}
            onClick={() => void mudar(s)}
          >
            {ROTULO_SITUACAO[s]}
          </Botao>
        ))}
      </div>
      {abrir.isPending && (
        <p role="status" className="text-xs text-texto-suave">
          Conferindo a mensagem…
        </p>
      )}
      {problemas.length > 0 && (
        <ul role="alert" className="list-disc pl-5 text-sm text-danificado-texto">
          {problemas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <Link to="/configuracoes/mensagens-entrega" className="self-start text-sm font-medium text-texto underline underline-offset-4">
        Configurar a mensagem (horário, modelo, janela e teste)
      </Link>

      <ModalConfirmacao
        aberto={janela?.alvo === 'desligada'}
        titulo="Desligar as mensagens de entrega?"
        descricao="Nenhuma mensagem da véspera sai mais. As respostas que chegarem dos avisos já enviados continuam funcionando."
        rotuloConfirmar="Desligar"
        perigo
        carregando={salvar.isPending}
        aoConfirmar={() => janela && salvarCom({ ...janela.atual.config, situacao: 'desligada' })}
        aoCancelar={() => setJanela(null)}
      />
      <ModalConfirmacao
        aberto={janela?.alvo === 'producao'}
        titulo="Ligar a produção?"
        descricao={janela ? textoDaProducao(janela.atual, janela.atual.config) : ''}
        rotuloConfirmar="Ligar a produção"
        carregando={salvar.isPending}
        aoConfirmar={() => janela && salvarCom({ ...janela.atual.config, situacao: 'producao' })}
        aoCancelar={() => setJanela(null)}
      />
      {janela?.alvo === 'teste' && (
        <ModalTeste
          contatos={janela.atual.config.contatos_teste}
          ligando
          salvando={salvar.isPending}
          aoFechar={() => setJanela(null)}
          aoConfirmar={(contatos) => salvarCom({ ...janela.atual.config, contatos_teste: contatos, situacao: 'teste' })}
        />
      )}
    </Linha>
  )
}

// ----- O sistema faz sozinho ------------------------------------------------

function LinhaReposicao({ estado }: { estado: NonNullable<EstadoIntegracoes['reposicao']> }) {
  const notificar = useNotificacao()
  const reler = useReler()
  const ligada = estado.ligada
  const chave = useChave(
    (ligar) => (ligar ? ligarReposicao() : desligarReposicao()),
    async (_r, ligar) => {
      notificar({
        titulo: ligar ? 'Reposição automática ligada' : 'Reposição automática desligada',
        descricao: ligar
          ? 'A cada 5 minutos, o que estiver abaixo do mínimo vira card de reposição no PCP.'
          : 'Nada roda sozinho. A logística lança para produção à mão, pela tela do Estoque.',
        tom: 'perfeito',
      })
      await reler(['estoque'])
    },
    'Não deu para mudar a reposição automática',
  )
  return (
    <Linha
      titulo="Reposição automática"
      icone={<Package />}
      ligado={ligada}
      estado={ligada ? 'Ligada' : 'Desligada — a logística lança à mão'}
      ajuda="Ligada, a cada 5 minutos o produto do Top X que ficar abaixo do mínimo vira um card de reposição no PCP. Parada 2 dias úteis no PCP, a reposição sai sozinha — ligada ou não."
      acao={<BotaoDaChave ligado={ligada} titulo="Reposição automática" onClick={() => chave.perguntar(!ligada)} />}
    >
      <JanelaDaChave
        chave={chave}
        ligar={{
          titulo: 'Ligar a reposição automática?',
          descricao:
            'Com estoque ainda sem a contagem inicial, TODO produto do Top X com mínimo vai pedir reposição ao PCP de uma vez. Confira a contagem antes de ligar.',
          rotulo: 'Sim, ligar',
        }}
        desligar={{
          titulo: 'Desligar a reposição automática?',
          descricao: 'Desligada, nenhuma reposição nasce sozinha — o botão "Lançar para produção" volta a aparecer na tela do Estoque.',
          rotulo: 'Sim, desligar',
        }}
      />
    </Linha>
  )
}

// ----- Chat e chamadas ------------------------------------------------------

/** SESSAO-68: as três chaves que dependem de conta externa (os textos de hoje). */
const CHAVES_DO_CHAT: { recurso: RecursoChat; titulo: string; ajuda: string; icone: ReactNode; ligar: string; desligar: string }[] = [
  {
    recurso: 'chamadas',
    titulo: 'Chamadas de voz e vídeo',
    ajuda: 'Os botões de ligar aparecem nas conversas. Só liga quando a conta das chamadas estiver criada.',
    icone: <Phone />,
    ligar: 'Os botões de ligar aparecem nas conversas para todos. Antes, o sistema confere a conta das chamadas.',
    desligar: 'Os botões de ligar somem para todos (nada a mais é baixado nos aparelhos), e a gravação para junto.',
  },
  {
    recurso: 'gravacao',
    titulo: 'Gravação das chamadas',
    ajuda: 'O botão "Gravar" aparece na chamada. Precisa das chamadas ligadas e da automação da gravação configurada.',
    icone: <Video />,
    ligar: 'O botão "Gravar" aparece nas chamadas. Antes, o sistema confere a automação da gravação.',
    desligar: 'O botão "Gravar" some das chamadas. As gravações já feitas continuam onde estão.',
  },
  {
    recurso: 'avisos',
    titulo: 'Avisos com o sistema fechado',
    ajuda: 'Cada pessoa pode receber mensagens e chamadas no celular ou no computador mesmo com a plataforma fechada.',
    icone: <BellRing />,
    ligar: 'Cada pessoa pode receber mensagens e chamadas mesmo com a plataforma fechada. Antes, o sistema confere as chaves dos avisos.',
    desligar: 'Ninguém recebe mais mensagens nem chamadas com a plataforma fechada.',
  },
]

const OPCOES_GRUPOS: { valor: ConfigChat['criar_grupos']; titulo: string; ajuda: string }[] = [
  { valor: 'todos', titulo: 'Todas as pessoas', ajuda: 'Padrão: qualquer pessoa ativa cria grupos (e administra os que criar).' },
  { valor: 'lideres', titulo: 'Líderes e administradores', ajuda: 'Só quem lidera um setor e os administradores criam grupos.' },
]

function LinhasChat({ chat, gravacao }: { chat: NonNullable<EstadoIntegracoes['chat']>; gravacao: EstadoIntegracoes['gravacao'] }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const reler = useReler()
  const recursos = chat.recursos
  // a leitura desta tela já traz as três chaves: o guardado do app fica igual ao banco
  useEffect(() => {
    definirRecursos(clienteQuery, recursos)
  }, [recursos, clienteQuery])

  const [mexendo, setMexendo] = useState<RecursoChat | null>(null)
  const [perguntando, setPerguntando] = useState<{ recurso: RecursoChat; ligar: boolean } | null>(null)
  const trocar = useMutation({
    mutationFn: ({ recurso, ligar }: { recurso: RecursoChat; ligar: boolean }) => (ligar ? ligarRecurso(recurso) : desligarRecurso(recurso)),
    onMutate: ({ recurso }) => setMexendo(recurso),
    onSettled: () => {
      setMexendo(null)
      setPerguntando(null)
    },
    onSuccess: async (novo, { ligar, recurso }) => {
      definirRecursos(clienteQuery, novo)
      // SESSAO-68: o "posso ligar" de cada conversa vem da lista; a chave das chamadas mudou → a lista guardada fica velha
      if (recurso === 'chamadas') void clienteQuery.invalidateQueries({ queryKey: ['chat'], refetchType: 'none' })
      const nome = CHAVES_DO_CHAT.find((c) => c.recurso === recurso)?.titulo ?? 'A chave'
      notificar({ titulo: ligar ? `${nome}: ligada` : `${nome}: desligada`, tom: 'perfeito' })
      await reler()
    },
    onError: (e: Error, { ligar }) =>
      notificar({ titulo: ligar ? 'Não deu para ligar' : 'Não deu para desligar', descricao: e.message, tom: 'danificado' }),
  })
  const grupos = useMutation({
    mutationFn: definirConfigChat,
    onSuccess: async (novo) => {
      clienteQuery.setQueryData(['chat-config'], novo)
      notificar({ titulo: 'Configuração do chat salva', tom: 'perfeito' })
      await reler()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })
  const [verGravacao, setVerGravacao] = useState(false)
  const pergunta = perguntando ? CHAVES_DO_CHAT.find((c) => c.recurso === perguntando.recurso) : undefined

  return (
    <>
      {CHAVES_DO_CHAT.map((c) => {
        const ligada = recursos[c.recurso]
        const precisaChamadas = c.recurso === 'gravacao' && !recursos.chamadas
        const ocupado = mexendo === c.recurso
        return (
          <Linha
            key={c.recurso}
            titulo={c.titulo}
            icone={c.icone}
            ligado={ligada}
            estado={ocupado ? (ligada ? 'Desligando…' : 'Conferindo…') : ligada ? 'Ligada' : 'Desligada'}
            ajuda={precisaChamadas && !ligada ? 'Ligue as chamadas antes da gravação.' : c.ajuda}
            acao={
              <BotaoDaChave
                ligado={ligada}
                titulo={c.titulo}
                disabled={ocupado || trocar.isPending || (precisaChamadas && !ligada)}
                onClick={() => setPerguntando({ recurso: c.recurso, ligar: !ligada })}
              />
            }
          >
            {c.recurso === 'gravacao' && (
              <>
                <BotaoVerMais
                  aberto={verGravacao}
                  aoAlternar={() => setVerGravacao((v) => !v)}
                  rotulo={`E-mail que recebe as gravações${gravacao?.email_padrao ? `: ${gravacao.email_padrao}` : ''}`}
                />
                {verGravacao && (
                  <div className="max-w-xl rounded-dm border border-borda p-3">
                    <FormGravacao
                      key={gravacao?.atualizado_em ?? ''}
                      config={{
                        email_padrao: gravacao?.email_padrao ?? '',
                        dominio_empresa: gravacao?.dominio_empresa ?? '',
                        permitir_externo: gravacao?.permitir_externo ?? false,
                        atualizado_em: gravacao?.atualizado_em ?? undefined,
                      }}
                      aoSalvar={() => void reler()}
                    />
                  </div>
                )}
              </>
            )}
          </Linha>
        )
      })}
      <Linha
        titulo="Quem pode criar grupos"
        icone={<Users />}
        ligado={null}
        estado={OPCOES_GRUPOS.find((o) => o.valor === chat.criar_grupos)?.titulo ?? 'Todas as pessoas'}
        ajuda="Canais de avisos (para comunicar a empresa ou setores) são criados só pelo administrador, no “+” da lista de conversas."
      >
        <EscolhaUnica
          rotulo="Quem pode criar grupos"
          rotuloOculto
          valor={chat.criar_grupos}
          opcoes={OPCOES_GRUPOS}
          ocupado={grupos.isPending}
          aoMudar={(v) => grupos.mutate(v)}
        />
      </Linha>
      <ModalConfirmacao
        aberto={perguntando !== null}
        titulo={pergunta ? `${perguntando?.ligar ? 'Ligar' : 'Desligar'} ${pergunta.titulo.toLowerCase()}?` : ''}
        descricao={pergunta ? (perguntando?.ligar ? pergunta.ligar : pergunta.desligar) : ''}
        rotuloConfirmar={perguntando?.ligar ? 'Ligar' : 'Desligar'}
        perigo={perguntando?.ligar === false}
        carregando={trocar.isPending}
        aoConfirmar={() => perguntando && trocar.mutate(perguntando)}
        aoCancelar={() => setPerguntando(null)}
      />
    </>
  )
}

// ----- Outros programas e espaço -------------------------------------------

function LinhaOutros({ estado, aberto: abertoDeInicio }: { estado: NonNullable<EstadoIntegracoes['outros']>; aberto: boolean }) {
  const [aberto, setAberto] = useState(abertoDeInicio)
  return (
    <Linha
      titulo="Avisos para outros programas e chaves de acesso"
      icone={<KeyRound />}
      ligado={null}
      estado={`${estado.avisos} aviso(s) para outros programas (${estado.avisos_ligados} ligado(s)) · ${estado.chaves_ativas} chave(s) de acesso ativa(s)`}
      ajuda="Quando um evento assinado acontece, a plataforma avisa o outro programa (o n8n, por exemplo). As chaves deixam um programa entrar aqui."
    >
      <BotaoVerMais aberto={aberto} aoAlternar={() => setAberto((v) => !v)} rotulo="Ver, criar, ligar e desligar" />
      {aberto && (
        <div className="pt-2">
          <PainelOutrosProgramas />
        </div>
      )}
    </Linha>
  )
}

function LinhaEspaco({ aberto: abertoDeInicio }: { aberto: boolean }) {
  const [aberto, setAberto] = useState(abertoDeInicio)
  return (
    <Linha
      titulo="Dados e arquivos"
      icone={<HardDrive />}
      ligado={null}
      estado="Contra o limite do plano"
      ajuda="Quanto o chat, os anexos dos cards e as fotos ocupam, e o banco. Medido só quando você pede."
    >
      <BotaoVerMais aberto={aberto} aoAlternar={() => setAberto((v) => !v)} rotulo="Medir o espaço" />
      {aberto && <PainelEspaco />}
    </Linha>
  )
}
