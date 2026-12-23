import { memo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, BellOff, CheckCircle2, Clock, ExternalLink, MessageCircleWarning, Send, UserX } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { linkDaConversa } from '@/comercial/lib/disparo/interleads'
import { horaCurta } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import { definirSaiAs, horaDe, marcarNaoAvisar, textoDoSelo } from './api'
import type { RotaDoAviso, SeloDoAviso, TomDoSelo } from './api'
import { Pode } from '@/permissoes/Pode'

/**
 * SESSAO-80 · a mensagem da véspera na rota programada (tudo vem na MESMA
 * leitura de "Já programadas"; o canal "rotas" avisa quando muda):
 *   · o selo do pedido ("Aviso sai às 18h15", "Cliente confirmou entrega"…),
 *     com o atalho da conversa e o "Não avisar" (quem programa);
 *   · o "Sai às" de cada rota (a janela da mensagem começa nele);
 *   · na rota, os clientes que saíram por não confirmar e o aviso de que o
 *     "Sai às" mudou depois do envio.
 * Ícone + texto, nunca só a cor.
 */

const TOM: Record<TomDoSelo, string> = {
  bom: 'border-perfeito-borda bg-perfeito-fundo text-perfeito-texto',
  atencao: 'border-atencao-borda bg-atencao-fundo text-atencao-texto',
  perigo: 'border-danificado-borda bg-danificado-fundo text-danificado-texto',
  neutro: 'border-borda bg-superficie-sutil text-texto-suave',
}
const ICONE: Record<TomDoSelo, typeof Clock> = { bom: CheckCircle2, atencao: MessageCircleWarning, perigo: UserX, neutro: Send }

// SESSAO-86: o cartão urgente reaproveita o link da conversa
export const LinkConversa = ({ id, rotulo = 'Abrir conversa' }: { id: number; rotulo?: string }) => (
  <a
    href={linkDaConversa(id)}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-texto underline underline-offset-4"
  >
    <ExternalLink aria-hidden className="size-3.5" /> {rotulo}
  </a>
)

/** O selo da mensagem da véspera num pedido programado e o "Não avisar". */
export const SeloAvisoEntrega = memo(function SeloAvisoEntrega({
  cardId,
  aviso,
  naoAvisar,
  dia,
  hoje,
}: {
  cardId: number
  aviso?: SeloDoAviso | null
  naoAvisar?: boolean
  dia: string
  hoje: string
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const mudar = useMutation({
    mutationFn: (v: boolean) => marcarNaoAvisar(cardId, v),
    onSuccess: () => void clienteQuery.invalidateQueries({ queryKey: ['programadas'] }),
    onError: (e) => notificar({ titulo: 'Não deu certo', descricao: e.message, tom: 'danificado' }),
  })
  const selo = textoDoSelo(aviso)
  // o "Não avisar" só vale antes de sair (dia de amanhã em diante, sem aviso enviado)
  const podeMarcar = !!aviso && dia > hoje && (aviso.situacao === 'agendado' || aviso.situacao === 'pendente' || naoAvisar)
  if (!selo && !podeMarcar) return null
  const Icone = selo ? (naoAvisar ? BellOff : selo.tom === 'neutro' && aviso?.situacao !== 'enviado' ? Clock : ICONE[selo.tom]) : Clock
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {selo && (
        <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', TOM[selo.tom])}>
          <Icone aria-hidden className="size-3.5 shrink-0" />
          {selo.texto}
          {aviso?.respondido_em && aviso.situacao === 'enviado' && aviso.resposta && (
            <span className="font-normal tabular-nums"> · {horaDe(aviso.respondido_em)}</span>
          )}
        </span>
      )}
      {selo?.conversa && aviso?.resposta && <LinkConversa id={selo.conversa} />}
      {podeMarcar && (
        // SESSAO-76c: "Não avisar" é gesto de quem programa as entregas (a mesma pergunta da porta)
        <Pode permissao="rotas.programacao.programar">
          <Botao
            variante="fantasma"
            tamanho="sm"
            icone={naoAvisar ? <Send /> : <BellOff />}
            carregando={mudar.isPending}
            onClick={() => mudar.mutate(!naoAvisar)}
          >
            {naoAvisar ? 'Avisar o cliente' : 'Não avisar'}
          </Botao>
        </Pode>
      )}
    </span>
  )
})

/** O botão "Sai às 8h30" da rota (ao lado do "Equipe"). */
export function BotaoSaiAs({
  dia,
  caminhaoId,
  rota,
  rotaAviso,
  nomeDaRota,
}: {
  dia: string
  caminhaoId: number
  rota: number
  rotaAviso?: RotaDoAviso | null
  nomeDaRota: string
}) {
  const [aberto, setAberto] = useState(false)
  if (!rotaAviso) return null
  return (
    <>
      {/* SESSAO-76c: mudar a hora de saída é de quem programa; quem não pode só lê */}
      <Pode
        permissao="rotas.programacao.programar"
        senao={
          <span className="inline-flex items-center gap-1 text-sm text-texto-suave">
            <Clock aria-hidden className="size-4" />
            Sai às {horaCurta(rotaAviso.sai_as)}
          </span>
        }
      >
        <Botao
          variante="secundaria"
          tamanho="sm"
          icone={<Clock />}
          aria-label={`Sai às ${horaCurta(rotaAviso.sai_as)} — mudar o horário de saída da ${nomeDaRota}`}
          onClick={() => setAberto(true)}
        >
          Sai às {horaCurta(rotaAviso.sai_as)}
        </Botao>
      </Pode>
      {aberto && (
        <ModalSaiAs dia={dia} caminhaoId={caminhaoId} rota={rota} rotaAviso={rotaAviso} nomeDaRota={nomeDaRota} aoFechar={() => setAberto(false)} />
      )}
    </>
  )
}

function ModalSaiAs({
  dia,
  caminhaoId,
  rota,
  rotaAviso,
  nomeDaRota,
  aoFechar,
}: {
  dia: string
  caminhaoId: number
  rota: number
  rotaAviso: RotaDoAviso
  nomeDaRota: string
  aoFechar: () => void
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [hora, setHora] = useState(rotaAviso.sai_as)
  const salvar = useMutation({
    mutationFn: (v: string | null) => definirSaiAs(dia, caminhaoId, rota, v),
    onSuccess: () => {
      void clienteQuery.invalidateQueries({ queryKey: ['programadas'] })
      notificar({ titulo: 'Horário de saída salvo', tom: 'perfeito' })
      aoFechar()
    },
    onError: (e) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })
  return (
    <Modal
      aberto
      aoFechar={(a) => !a && !salvar.isPending && aoFechar()}
      titulo={`Horário de saída · ${nomeDaRota}`}
      descricao="A janela de chegada da mensagem da véspera começa neste horário."
      rodape={
        <>
          {rotaAviso.sai_as_definido && (
            <Botao variante="fantasma" tamanho="lg" disabled={salvar.isPending} onClick={() => salvar.mutate(null)}>
              Voltar ao padrão
            </Botao>
          )}
          <Botao variante="secundaria" tamanho="lg" disabled={salvar.isPending} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="lg" carregando={salvar.isPending} disabled={!hora} onClick={() => salvar.mutate(hora)}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Campo rotulo="Sai às" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
        {rotaAviso.enviada && (
          <p className="flex items-start gap-2 text-sm text-atencao-texto">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            Os clientes desta rota já receberam a janela de {horaCurta(rotaAviso.enviada.inicio)} às{' '}
            {horaCurta(rotaAviso.enviada.fim)}. Mudar agora não manda mensagem nova.
          </p>
        )}
      </div>
    </Modal>
  )
}

/** Na rota: o "Sai às" que mudou depois do envio e os clientes que saíram por não confirmar. */
export function AvisosDaRota({ rotaAviso }: { rotaAviso?: RotaDoAviso | null }) {
  if (!rotaAviso) return null
  const enviada = rotaAviso.enviada
  const mudouDepois = enviada && (enviada.inicio !== rotaAviso.janela_inicio || enviada.fim !== rotaAviso.janela_fim)
  const removidos = rotaAviso.removidos ?? []
  if (!mudouDepois && !removidos.length) return null
  return (
    <div className="flex flex-col gap-2">
      {mudouDepois && (
        <p className="flex items-start gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
          Os clientes desta rota já receberam a janela antiga ({horaCurta(enviada!.inicio)} às {horaCurta(enviada!.fim)}).
        </p>
      )}
      {removidos.map((r) => (
        <div
          key={`${r.numeros.join('-')}-${r.respondido_em}`}
          role="status"
          className="flex flex-col gap-1 rounded-dm border border-danificado-borda bg-danificado-fundo px-3 py-2 text-sm text-danificado-texto"
        >
          <span className="flex items-start gap-2 font-medium">
            <UserX aria-hidden className="mt-0.5 size-4 shrink-0" />
            Cliente removido da rota por falar que não confirma a rota, entenda com ele o motivo
          </span>
          <span className="pl-6 text-texto">
            {r.cliente_nome || 'Cliente'} · pedido {r.numeros.join(', ')} · respondeu às {horaDe(r.respondido_em)}
          </span>
          {r.conversa_id && (
            <span className="pl-6">
              <LinkConversa id={r.conversa_id} rotulo="Abrir a conversa na Interleads" />
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/** No cartão de "Programar": o cliente saiu da rota por não confirmar. */
export function SeloClienteRemovido({
  aviso,
}: {
  aviso?: { dia: string; respondido_em?: string; conversa_id?: number } | null
}) {
  if (!aviso) return null
  const dia = aviso.dia.split('-').reverse().slice(0, 2).join('/')
  return (
    <span className="flex max-w-full flex-col gap-0.5 rounded-dm border border-danificado-borda bg-danificado-fundo px-2 py-1 text-xs font-medium text-danificado-texto">
      <span className="flex items-start gap-1">
        <UserX aria-hidden className="mt-px size-3.5 shrink-0" />
        <span className="min-w-0 break-words">
          Cliente removido da rota de {dia} por falar que não confirma a rota, entenda com ele o motivo
          {aviso.respondido_em ? ` (respondeu às ${horaDe(aviso.respondido_em)})` : ''}
        </span>
      </span>
      {aviso.conversa_id && <LinkConversa id={aviso.conversa_id} />}
    </span>
  )
}
