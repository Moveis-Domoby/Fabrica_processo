import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Copy,
  Factory,
  KeyRound,
  Plus,
  RefreshCw,
  Webhook as WebhookIcon,
  XCircle,
} from 'lucide-react'
import { Botao, Campo, Selecao, Tabela, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode } from '@/permissoes/motor'
import {
  CHAVE_API_INTEGRACOES,
  EVENTOS_WEBHOOK,
  abrirApiIntegracoes,
  alternarWebhook,
  criarChaveApi,
  criarWebhook,
  iniciarApiNovaFabrica,
  revogarChaveApi,
} from '@/admin/api'
import type { ChaveApi, EntregaWebhook, EscopoChave, Webhook } from '@/admin/api'

const ROTULO_ESCOPO: Record<EscopoChave, string> = {
  escrita: 'leitura e escrita',
  leitura: 'só leitura',
  modelos: 'só modelos (FACTORY)',
}

const NENHUMA_CHAVE: ChaveApi[] = []
const NENHUM_WEBHOOK: Webhook[] = []
const NENHUMA_ENTREGA: EntregaWebhook[] = []

function quando(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'
}

/** Por que a ligação da API nova da fábrica não deu certo, em língua de gente. */
const MOTIVO_API_NOVA: Record<string, string> = {
  autorizacao_vencida: 'A autorização demorou mais de 15 minutos. Toque no botão de novo.',
  recusada_no_tiny: 'O acesso não foi permitido na tela do Tiny.',
  sem_codigo: 'O Tiny não devolveu a autorização. Toque no botão de novo.',
  tiny_recusou: 'O Tiny não aceitou a autorização. Confira o aplicativo da fábrica no Tiny.',
  tiny_nao_respondeu: 'O Tiny não respondeu a tempo. Toque no botão de novo.',
  nao_gravou: 'O Tiny autorizou, mas o banco não guardou o acesso. Toque no botão de novo.',
}

/**
 * Gestão da API aberta (SESSAO-11 / Q-50 / RF-52 — só admin):
 * chaves (o valor aparece UMA vez; revogar corta na hora) e webhooks de
 * saída (URL + eventos assinados + últimas entregas da fila).
 */
export function AdminApi() {
  const { perfil } = useSessao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [parametros, setParametros] = useSearchParams()

  // SESSAO-33 (D-142): a volta da autorização do Tiny da fábrica
  const voltaTiny = parametros.get('tiny_fabrica')
  const motivoTiny = parametros.get('motivo') ?? ''
  useEffect(() => {
    if (!voltaTiny) return
    notificar(
      voltaTiny === 'ligada'
        ? {
            titulo: 'API nova da fábrica ligada',
            descricao: 'O acesso se renova sozinho. A carga do Tiny já pode usar a API nova.',
            tom: 'perfeito',
          }
        : {
            titulo: 'A API nova da fábrica não foi ligada',
            descricao: MOTIVO_API_NOVA[motivoTiny] ?? 'Toque no botão de novo.',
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

  const ligarApiNova = useMutation({
    mutationFn: () => iniciarApiNovaFabrica(`${window.location.origin}${window.location.pathname}`),
    onSuccess: (url) => window.location.assign(url),
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para ligar a API nova da fábrica',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  // SESSAO-55 (Lei §2): a tela numa requisição — as chaves, os webhooks e as
  // últimas entregas vêm juntos (antes eram 3 leituras). SESSAO-32 (Lei §4): sem
  // relógio — lê ao abrir, depois de um gesto e no "Atualizar".
  const { data: integracoes } = useQuery({
    queryKey: CHAVE_API_INTEGRACOES,
    queryFn: abrirApiIntegracoes,
  })
  const chaves = integracoes?.chaves ?? NENHUMA_CHAVE
  const webhooks = integracoes?.webhooks ?? NENHUM_WEBHOOK
  const entregas = integracoes?.entregas ?? NENHUMA_ENTREGA

  function aoErro(titulo: string) {
    return (excecao: unknown) =>
      notificar({
        titulo,
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
  }

  // ----- chaves -----
  const [nomeChave, setNomeChave] = useState('')
  const [escopoChave, setEscopoChave] = useState<EscopoChave>('escrita')
  const [chaveRecemCriada, setChaveRecemCriada] = useState<string | null>(null)

  const criarChaveMutacao = useMutation({
    mutationFn: () =>
      criarChaveApi({ nome: nomeChave, escopo: escopoChave, criadaPor: perfil!.id }),
    onSuccess: async (valor) => {
      setChaveRecemCriada(valor)
      setNomeChave('')
      await clienteQuery.invalidateQueries({ queryKey: CHAVE_API_INTEGRACOES })
    },
    onError: aoErro('Não deu para criar a chave'),
  })
  const revogarMutacao = useMutation({
    mutationFn: revogarChaveApi,
    onSuccess: async () => {
      notificar({ titulo: 'Chave revogada — parou de funcionar agora', tom: 'atencao' })
      await clienteQuery.invalidateQueries({ queryKey: CHAVE_API_INTEGRACOES })
    },
    onError: aoErro('Não deu para revogar'),
  })

  // ----- webhooks -----
  const [nomeWebhook, setNomeWebhook] = useState('')
  const [urlWebhook, setUrlWebhook] = useState('')
  const [segredoWebhook, setSegredoWebhook] = useState('')
  const [eventosEscolhidos, setEventosEscolhidos] = useState<string[]>([
    'card_criado',
    'movimentacao_setor',
  ])

  const criarWebhookMutacao = useMutation({
    mutationFn: () =>
      criarWebhook({
        nome: nomeWebhook,
        url: urlWebhook,
        eventos: eventosEscolhidos,
        segredo: segredoWebhook || undefined,
        criadoPor: perfil!.id,
      }),
    onSuccess: async () => {
      notificar({ titulo: 'Webhook criado', tom: 'perfeito' })
      setNomeWebhook('')
      setUrlWebhook('')
      setSegredoWebhook('')
      await clienteQuery.invalidateQueries({ queryKey: CHAVE_API_INTEGRACOES })
    },
    onError: aoErro('Não deu para criar o webhook'),
  })
  const alternarMutacao = useMutation({
    mutationFn: (parametros: { id: number; ativo: boolean }) =>
      alternarWebhook(parametros.id, parametros.ativo),
    onSuccess: () => clienteQuery.invalidateQueries({ queryKey: CHAVE_API_INTEGRACOES }),
    onError: aoErro('Não deu para atualizar'),
  })

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoDaTela
        titulo="API e integrações"
        rotuloAjuda="Sobre a API e as integrações"
        ajuda={
          <>
            A porta de integrações da plataforma: chaves de acesso e webhooks de saída. O guia com
            exemplos está em <code className="text-texto">docs/api.md</code> no repositório.
          </>
        }
      />

      {/* ---------------- API nova do Tiny da fábrica (SESSAO-33 · D-142) ---------------- */}
      {pode(perfil, 'super.tiny') && (
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-base">
            <Factory aria-hidden className="size-5 text-texto-suave" />
            API nova do Tiny da fábrica
          </h2>
          <div className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
            <p className="max-w-2xl text-sm text-texto-suave">
              A API nova do Tiny traz o que a antiga não dá: depósitos, pedidos de compra, marcas,
              categorias financeiras e a produção de cada fabricado. Toque no botão, entre no Tiny
              com o usuário da fábrica e permita o acesso — você volta para cá. Depois disso o
              acesso se renova sozinho; se algum dia ele cair, chega um aviso no sino. Se o Tiny
              pedir, o aplicativo da fábrica precisa estar criado lá antes.
            </p>
            <div>
              <Botao
                variante="primaria"
                icone={<Factory aria-hidden />}
                carregando={ligarApiNova.isPending}
                onClick={() => ligarApiNova.mutate()}
              >
                Ligar a API nova da fábrica
              </Botao>
            </div>
          </div>
        </section>
      )}

      {/* ---------------- Chaves ---------------- */}
      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base">
          <KeyRound aria-hidden className="size-5 text-texto-suave" />
          Chaves de API
        </h2>

        {chaveRecemCriada && (
          <div className="flex flex-col gap-2 rounded-dm-lg border-2 border-acao-ativa bg-superficie p-4">
            <p className="text-sm font-medium text-texto">
              Copie AGORA — esta chave não aparece de novo:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-dm bg-superficie-sutil px-3 py-2 text-sm break-all text-texto">
                {chaveRecemCriada}
              </code>
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<Copy />}
                onClick={() => {
                  void navigator.clipboard.writeText(chaveRecemCriada)
                  notificar({ titulo: 'Chave copiada', tom: 'perfeito' })
                }}
              >
                Copiar
              </Botao>
              <Botao variante="fantasma" tamanho="sm" onClick={() => setChaveRecemCriada(null)}>
                Já guardei
              </Botao>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Campo
            rotulo="Nome da chave"
            placeholder="ex.: n8n produção"
            value={nomeChave}
            onChange={(e) => setNomeChave(e.target.value)}
          />
          <Selecao
            rotulo="Escopo"
            opcoes={[
              { valor: 'escrita', rotulo: 'Leitura e escrita' },
              { valor: 'leitura', rotulo: 'Só leitura' },
              // SESSAO-88: a chave do FACTORY (só manda e consulta modelos)
              { valor: 'modelos', rotulo: 'Só modelos (FACTORY)' },
            ]}
            valor={escopoChave}
            aoMudar={(v) => setEscopoChave(v as EscopoChave)}
          />
          <div className="flex items-end">
            <Botao
              icone={<Plus />}
              disabled={!nomeChave.trim()}
              carregando={criarChaveMutacao.isPending}
              onClick={() => criarChaveMutacao.mutate()}
            >
              Gerar chave
            </Botao>
          </div>
        </div>

        <Tabela
          legenda="Chaves de API cadastradas"
          colunas={[
            { chave: 'nome', cabecalho: 'Nome', celula: (c) => c.nome },
            {
              chave: 'prefixo',
              cabecalho: 'Prefixo',
              celula: (c) => <code className="text-sm tabular-nums">{c.prefixo}…</code>,
            },
            {
              chave: 'escopo',
              cabecalho: 'Escopo',
              celula: (c) => ROTULO_ESCOPO[c.escopo],
            },
            {
              chave: 'uso',
              cabecalho: 'Último uso',
              celula: (c) => <span className="tabular-nums">{quando(c.ultimo_uso_em)}</span>,
              ocultarNoCelular: true,
            },
            {
              chave: 'estado',
              cabecalho: 'Estado',
              celula: (c) =>
                c.revogada_em ? (
                  <span className="text-sm font-medium text-danificado-texto">
                    revogada {quando(c.revogada_em)}
                  </span>
                ) : (
                  <span className="text-sm font-medium text-perfeito-texto">ativa</span>
                ),
            },
            {
              chave: 'acoes',
              cabecalho: '',
              alinhamento: 'direita',
              celula: (c) =>
                c.revogada_em ? null : (
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    icone={<XCircle />}
                    carregando={revogarMutacao.isPending}
                    onClick={() => revogarMutacao.mutate(c.id)}
                  >
                    Revogar
                  </Botao>
                ),
            },
          ]}
          dados={chaves}
          chaveDe={(c) => c.id}
          tituloCelular={(c) => c.nome}
          vazio="Nenhuma chave ainda — gere a primeira acima."
        />
      </section>

      {/* ---------------- Webhooks ---------------- */}
      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base">
          <WebhookIcon aria-hidden className="size-5 text-texto-suave" />
          Webhooks de saída
        </h2>
        <p className="text-sm text-texto-suave">
          Quando um evento assinado acontece, a plataforma faz um POST na URL — é assim que o n8n
          (ou qualquer sistema) reage ao que acontece aqui. A fila tenta até 5 vezes, a cada minuto.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Campo
            rotulo="Nome"
            placeholder="ex.: n8n — avisos"
            value={nomeWebhook}
            onChange={(e) => setNomeWebhook(e.target.value)}
          />
          <Campo
            rotulo="URL de destino"
            placeholder="https://…"
            value={urlWebhook}
            onChange={(e) => setUrlWebhook(e.target.value)}
          />
          <Campo
            rotulo="Segredo (opcional)"
            ajuda="Se preenchido, o POST leva a assinatura HMAC no header X-Assinatura."
            value={segredoWebhook}
            onChange={(e) => setSegredoWebhook(e.target.value)}
          />
        </div>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1 w-full text-sm font-medium text-texto">Eventos assinados</legend>
          {EVENTOS_WEBHOOK.map((evento) => (
            <button
              key={evento}
              type="button"
              role="checkbox"
              aria-checked={eventosEscolhidos.includes(evento)}
              onClick={() =>
                setEventosEscolhidos((atuais) =>
                  atuais.includes(evento)
                    ? atuais.filter((e) => e !== evento)
                    : [...atuais, evento],
                )
              }
              className={cn(
                'min-h-toque-md rounded-dm border px-3 text-sm font-medium transition-colors',
                eventosEscolhidos.includes(evento)
                  ? 'border-acao-ativa bg-acao text-acao-texto'
                  : 'border-borda-forte bg-superficie text-texto-suave',
              )}
            >
              {evento}
            </button>
          ))}
        </fieldset>

        <div>
          <Botao
            icone={<Plus />}
            disabled={
              !nomeWebhook.trim() ||
              !/^https?:\/\//.test(urlWebhook) ||
              eventosEscolhidos.length === 0
            }
            carregando={criarWebhookMutacao.isPending}
            onClick={() => criarWebhookMutacao.mutate()}
          >
            Criar webhook
          </Botao>
        </div>

        <Tabela
          legenda="Webhooks cadastrados"
          colunas={[
            { chave: 'nome', cabecalho: 'Nome', celula: (w) => w.nome },
            {
              chave: 'url',
              cabecalho: 'URL',
              celula: (w) => <span className="break-all text-sm">{w.url}</span>,
            },
            {
              chave: 'eventos',
              cabecalho: 'Eventos',
              celula: (w) => <span className="text-xs">{w.eventos.join(', ')}</span>,
              ocultarNoCelular: true,
            },
            {
              chave: 'ativo',
              cabecalho: 'Estado',
              celula: (w) => (
                <Botao
                  variante={w.ativo ? 'secundaria' : 'fantasma'}
                  tamanho="sm"
                  onClick={() => alternarMutacao.mutate({ id: w.id, ativo: !w.ativo })}
                >
                  {w.ativo ? 'ativo — desativar' : 'inativo — ativar'}
                </Botao>
              ),
            },
          ]}
          dados={webhooks}
          chaveDe={(w) => w.id}
          tituloCelular={(w) => w.nome}
          vazio="Nenhum webhook ainda."
        />

        {entregas.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base">Últimas entregas da fila</h3>
              <Botao
                tamanho="sm"
                variante="secundaria"
                icone={<RefreshCw />}
                onClick={() =>
                  void clienteQuery.invalidateQueries({ queryKey: CHAVE_API_INTEGRACOES })
                }
              >
                Atualizar
              </Botao>
            </div>
            <ul className="flex flex-col gap-1.5">
              {entregas.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center gap-2 rounded-dm border border-borda px-3 py-2 text-sm"
                >
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      e.situacao === 'enviada' && 'bg-perfeito-fundo text-perfeito-texto',
                      e.situacao === 'pendente' && 'bg-superficie-sutil text-texto-suave',
                      e.situacao === 'falha' && 'bg-danificado-fundo text-danificado-texto',
                    )}
                  >
                    {e.situacao}
                  </span>
                  <span className="text-texto-suave tabular-nums">{quando(e.criada_em)}</span>
                  <span className="text-xs text-texto-fraco tabular-nums">
                    tentativas: {e.tentativas}
                  </span>
                  {e.ultimo_erro && (
                    <span className="text-xs text-danificado-texto">· {e.ultimo_erro}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}
