import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, MessageCircle, MinusCircle } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ModalConfirmacao } from '@/comercial/components/ModalConfirmacao'
import { buscarEstado, desligarRespostas, ligarRespostas } from '@/comercial/lib/disparo/interleads'
import type { EstadoInterleads } from '@/comercial/lib/disparo/interleads'
import { Pode } from '@/permissoes/Pode'

const CHAVE = ['interleads-estado']

type Tom = 'bom' | 'atencao' | 'neutro'

function situacaoDaChave(e: EstadoInterleads): { tom: Tom; texto: string } {
  if (e.chave_ok) return { tom: 'bom', texto: 'Cadastrada e funcionando' }
  if (!e.chave) return { tom: 'atencao', texto: 'Falta cadastrar a chave no Supabase' }
  if (e.chave_problema === 'chave_recusada') return { tom: 'atencao', texto: 'A Interleads recusou a chave' }
  if (e.chave_problema === 'nao_encontrado')
    return { tom: 'atencao', texto: 'A chave não enxerga a caixa do WhatsApp oficial' }
  return { tom: 'atencao', texto: 'Cadastrada, mas a Interleads não respondeu agora' }
}

function desde(iso: string | null) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Configurações → Interleads (SESSAO-77, só admin): a chave que o disparo usa
 * (só o estado dela: a chave nunca chega ao navegador) e o retorno das respostas
 * dos clientes. Uma leitura ao abrir; cada clique vai para a trilha de atividade.
 */
export function ConfigInterleads() {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [confirmar, setConfirmar] = useState<'ligar' | 'desligar' | null>(null)
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: CHAVE,
    queryFn: buscarEstado,
    retry: false,
  })

  const mudar = useMutation({
    mutationFn: (gesto: 'ligar' | 'desligar') => (gesto === 'ligar' ? ligarRespostas() : desligarRespostas()),
    onSuccess: (novo, gesto) => {
      clienteQuery.setQueryData(CHAVE, novo)
      notificar({ titulo: gesto === 'ligar' ? 'Respostas ligadas' : 'Respostas desligadas', tom: 'perfeito' })
    },
    onError: (e) => notificar({ titulo: 'Não deu certo', descricao: e.message, tom: 'danificado' }),
    onSettled: () => setConfirmar(null),
  })

  const ligadas = data?.respostas_ligadas ?? false
  const chave = data && situacaoDaChave(data)

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Interleads"
        icone={<MessageCircle />}
        rotuloAjuda="Sobre a Interleads"
        ajuda="As listas de disparo do Comercial saem pelo WhatsApp oficial, pela Interleads. Aqui se vê se a ligação está funcionando e se liga o retorno das respostas dos clientes."
      />

      {isPending && (
        <p role="status" className="text-sm text-texto-suave">
          Conferindo a ligação com a Interleads…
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

      {data && chave && (
        <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-2">
          <section className="flex flex-col gap-3 rounded-dm border border-borda bg-superficie p-4 sm:p-5">
            <h2 className="font-semibold text-texto">Chave da Interleads</h2>
            <Situacao {...chave} />
            <p className="text-sm text-texto-suave">
              A chave fica guardada no Supabase e nunca aparece aqui. Sem ela, nenhum disparo sai.
            </p>
            {!data.chave_ok && (
              <div>
                <Botao variante="secundaria" carregando={isFetching} onClick={() => void refetch()}>
                  Conferir de novo
                </Botao>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-dm border border-borda bg-superficie p-4 sm:p-5">
            <h2 className="font-semibold text-texto">Respostas dos clientes</h2>
            <Situacao
              tom={ligadas ? 'bom' : 'neutro'}
              texto={ligadas ? `Ligadas desde ${desde(data.ligado_em)}` : 'Desligadas'}
            />
            <p className="text-sm text-texto-suave">
              Ligadas: quando o cliente responde a um disparo, ele passa para “Em Negociação” na lista e a conversa vai para
              quem foi escolhido. Desligadas: os disparos saem, mas quem responde continua como “Aguardando resposta”.
            </p>
            {/* SESSAO-75: ligar e desligar pedem a permissão própria (o servidor confere de novo) */}
            <Pode permissao="configuracoes.interleads.ligar">
            <div className="flex flex-wrap gap-2">
              {ligadas ? (
                <Botao variante="secundaria" onClick={() => setConfirmar('desligar')}>
                  Desligar respostas
                </Botao>
              ) : (
                <Botao disabled={!data.chave_ok} onClick={() => setConfirmar('ligar')}>
                  Ligar respostas
                </Botao>
              )}
            </div>
            </Pode>
            {!ligadas && !data.chave_ok && (
              <p className="text-sm text-texto-suave">Para ligar, a chave precisa estar funcionando.</p>
            )}
          </section>
        </div>
      )}

      <ModalConfirmacao
        aberto={confirmar !== null}
        titulo={confirmar === 'desligar' ? 'Desligar as respostas?' : 'Ligar as respostas?'}
        descricao={
          confirmar === 'desligar'
            ? 'A Interleads para de avisar a plataforma. Quem responder a um disparo não será mais marcado, e a conversa não vai para ninguém sozinha.'
            : 'A Interleads passa a avisar a plataforma quando um cliente responde. Nenhuma mensagem é enviada, e as outras ligações da Interleads não mudam.'
        }
        rotuloConfirmar={confirmar === 'desligar' ? 'Desligar respostas' : 'Ligar respostas'}
        perigo={confirmar === 'desligar'}
        carregando={mudar.isPending}
        aoConfirmar={() => confirmar && mudar.mutate(confirmar)}
        aoCancelar={() => setConfirmar(null)}
      />
    </div>
  )
}

function Situacao({ tom, texto }: { tom: Tom; texto: string }) {
  const Icone = tom === 'bom' ? CheckCircle2 : tom === 'atencao' ? AlertTriangle : MinusCircle
  const cor = tom === 'bom' ? 'text-perfeito-texto' : tom === 'atencao' ? 'text-atencao-texto' : 'text-texto-suave'
  return (
    <p className={`flex items-center gap-2 font-medium ${cor}`}>
      <Icone aria-hidden className="size-5 shrink-0" />
      {texto}
    </p>
  )
}
