import { useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, MessageSquareText, MinusCircle, Plus, Search, Send, Trash2 } from 'lucide-react'
import { Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ModalConfirmacao } from '@/comercial/components/ModalConfirmacao'
import { Previa } from '@/comercial/components/ListasDisparo/CartaoMensagem'
import { EscolhaDeEtiquetas, ListaDeModelos } from '@/comercial/components/ListasDisparo/MensagemAtendimentoModal'
import { buscarCatalogo, linkDaConversa, useNomeNaInterleads } from '@/comercial/lib/disparo/interleads'
import type { CatalogoInterleads } from '@/comercial/lib/disparo/interleads'
import { cn } from '@/lib/cn'
import { textoFinal, variaveisDoTexto } from '../../supabase/functions/_shared/interleads-puro.ts'
import type { ModeloDoCatalogo } from '../../supabase/functions/_shared/interleads-puro.ts'
import {
  ETIQUETA_IA,
  FONTES_VESPERA,
  LIMITE_BOTAO,
  MARCADORES,
  acoesPadrao,
  dataPorExtenso,
  fazPergunta,
  horaCurta,
  janelaDaRota,
  motivoModeloNaoServe,
  problemasParaLigar,
  somarMinutos,
  tamanhoNoWhatsApp,
  textoDoFluxo,
  usaNomeInterleadsVespera,
  valoresDaVespera,
} from '../../supabase/functions/_shared/aviso-entrega-puro.ts'
import type {
  AcaoBotao,
  ConfigAviso,
  ContatoDeTeste,
  FonteVespera,
  MensagensDoFluxo,
  SituacaoAviso,
} from '../../supabase/functions/_shared/aviso-entrega-puro.ts'
import {
  buscarAvisoEntrega,
  buscarClientesDoTeste,
  enviarTesteAgora,
  horaDe,
  salvarAvisoEntrega,
} from '@/rotas/avisoEntrega/api'
import type { EstadoAvisoEntrega } from '@/rotas/avisoEntrega/api'
import { formasDoTelefone, telefoneValido } from '../../supabase/functions/_shared/interleads-puro.ts'
import {
  AJUDA_DATA_ENVIO,
  diasValidos,
  hojeNaFabrica,
  opcoesDeDia,
  somarDias,
} from '../../supabase/functions/_shared/data-envio-puro.ts'

/** SESSAO-84: o dia de amanhã NO FUSO DA FÁBRICA (antes, depois das 21h dava depois de amanhã). */
const amanhaNaFabrica = (agora = Date.now()) => somarDias(hojeNaFabrica(agora), 1)

/** SESSAO-84: alguma variável "Data" do modelo está sem o dia? (a tela recusa salvar assim) */
const dataSemDia = (c: ConfigAviso) =>
  !!c.modelo &&
  variaveisDoTexto(c.modelo.texto).some((v) => {
    const e = c.modelo!.variaveis[v]
    return e?.fonte === 'data_envio' && !diasValidos(e.dias)
  })

const CHAVE = ['aviso-entrega']

const ROTULO_SITUACAO: Record<SituacaoAviso, string> = { desligada: 'Desligada', teste: 'Teste', producao: 'Produção' }
const ACOES: { valor: AcaoBotao; rotulo: string }[] = [
  { valor: 'confirma', rotulo: 'Confirma a entrega' },
  { valor: 'nao_confirma', rotulo: 'Não confirma (sai da rota)' },
  { valor: 'outro_assunto', rotulo: 'Outro assunto (loja ou logística)' },
  { valor: 'nenhuma', rotulo: 'Nenhuma' },
]
const RESPOSTA: Record<string, string> = {
  confirmou: 'Confirmou',
  nao_confirmou: 'Não confirmou',
  outro_assunto: 'Tocou em "Outro assunto"',
  loja: 'Escolheu falar com a loja',
  logistica: 'Escolheu falar com a logística',
  texto: 'Escreveu (recebeu o lembrete)',
  texto_depois_lembrete: 'Escreveu de novo depois do lembrete',
}
const SITUACAO_TESTE: Record<string, string> = {
  pendente: 'Esperando sair',
  enviando: 'Saindo agora',
  tentar: 'Vai tentar de novo',
  enviado: 'Saiu',
  falhou: 'Não saiu',
  nao_avisado: 'Não saiu',
}

const quando = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', {
        timeZone: 'America/Fortaleza',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''
const formatarTelefone = (t: string) => {
  const d = formasDoTelefone(t)[0] ?? t
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : t
}

/**
 * SESSAO-80 · Configurações › Mensagens de entrega (só admin): a mensagem da
 * véspera — situação (desligada, teste, produção), horário, modelo e botões, as
 * mensagens do fluxo, a janela de cada rota, a conversa na Interleads e o teste.
 * UMA leitura ao abrir; o catálogo da Interleads só no clique; cada gravação vai
 * para a trilha (no banco).
 */
export function ConfigMensagensEntrega() {
  const { data, error, isPending, isFetching, refetch } = useQuery({ queryKey: CHAVE, queryFn: buscarAvisoEntrega, retry: false })
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Mensagens de entrega"
        icone={<MessageSquareText />}
        rotuloAjuda="Sobre as mensagens de entrega"
        ajuda="Na véspera, o cliente da rota de amanhã recebe pelo WhatsApp oficial a janela de chegada da rota dele e responde tocando num botão. A resposta aparece na rota programada."
      />
      {isPending && (
        <p role="status" className="text-sm text-texto-suave">
          Carregando…
        </p>
      )}
      {error && !data && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danificado-texto">{error.message}</p>
          <Botao variante="secundaria" tamanho="sm" carregando={isFetching} onClick={() => void refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}
      {data && <Formulario key={data.atualizado_em ?? 'novo'} estado={data} />}
    </div>
  )
}

type Janela = 'desligar' | 'producao' | 'teste' | 'modelo' | 'conversa' | null

function Formulario({ estado }: { estado: EstadoAvisoEntrega }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [c, setC] = useState<ConfigAviso>(estado.config)
  const [janela, setJanela] = useState<Janela>(null)
  const [problemas, setProblemas] = useState<string[]>([])
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const mudou = JSON.stringify(c) !== JSON.stringify(estado.config)
  const situacao = estado.config.situacao

  const salvar = useMutation({
    mutationFn: salvarAvisoEntrega,
    onSuccess: (novo, enviado) => {
      clienteQuery.setQueryData(CHAVE, novo)
      notificar({
        titulo:
          enviado.situacao !== situacao
            ? `Mensagens de entrega: ${ROTULO_SITUACAO[enviado.situacao].toLowerCase()}`
            : 'Alterações salvas',
        tom: 'perfeito',
      })
      setJanela(null)
    },
    onError: (e) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })
  const testar = useMutation({
    mutationFn: enviarTesteAgora,
    onSuccess: (r) => {
      void clienteQuery.invalidateQueries({ queryKey: CHAVE })
      notificar({
        titulo: r.enviados ? 'Teste enviado' : 'Nada saiu',
        descricao: r.enviados
          ? `${r.enviados} mensagem(ns) saiu(saíram). Toque nos botões no celular para conferir.`
          : 'Veja o resultado no último teste.',
        tom: r.enviados ? 'perfeito' : 'atencao',
      })
    },
    onError: (e) => notificar({ titulo: 'O teste não saiu', descricao: e.message, tom: 'danificado' }),
  })

  const ligar = (alvo: SituacaoAviso) => {
    const p = problemasParaLigar(c, alvo === 'teste' ? 'desligada' : alvo)
    setProblemas(p)
    if (p.length) return
    setJanela(alvo === 'desligada' ? 'desligar' : alvo)
  }
  const travarLigar = !estado.respostas_ligadas
  // revisão r1: a prévia das mensagens do fluxo usa o MESMO pedido e dia da prévia do modelo
  const [amanha] = useState(() => amanhaNaFabrica())
  const ex = estado.proxima_rota?.exemplo
  const janelaEx = ex ? { inicio: ex.janela_inicio, fim: ex.janela_fim } : janelaDaRota(c.janelas, 1)
  const exemploDoFluxo = {
    cliente_nome: ex?.cliente_nome || 'Maria da Silva',
    numeros: ex ? [ex.numero] : [14038],
    dia_entrega: estado.proxima_rota?.dia ?? amanha,
    janela_inicio: janelaEx.inicio,
    janela_fim: janelaEx.fim,
  }

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <Cartao titulo="Situação">
        <SituacaoAtual situacao={situacao} />
        {travarLigar && (
          <p role="alert" className="flex items-start gap-2 text-sm text-atencao-texto">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            As respostas da Interleads estão desligadas: os botões não vão funcionar. Ligue em Configurações › Interleads
            antes de ligar o teste ou a produção.
          </p>
        )}
        <div role="group" aria-label="Mudar a situação" className="grid gap-2 sm:grid-cols-3">
          {(['desligada', 'teste', 'producao'] as const).map((s) => (
            <Botao
              key={s}
              tamanho="lg"
              variante={situacao === s ? 'primaria' : 'secundaria'}
              aria-pressed={situacao === s}
              disabled={situacao === s || (s !== 'desligada' && travarLigar) || salvar.isPending}
              onClick={() => ligar(s)}
            >
              {ROTULO_SITUACAO[s]}
            </Botao>
          ))}
        </div>
        <p className="text-sm text-texto-suave">
          Desligada: nada sai. Teste: só os contatos de teste recebem. Produção: todos os clientes da rota de amanhã.
        </p>
        {problemas.length > 0 && (
          <ul role="alert" className="list-disc pl-5 text-sm text-danificado-texto">
            {problemas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {estado.ultima_rodada && (
          <p className="text-xs text-texto-suave">
            Última rodada: {quando(estado.ultima_rodada.em)}
            {estado.ultima_rodada.resultado === 'sem_rota'
              ? ' — não havia rota para o dia seguinte, nada saiu.'
              : ` — ${estado.ultima_rodada.criados} aviso(s) preparado(s).`}
          </p>
        )}
      </Cartao>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Cartao titulo="Quando sai">
          <Campo
            rotulo="Horário do envio"
            type="time"
            value={c.horario}
            onChange={(e) => setC({ ...c, horario: e.target.value || c.horario })}
            ajuda="Todos os dias, para a rota do dia seguinte. No domingo sai a mensagem da segunda."
          />
        </Cartao>
        <Cartao titulo="Janela de chegada por rota">
          <JanelaDaRota
            rotulo="Rota 1"
            valor={c.janelas['1']}
            aoMudar={(j) => setC({ ...c, janelas: { ...c.janelas, '1': j } })}
          />
          <JanelaDaRota
            rotulo="Rota 2 (vale também da Rota 3 em diante)"
            valor={c.janelas['2']}
            aoMudar={(j) => setC({ ...c, janelas: { ...c.janelas, '2': j } })}
          />
          <p className="text-xs text-texto-suave">
            A janela começa no “Sai às” de cada rota (quem programa ajusta em Já programadas) ou, sem ele, no início daqui.
          </p>
        </Cartao>
      </div>

      <CartaoModelo c={c} setC={setC} estado={estado} tentou={tentouSalvar} aoTrocar={() => setJanela('modelo')} />
      <CartaoMensagens mensagens={c.mensagens} exemplo={exemploDoFluxo} aoMudar={(m) => setC({ ...c, mensagens: m })} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Cartao titulo="Conversa na Interleads">
          <Linha rotulo="Etiquetas no envio">
            {c.conversa.etiquetas_envio.length ? c.conversa.etiquetas_envio.join(', ') : 'nenhuma'}
          </Linha>
          {!c.conversa.etiquetas_envio.includes(ETIQUETA_IA) && (
            <p className="text-sm text-atencao-texto">Sem a etiqueta “{ETIQUETA_IA}”, a IA da Interleads responde junto.</p>
          )}
          <Linha rotulo="Quando não confirma, escolhe a logística ou escreve depois do lembrete">
            {c.conversa.logistica_time_id ? `time ${c.conversa.logistica_time_nome ?? ''}` : 'o time Logística'}
          </Linha>
          <Linha rotulo="Quando escolhe a loja">
            {c.conversa.loja_time_id
              ? `time ${c.conversa.loja_time_nome ?? ''}`
              : 'ninguém: a conversa volta ao atendimento normal da loja'}
          </Linha>
          <div>
            <Botao variante="secundaria" onClick={() => setJanela('conversa')}>
              Alterar
            </Botao>
          </div>
        </Cartao>
        <CartaoTeste estado={estado} c={c} mudou={mudou} testando={testar.isPending} aoTestar={() => testar.mutate()} aoEscolher={() => setJanela('teste')} />
      </div>

      {mudou && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-dm border border-borda bg-superficie p-3 shadow-md">
          {tentouSalvar && dataSemDia(c) ? (
            <span role="alert" className="mr-auto text-sm text-danificado-texto">
              Escolha o dia da variável de data.
            </span>
          ) : (
            <span className="mr-auto text-sm text-texto-suave">Há alterações não salvas.</span>
          )}
          <Botao variante="secundaria" disabled={salvar.isPending} onClick={() => setC(estado.config)}>
            Descartar
          </Botao>
          <Botao
            carregando={salvar.isPending}
            onClick={() => {
              // SESSAO-84: a data sem o dia não se salva (o modelo sumiria na leitura)
              setTentouSalvar(true)
              if (dataSemDia(c)) return
              salvar.mutate({ ...c, situacao })
            }}
          >
            Salvar alterações
          </Botao>
        </div>
      )}

      <ModalConfirmacao
        aberto={janela === 'desligar'}
        titulo="Desligar as mensagens de entrega?"
        descricao="Nenhuma mensagem da véspera sai mais. As respostas que chegarem dos avisos já enviados continuam funcionando."
        rotuloConfirmar="Desligar"
        perigo
        carregando={salvar.isPending}
        aoConfirmar={() => salvar.mutate({ ...c, situacao: 'desligada' })}
        aoCancelar={() => setJanela(null)}
      />
      <ModalConfirmacao
        aberto={janela === 'producao'}
        titulo="Ligar a produção?"
        descricao={textoDaProducao(estado, c)}
        rotuloConfirmar="Ligar a produção"
        carregando={salvar.isPending}
        aoConfirmar={() => salvar.mutate({ ...c, situacao: 'producao' })}
        aoCancelar={() => setJanela(null)}
      />
      {janela === 'teste' && (
        <ModalTeste
          contatos={c.contatos_teste}
          ligando={situacao !== 'teste'}
          salvando={salvar.isPending}
          aoFechar={() => setJanela(null)}
          aoConfirmar={(contatos) => salvar.mutate({ ...c, contatos_teste: contatos, situacao: 'teste' })}
        />
      )}
      {(janela === 'modelo' || janela === 'conversa') && (
        <ModalDaInterleads
          oque={janela}
          c={c}
          aoFechar={() => setJanela(null)}
          aoAplicar={(novo) => {
            setC(novo)
            setJanela(null)
          }}
        />
      )}
    </div>
  )
}

function textoDaProducao(estado: EstadoAvisoEntrega, c: ConfigAviso) {
  const r = estado.proxima_rota
  const hora = horaCurta(c.horario)
  if (!r) return `Todos os dias às ${hora}, todos os clientes da rota do dia seguinte recebem a mensagem. Hoje não há nenhuma rota programada.`
  const dia = r.amanha ? 'de amanhã' : `de ${dataPorExtenso(r.dia)}`
  const extra = [
    r.sem_celular ? `${r.sem_celular} pedido(s) sem celular` : '',
    r.nao_avisar ? `${r.nao_avisar} marcado(s) para não avisar` : '',
  ].filter(Boolean)
  return `Todos os dias às ${hora}, os clientes da rota do dia seguinte recebem a mensagem. Na rota ${dia}, ${r.clientes} cliente(s) receberiam${extra.length ? ` (${extra.join(' e ')} ficam sem)` : ''}.`
}

function Cartao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-dm border border-borda bg-superficie p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-texto">{titulo}</h2>
        {acao && <div className="ml-auto">{acao}</div>}
      </div>
      {children}
    </section>
  )
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-texto-suave">{rotulo}</span>
      <span className="text-sm text-texto">{children}</span>
    </div>
  )
}

function SituacaoAtual({ situacao }: { situacao: SituacaoAviso }) {
  const Icone = situacao === 'producao' ? CheckCircle2 : situacao === 'teste' ? AlertTriangle : MinusCircle
  const cor = situacao === 'producao' ? 'text-perfeito-texto' : situacao === 'teste' ? 'text-atencao-texto' : 'text-texto-suave'
  const texto =
    situacao === 'producao'
      ? 'Produção: todos os clientes da rota de amanhã recebem'
      : situacao === 'teste'
        ? 'Teste: só os contatos de teste recebem'
        : 'Desligada: nenhuma mensagem sai'
  return (
    <p className={cn('flex items-center gap-2 font-medium', cor)}>
      <Icone aria-hidden className="size-5 shrink-0" />
      {texto}
    </p>
  )
}

function JanelaDaRota({
  rotulo,
  valor,
  aoMudar,
}: {
  rotulo: string
  valor: { inicio: string; duracao_min: number }
  aoMudar: (v: { inicio: string; duracao_min: number }) => void
}) {
  return (
    <fieldset className="grid grid-cols-2 gap-3">
      <legend className="col-span-2 mb-1 text-sm font-medium text-texto">{rotulo}</legend>
      <Campo rotulo="Começa" type="time" value={valor.inicio} onChange={(e) => e.target.value && aoMudar({ ...valor, inicio: e.target.value })} />
      <Selecao
        rotulo="Dura"
        opcoes={[2, 3, 4, 5, 6].map((h) => ({ valor: String(h * 60), rotulo: `${h} horas` }))}
        valor={String(valor.duracao_min)}
        aoMudar={(v) => aoMudar({ ...valor, duracao_min: Number(v) })}
      />
      <p className="col-span-2 text-xs text-texto-suave">
        Das {horaCurta(valor.inicio)} às {horaCurta(somarMinutos(valor.inicio, valor.duracao_min))}
      </p>
    </fieldset>
  )
}

// ----------------------------------------------------------------------------
// O modelo
// ----------------------------------------------------------------------------
function CartaoModelo({
  c,
  setC,
  estado,
  tentou = false,
  aoTrocar,
}: {
  c: ConfigAviso
  setC: (c: ConfigAviso) => void
  estado: EstadoAvisoEntrega
  /** SESSAO-84: tentou salvar — a data sem o dia mostra o erro. */
  tentou?: boolean
  aoTrocar: () => void
}) {
  const m = c.modelo
  const ex = estado.proxima_rota?.exemplo
  // sem rota programada, a prévia usa amanhã (lido uma vez, fora do desenho)
  const [amanha] = useState(() => amanhaNaFabrica())
  // SESSAO-84: a variável "Data" conta do dia do envio — a prévia mostra como sairia hoje
  const [agora] = useState(() => Date.now())
  const [opcoesDia] = useState(() => opcoesDeDia(agora))
  const dia = estado.proxima_rota?.dia ?? amanha
  const janela = ex ? { inicio: ex.janela_inicio, fim: ex.janela_fim } : janelaDaRota(c.janelas, 1)
  const nome = ex?.cliente_nome || 'Maria da Silva'
  const nomeIL = useNomeNaInterleads(ex?.telefone, nome, !!m && usaNomeInterleadsVespera(m))
  if (!m) {
    return (
      <Cartao titulo="Modelo">
        <p className="text-sm text-texto-suave">
          Nenhum modelo escolhido. O modelo precisa estar aprovado pela Meta na caixa Domoby Oficial e ter botões de
          resposta rápida.
        </p>
        <div>
          <Botao onClick={aoTrocar}>Escolher modelo</Botao>
        </div>
      </Cartao>
    )
  }
  const dados = {
    cliente_nome: nome,
    nome_interleads: nomeIL.nome,
    numeros: ex ? [ex.numero] : [14038],
    dia_entrega: dia,
    janela_inicio: janela.inicio,
    janela_fim: janela.fim,
    endereco_curto: ex ? ex.endereco_curto : 'Rua das Dunas, 80 · Ponta Negra',
    agora_ms: agora,
  }
  const variaveis = variaveisDoTexto(m.texto)
  return (
    <Cartao
      titulo="Modelo"
      acao={
        <Botao variante="secundaria" tamanho="sm" onClick={aoTrocar}>
          Trocar modelo
        </Botao>
      }
    >
      <p className="text-sm font-medium text-texto">{m.nome.replace(/_+/g, ' ')}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          {variaveis.map((v) => (
            <div key={v} className="grid gap-2">
              <Selecao
                rotulo={/^\d+$/.test(v) ? `Variável ${v}` : `Variável "${v}"`}
                opcoes={FONTES_VESPERA}
                valor={m.variaveis[v]?.fonte ?? ''}
                placeholder="Escolha o dado"
                aoMudar={(f) =>
                  setC({
                    ...c,
                    modelo: {
                      ...m,
                      variaveis: { ...m.variaveis, [v]: { fonte: f as FonteVespera, ...(f === 'texto' && { valor: '' }) } },
                    },
                  })
                }
              />
              {m.variaveis[v]?.fonte === 'data_envio' && (
                <Selecao
                  rotulo="Qual dia"
                  opcoes={opcoesDia}
                  valor={m.variaveis[v].dias === undefined ? '' : String(m.variaveis[v].dias)}
                  placeholder="Escolha o dia"
                  ajuda={AJUDA_DATA_ENVIO}
                  erro={tentou && !diasValidos(m.variaveis[v].dias) ? 'Escolha o dia.' : undefined}
                  aoMudar={(d) =>
                    setC({ ...c, modelo: { ...m, variaveis: { ...m.variaveis, [v]: { fonte: 'data_envio', dias: Number(d) } } } })
                  }
                />
              )}
              {m.variaveis[v]?.fonte === 'texto' && (
                <Campo
                  rotulo="Texto"
                  value={m.variaveis[v].valor ?? ''}
                  maxLength={200}
                  onChange={(e) =>
                    setC({ ...c, modelo: { ...m, variaveis: { ...m.variaveis, [v]: { fonte: 'texto', valor: e.target.value } } } })
                  }
                />
              )}
            </div>
          ))}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-texto">O que cada botão faz</legend>
            {m.botoes.map((b, i) => (
              <Selecao
                key={b.titulo}
                rotulo={`Botão “${b.titulo}”`}
                opcoes={ACOES}
                valor={b.acao}
                aoMudar={(a) =>
                  setC({ ...c, modelo: { ...m, botoes: m.botoes.map((x, j) => (j === i ? { ...x, acao: a as AcaoBotao } : x)) } })
                }
              />
            ))}
          </fieldset>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-medium text-texto-suave">
            {ex ? `Como chega para ${nome} (pedido ${ex.numero}, próxima rota)` : 'Como chega (exemplo: não há rota programada)'}
          </span>
          <Previa texto={textoFinal(m.texto, valoresDaVespera(m, dados))} />
          <div className="flex flex-col gap-1" aria-label="Botões da mensagem">
            {m.botoes.map((b) => (
              <span key={b.titulo} className="rounded-dm border border-borda bg-superficie py-2 text-center text-sm font-medium text-texto">
                {b.titulo}
              </span>
            ))}
          </div>
          {nomeIL.buscando && (
            <span role="status" className="text-xs text-texto-suave">
              Buscando o nome do cliente na Interleads…
            </span>
          )}
        </div>
      </div>
    </Cartao>
  )
}

// ----------------------------------------------------------------------------
// As mensagens do fluxo
// ----------------------------------------------------------------------------
function CartaoMensagens({
  mensagens,
  exemplo,
  aoMudar,
}: {
  mensagens: MensagensDoFluxo
  exemplo: { cliente_nome: string; numeros: number[]; dia_entrega: string; janela_inicio: string; janela_fim: string }
  aoMudar: (m: MensagensDoFluxo) => void
}) {
  const campo = (chave: 'confirma' | 'nao_confirma' | 'loja' | 'logistica' | 'lembrete', rotulo: string, ajuda?: string) => (
    <TextoDoFluxo
      rotulo={rotulo}
      ajuda={ajuda}
      valor={mensagens[chave]}
      previa={textoDoFluxo(mensagens[chave], exemplo)}
      aoMudar={(v) => aoMudar({ ...mensagens, [chave]: v })}
    />
  )
  const oa = mensagens.outro_assunto
  return (
    <Cartao titulo="Mensagens do fluxo">
      <p className="text-sm text-texto-suave">
        Saem na conversa logo depois do toque do cliente. Marcadores: {MARCADORES.join(' ')}.{' '}
        <strong className="font-medium text-texto">Nenhuma mensagem faz pergunta aberta:</strong> o cliente só toca em
        botão.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {campo('confirma', 'Quando confirma')}
        {campo('nao_confirma', 'Quando não confirma')}
        <div className="flex flex-col gap-2">
          <TextoDoFluxo
            rotulo="Outro assunto"
            ajuda="Vai com os dois botões abaixo."
            valor={oa.texto}
            previa={textoDoFluxo(oa.texto, exemplo)}
            aoMudar={(v) => aoMudar({ ...mensagens, outro_assunto: { ...oa, texto: v } })}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {(['botao_loja', 'botao_logistica'] as const).map((k) => (
              <Campo
                key={k}
                rotulo={k === 'botao_loja' ? 'Botão da loja' : 'Botão da logística'}
                value={oa[k]}
                maxLength={LIMITE_BOTAO}
                erro={!oa[k].trim() ? 'Dê um nome ao botão.' : tamanhoNoWhatsApp(oa[k]) > LIMITE_BOTAO ? `Até ${LIMITE_BOTAO} letras.` : undefined}
                ajuda={`${tamanhoNoWhatsApp(oa[k])} de ${LIMITE_BOTAO} letras, sem emoji`}
                onChange={(e) => aoMudar({ ...mensagens, outro_assunto: { ...oa, [k]: e.target.value } })}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {campo('loja', 'Quando escolhe a loja')}
          {campo('logistica', 'Quando escolhe a logística')}
        </div>
        {campo('lembrete', 'Lembrete', 'Para quem escreve em vez de tocar. Vai com os mesmos botões do modelo.')}
      </div>
    </Cartao>
  )
}

function TextoDoFluxo({
  rotulo,
  ajuda,
  valor,
  previa,
  aoMudar,
}: {
  rotulo: string
  ajuda?: string
  valor: string
  previa: string
  aoMudar: (v: string) => void
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-texto">
      {rotulo}
      {ajuda && <span className="text-xs font-normal text-texto-suave">{ajuda}</span>}
      <textarea
        className="min-h-24 rounded-dm border border-borda-forte bg-superficie p-2 text-base font-normal text-texto focus-visible:outline-2 focus-visible:outline-foco"
        maxLength={600}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
      {fazPergunta(valor) && (
        <span className="flex items-center gap-1 text-xs font-normal text-atencao-texto">
          <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
          Tem pergunta: o cliente deve só tocar num botão.
        </span>
      )}
      <span className="text-xs font-normal text-texto-suave">Prévia: {previa}</span>
    </label>
  )
}

// ----------------------------------------------------------------------------
// O teste
// ----------------------------------------------------------------------------
function CartaoTeste({
  estado,
  c,
  mudou,
  testando,
  aoTestar,
  aoEscolher,
}: {
  estado: EstadoAvisoEntrega
  c: ConfigAviso
  mudou: boolean
  testando: boolean
  aoTestar: () => void
  aoEscolher: () => void
}) {
  const emTeste = estado.config.situacao === 'teste'
  return (
    <Cartao titulo="Teste">
      <Linha rotulo="Contatos de teste (até 3)">
        {c.contatos_teste.length
          ? c.contatos_teste.map((x) => `${x.nome ? `${x.nome} · ` : ''}${formatarTelefone(x.telefone)}`).join('; ')
          : 'nenhum'}
      </Linha>
      <p className="text-xs text-texto-suave">
        O contato com pedido na rota de amanhã recebe a mensagem do próprio pedido, e a resposta vale de verdade. O
        contato sem pedido recebe uma amostra (o primeiro pedido da rota, com o nome dele), que não mexe em nada.
      </p>
      <div className="flex flex-wrap gap-2">
        <Botao variante="secundaria" onClick={aoEscolher}>
          {emTeste ? 'Trocar contatos' : 'Ligar o teste'}
        </Botao>
        {emTeste && (
          <Botao carregando={testando} disabled={mudou} onClick={aoTestar}>
            <Send aria-hidden className="size-4" /> Enviar teste agora
          </Botao>
        )}
      </div>
      {emTeste && mudou && <p className="text-xs text-texto-suave">Salve as alterações antes de enviar o teste.</p>}
      {estado.ultimo_teste.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-texto-suave">Último teste</span>
          <ul className="flex flex-col gap-2">
            {estado.ultimo_teste.map((t) => (
              <li key={t.id} className="rounded-dm border border-borda p-2 text-sm">
                <span className="font-medium text-texto">
                  {formatarTelefone(t.telefone)} · {t.modo === 'amostra' ? 'amostra' : `pedido ${t.numeros.join(', ')}`}
                </span>
                <span className="block text-texto-suave">
                  {SITUACAO_TESTE[t.situacao] ?? t.situacao}
                  {t.enviado_em ? ` às ${horaDe(t.enviado_em)}` : ''}
                  {t.motivo && t.situacao !== 'enviado' ? ` — ${t.motivo}` : ''}
                </span>
                {t.resposta && (
                  <span className="block text-texto">
                    {RESPOSTA[t.resposta] ?? t.resposta} às {horaDe(t.respondido_em)}
                  </span>
                )}
                {t.conversa_id && (
                  <a className="inline-flex min-h-11 items-center text-sm font-medium text-texto underline underline-offset-4" href={linkDaConversa(t.conversa_id)} target="_blank" rel="noopener noreferrer">
                    Abrir conversa na Interleads
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {estado.ultima_rodada?.resultado === 'sem_rota' && emTeste && (
        <p className="text-sm text-atencao-texto">Não havia rota para o dia seguinte na última rodada: nada saiu.</p>
      )}
    </Cartao>
  )
}

function ModalTeste({
  contatos,
  ligando,
  salvando,
  aoFechar,
  aoConfirmar,
}: {
  contatos: ContatoDeTeste[]
  ligando: boolean
  salvando: boolean
  aoFechar: () => void
  aoConfirmar: (c: ContatoDeTeste[]) => void
}) {
  const [lista, setLista] = useState<ContatoDeTeste[]>(contatos)
  const [numero, setNumero] = useState('')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const cheio = lista.length >= 3
  const buscaAtiva = busca.trim().length >= 2
  const clientes = useQuery({
    queryKey: ['aviso-entrega-clientes', busca.trim(), pagina],
    queryFn: () => buscarClientesDoTeste(busca.trim(), pagina * 10),
    enabled: buscaAtiva,
    staleTime: 60_000,
  })
  const jaTem = (t: string) => lista.some((x) => formasDoTelefone(x.telefone).includes(formasDoTelefone(t)[0] ?? ''))
  const adicionar = (c: ContatoDeTeste) => {
    if (cheio || jaTem(c.telefone)) return
    setLista([...lista, c])
  }
  const numeroValido = telefoneValido(numero) && /^[1-9]\d[6-9]/.test(formasDoTelefone(numero)[0] ?? '')
  return (
    <Modal
      aberto
      aoFechar={(a) => !a && !salvando && aoFechar()}
      titulo={ligando ? 'Ligar o teste' : 'Contatos de teste'}
      descricao="Até 3 contatos. Só eles recebem a mensagem enquanto a situação estiver em Teste."
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" tamanho="lg" disabled={salvando} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="lg" carregando={salvando} disabled={!lista.length} onClick={() => aoConfirmar(lista)}>
            {ligando ? 'Ligar o teste' : 'Salvar contatos'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ul aria-label="Contatos escolhidos" className="flex flex-col gap-2">
          {lista.map((x) => (
            <li key={x.telefone} className="flex items-center gap-2 rounded-dm border border-borda p-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-texto">
                {x.nome ? `${x.nome} · ` : ''}
                {formatarTelefone(x.telefone)}
              </span>
              <button
                type="button"
                aria-label={`Tirar ${x.nome ?? x.telefone}`}
                className="toque-seguro rounded-dm p-2 text-texto-suave hover:bg-superficie-sutil"
                onClick={() => setLista(lista.filter((y) => y !== x))}
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </li>
          ))}
          {!lista.length && <li className="text-sm text-texto-suave">Nenhum contato ainda.</li>}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Campo
              rotulo="Digitar um número"
              inputMode="tel"
              placeholder="(84) 99999-0000"
              value={numero}
              disabled={cheio}
              erro={numero && !numeroValido ? 'Digite um celular com DDD.' : undefined}
              onChange={(e) => setNumero(e.target.value)}
            />
          </div>
          <Botao
            variante="secundaria"
            disabled={cheio || !numeroValido}
            onClick={() => {
              adicionar({ telefone: formasDoTelefone(numero)[0] ?? numero })
              setNumero('')
            }}
          >
            <Plus aria-hidden className="size-4" /> Adicionar
          </Botao>
        </div>
        <div className="flex flex-col gap-2">
          <Campo
            rotulo="Ou buscar um cliente da base"
            type="search"
            placeholder="Nome ou telefone"
            prefixo={<Search />}
            value={busca}
            disabled={cheio}
            onChange={(e) => {
              setBusca(e.target.value)
              setPagina(0)
            }}
          />
          {buscaAtiva && clientes.isFetching && (
            <p role="status" className="text-sm text-texto-suave">
              Buscando…
            </p>
          )}
          {clientes.data && (
            <ul aria-label="Clientes achados" className="flex flex-col gap-1">
              {clientes.data.itens.map((cl) => (
                <li key={cl.id}>
                  <button
                    type="button"
                    disabled={cheio || jaTem(cl.telefone)}
                    onClick={() => adicionar({ telefone: cl.telefone, nome: cl.nome })}
                    className="flex min-h-toque-md w-full items-center gap-2 rounded-dm border border-borda px-3 text-left text-sm hover:bg-superficie-sutil disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="min-w-0 flex-1 truncate text-texto">{cl.nome}</span>
                    <span className="text-texto-suave">{formatarTelefone(cl.telefone)}</span>
                  </button>
                </li>
              ))}
              {!clientes.data.itens.length && <li className="text-sm text-texto-suave">Nenhum cliente com celular achado.</li>}
            </ul>
          )}
          {clientes.data && (pagina > 0 || clientes.data.mais) && (
            <div className="flex gap-2">
              <Botao variante="fantasma" tamanho="sm" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
                Anteriores
              </Botao>
              <Botao variante="fantasma" tamanho="sm" disabled={!clientes.data.mais} onClick={() => setPagina(pagina + 1)}>
                Próximos
              </Botao>
            </div>
          )}
        </div>
        {cheio && <p className="text-sm text-texto-suave">Já são 3 contatos. Tire um para pôr outro.</p>}
      </div>
    </Modal>
  )
}

// ----------------------------------------------------------------------------
// O modelo e a conversa: o catálogo da Interleads só no clique
// ----------------------------------------------------------------------------
function ModalDaInterleads({
  oque,
  c,
  aoFechar,
  aoAplicar,
}: {
  oque: 'modelo' | 'conversa'
  c: ConfigAviso
  aoFechar: () => void
  aoAplicar: (c: ConfigAviso) => void
}) {
  const catalogo = useQuery({
    queryKey: ['interleads-catalogo'],
    queryFn: buscarCatalogo,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const titulo = oque === 'modelo' ? 'Escolher o modelo' : 'Conversa na Interleads'
  if (!catalogo.data) {
    return (
      <Modal aberto aoFechar={(a) => !a && aoFechar()} titulo={titulo} tamanho="galpao">
        {catalogo.isError ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-sm text-danificado-texto">{catalogo.error.message}</p>
            <Botao variante="secundaria" carregando={catalogo.isFetching} onClick={() => void catalogo.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        ) : (
          <p role="status" className="text-sm text-texto-suave">
            Buscando na Interleads…
          </p>
        )}
      </Modal>
    )
  }
  return oque === 'modelo' ? (
    <EscolherModelo catalogo={catalogo.data} c={c} aoFechar={aoFechar} aoAplicar={aoAplicar} />
  ) : (
    <EscolherConversa catalogo={catalogo.data} c={c} aoFechar={aoFechar} aoAplicar={aoAplicar} />
  )
}

function EscolherModelo({
  catalogo,
  c,
  aoFechar,
  aoAplicar,
}: {
  catalogo: CatalogoInterleads
  c: ConfigAviso
  aoFechar: () => void
  aoAplicar: (c: ConfigAviso) => void
}) {
  // só serve modelo aprovado, com botão de resposta rápida de até 20 letras
  const modelos: ModeloDoCatalogo[] = catalogo.modelos.map((m) => {
    const motivo = motivoModeloNaoServe(m)
    return motivo ? { ...m, suportado: false, motivo } : m
  })
  const atual = modelos.find((m) => m.nome === c.modelo?.nome && m.idioma === c.modelo?.idioma) ?? null
  const [escolhido, setEscolhido] = useState<ModeloDoCatalogo | null>(atual?.suportado ? atual : null)
  const aplicar = () => {
    if (!escolhido) return
    const mesmo = c.modelo && c.modelo.nome === escolhido.nome && c.modelo.texto === escolhido.texto
    aoAplicar({
      ...c,
      modelo: {
        nome: escolhido.nome,
        idioma: escolhido.idioma,
        categoria: escolhido.categoria,
        texto: escolhido.texto,
        variaveis: mesmo ? c.modelo!.variaveis : {},
        botoes: mesmo
          ? escolhido.botoes.map((t) => ({ titulo: t, acao: c.modelo!.botoes.find((b) => b.titulo === t)?.acao ?? 'nenhuma' }))
          : acoesPadrao(escolhido.botoes),
      },
    })
  }
  return (
    <Modal
      aberto
      aoFechar={(a) => !a && aoFechar()}
      titulo="Escolher o modelo"
      descricao="Os modelos aprovados da caixa Domoby Oficial. Só servem os que têm botões de resposta rápida."
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" tamanho="lg" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="lg" disabled={!escolhido} onClick={aplicar}>
            Usar este modelo
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <ListaDeModelos modelos={modelos} escolhido={escolhido} aoEscolher={setEscolhido} />
        {escolhido && (
          <p className="text-sm text-texto-suave">
            Botões: {escolhido.botoes.join(' · ')}. Depois de escolher, ligue cada variável a um dado e confira a ação de
            cada botão.
          </p>
        )}
      </div>
    </Modal>
  )
}

const AUTOMATICO = 'automatico'
function EscolherConversa({
  catalogo,
  c,
  aoFechar,
  aoAplicar,
}: {
  catalogo: CatalogoInterleads
  c: ConfigAviso
  aoFechar: () => void
  aoAplicar: (c: ConfigAviso) => void
}) {
  const [etiquetas, setEtiquetas] = useState(c.conversa.etiquetas_envio)
  const [logistica, setLogistica] = useState(c.conversa.logistica_time_id ? String(c.conversa.logistica_time_id) : AUTOMATICO)
  const [loja, setLoja] = useState(c.conversa.loja_time_id ? String(c.conversa.loja_time_id) : AUTOMATICO)
  const times = catalogo.times.map((t) => ({ valor: String(t.id), rotulo: `Time ${t.nome}` }))
  const nomeDe = (id: string) => catalogo.times.find((t) => String(t.id) === id)?.nome
  return (
    <Modal
      aberto
      aoFechar={(a) => !a && aoFechar()}
      titulo="Conversa na Interleads"
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" tamanho="lg" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao
            tamanho="lg"
            onClick={() =>
              aoAplicar({
                ...c,
                conversa: {
                  etiquetas_envio: etiquetas,
                  ...(logistica !== AUTOMATICO && { logistica_time_id: Number(logistica), logistica_time_nome: nomeDe(logistica) }),
                  ...(loja !== AUTOMATICO && { loja_time_id: Number(loja), loja_time_nome: nomeDe(loja) }),
                },
              })
            }
          >
            Usar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <EscolhaDeEtiquetas rotulo="Etiquetas no envio" rotuloVisivel etiquetas={catalogo.etiquetas} marcadas={etiquetas} aoMudar={setEtiquetas} />
        <p className="text-xs text-texto-suave">
          A etiqueta “{ETIQUETA_IA}” deixa a IA de atendimento fora desta conversa. A plataforma só a tira se foi ela que pôs.
        </p>
        <Selecao
          rotulo="Quando não confirma, escolhe a logística ou escreve depois do lembrete"
          opcoes={[{ valor: AUTOMATICO, rotulo: 'O time Logística' }, ...times]}
          valor={logistica}
          aoMudar={setLogistica}
        />
        <Selecao
          rotulo="Quando escolhe a loja"
          opcoes={[{ valor: AUTOMATICO, rotulo: 'Ninguém: volta ao atendimento normal da loja' }, ...times]}
          valor={loja}
          aoMudar={setLoja}
        />
      </div>
    </Modal>
  )
}

