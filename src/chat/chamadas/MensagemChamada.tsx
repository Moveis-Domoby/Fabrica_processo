import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { PropsCorpo } from '../mensagem/porTipo'
import { useContextoConversa } from '../grupos/contextoConversa'
import { useContext } from 'react'
import { QueryClientContext } from '@tanstack/react-query'
import { chaveConversas } from '../consultas'
import { acharConversa } from '../cache'
import type { CacheConversas } from '../cache'
import { useChamadas } from './contexto'
import { textoDaChamada } from './regras'
import type { RespostaParticipante, SituacaoChamada } from './tipos'

/**
 * A CHAMADA na linha do tempo (SESSAO-66 — a junção liga o tipo `chamada`).
 * O banco grava UMA mensagem quando a chamada nasce e a atualiza quando ela
 * anda (os dados: situação e duração). O texto sai de `textoDaChamada` (a
 * frente das chamadas), do ponto de vista de quem lê: "📞 Chamada de voz ·
 * 4 min", "📹 Chamada perdida", "Chamada de voz em andamento".
 *
 * Ação: "Entrar" enquanto a chamada está viva; "Ligar de volta" depois.
 * Fora da conversa (favoritas, testes) ou sem o provedor das chamadas: só o
 * texto (nenhum botão sem efeito).
 */
export function MensagemChamada({ mensagem, minha }: PropsCorpo) {
  const conversa = useContextoConversa()
  const chamadas = useChamadas()
  const d = (mensagem.dados ?? {}) as { chamada_id?: number; video?: boolean; situacao?: string; duracao_s?: number }
  const situacao = (d.situacao ?? 'encerrada') as SituacaoChamada
  const video = d.video === true
  const eu = chamadas?.eu ?? conversa?.eu ?? ''
  const liguei = mensagem.autor_id === eu
  const texto = textoDaChamada(
    {
      video,
      situacao,
      iniciada_por: mensagem.autor_id ?? '',
      duracao_s: typeof d.duracao_s === 'number' ? d.duracao_s : null,
      minha_resposta: (mensagem.minha_resposta ?? null) as RespostaParticipante | null,
    },
    eu,
  )
  const viva = situacao === 'tocando' || situacao === 'em_andamento'
  const perdida = !liguei && !viva && /perdida/.test(texto)
  const Icone = video ? Video : perdida ? PhoneMissed : liguei ? PhoneOutgoing : viva ? Phone : PhoneIncoming
  // o emoji do começo do texto vira o ícone (fica mais limpo na bolha)
  const rotulo = texto.replace(/^\p{Extended_Pictographic}️?\s*/u, '')

  // SESSAO-68: o que o banco disse desta conversa (lido do cache da lista —
  // zero leitura): "Ligar de volta" só se pode_ligar; "Entrar" some com as
  // chamadas do grupo desligadas
  const cliente = useContext(QueryClientContext)
  const resumo =
    cliente && conversa
      ? acharConversa(cliente.getQueryData<CacheConversas>(chaveConversas(eu)), conversa.conversaId)
      : undefined
  const regras = (resumo ?? {}) as { pode_ligar?: boolean; chamadas?: string }
  const podeLigarDeVolta = regras.pode_ligar !== false
  const podeEntrar = conversa?.tipo === 'particular' || regras.chamadas !== 'desligadas'

  const naChamada = chamadas?.chamada?.chamadaId === d.chamada_id || chamadas?.emEspera?.chamadaId === d.chamada_id
  const paraLigar =
    conversa && chamadas
      ? { conversa_id: conversa.conversaId, tipo: conversa.tipo, titulo: conversa.titulo ?? 'Chamada', foto_caminho: conversa.foto ?? null }
      : null

  return (
    <div className="flex min-w-48 items-center gap-2.5 py-0.5">
      <span
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-full',
          perdida ? 'bg-danificado-fundo text-danificado-texto' : minha ? 'bg-white/15 text-current' : 'bg-superficie-sutil text-texto-suave',
        )}
      >
        <Icone aria-hidden className="size-4" />
      </span>
      <span className={cn('min-w-0 flex-1 text-sm', perdida ? 'font-medium text-danificado-texto' : minha ? 'text-current' : 'text-texto')}>{rotulo}</span>
      {paraLigar && d.chamada_id && viva && !naChamada && podeEntrar && (
        <button
          type="button"
          onClick={() => chamadas!.entrarPorId(paraLigar, d.chamada_id!, video)}
          className="toque-seguro inline-flex min-h-toque-md items-center rounded-dm border border-perfeito-borda bg-perfeito-fundo px-3 text-sm font-semibold text-perfeito-texto hover:opacity-90"
        >
          Entrar
        </button>
      )}
      {paraLigar && !viva && podeLigarDeVolta && (
        <button
          type="button"
          onClick={() => chamadas!.ligar(paraLigar, video)}
          aria-label={video ? 'Ligar de volta com vídeo' : 'Ligar de volta'}
          className={cn(
            'toque-seguro inline-flex min-h-toque-md items-center rounded-dm px-2 text-sm font-medium',
            minha ? 'text-current underline underline-offset-2 hover:bg-white/10' : 'text-info-texto hover:bg-info-fundo',
          )}
        >
          Ligar de volta
        </button>
      )}
    </div>
  )
}
