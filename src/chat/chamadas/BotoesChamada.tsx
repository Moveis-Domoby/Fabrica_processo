import { Phone, Video } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useChamadas } from './contexto'
import { podeLigarNaConversa } from './regras'
import type { ConversaParaLigar } from './tipos'

/**
 * Os botões 📞 e 🎥 do cabeçalho da conversa (SESSAO-63) — o ponto de
 * encaixe no painel da conversa é UMA linha. Particular e grupo; nos avisos,
 * nada (a regra mora em `podeLigarNaConversa`). Grupo com chamada viva
 * anunciada pelo canal pessoal: "Entrar" no lugar dos dois.
 *
 * ↩️ SESSAO-68 (o dono, 02/12): começar segue o `pode_ligar` que o banco
 * manda (a chave "Chamadas" da empresa, a configuração do grupo — todos · só
 * administradores · desligadas — e o tablet); com as chamadas do grupo
 * desligadas, nem o "Entrar" aparece. Sem o provedor (chave da empresa
 * desligada), nada aparece.
 */
export function BotoesChamada({
  conversa,
  compacto = false,
  podeComecar = true,
}: {
  conversa: ConversaParaLigar | null
  compacto?: boolean
  /** Falso = só o "Entrar" na chamada viva aparece (SESSAO-68: o pode_ligar do banco). */
  podeComecar?: boolean
}) {
  const chamadas = useChamadas()
  if (!chamadas || !conversa || !podeLigarNaConversa(conversa.tipo)) return null
  if (conversa.tipo !== 'particular' && conversa.chamadas === 'desligadas') return null
  if (chamadas.souTablet) return null
  const comecaAqui = podeComecar && conversa.pode_ligar !== false
  const viva = chamadas.vivas.get(conversa.conversa_id)
  const naMesma = chamadas.chamada?.conversaId === conversa.conversa_id
  const botao = cn(
    'toque-seguro inline-flex h-toque-md shrink-0 items-center justify-center gap-1.5 rounded-dm text-texto-suave',
    'hover:bg-superficie-sutil focus-visible:outline-2 focus-visible:outline-foco disabled:opacity-50',
    compacto ? 'w-10' : 'w-toque-md',
  )

  // na particular, enquanto toca para mim, a janela "chamada entrando" já é o caminho:
  // os botões seguem 📞🎥 (e tocá-los atende, sem segundo pedido)
  const tocandoParaMim = chamadas.recebendo?.sinal.conversa_id === conversa.conversa_id
  if (viva && !chamadas.chamada && !(tocandoParaMim && conversa.tipo === 'particular')) {
    return (
      <button
        type="button"
        onClick={() => chamadas.entrarNaViva(conversa)}
        className="inline-flex h-toque-md shrink-0 items-center gap-1.5 rounded-full border border-perfeito-borda bg-perfeito-fundo px-3 text-sm font-semibold text-perfeito-texto hover:brightness-110 focus-visible:outline-2 focus-visible:outline-foco"
      >
        {viva.video ? <Video aria-hidden className="size-4" /> : <Phone aria-hidden className="size-4" />}
        Entrar na chamada
      </button>
    )
  }

  const ocupado = !!chamadas.chamada && !naMesma
  if (!comecaAqui && !naMesma) return null
  return (
    <>
      <button
        type="button"
        className={botao}
        disabled={naMesma}
        aria-label="Ligar (chamada de voz)"
        title={ocupado ? 'Você já está numa chamada' : 'Chamada de voz'}
        onClick={() => chamadas.ligar(conversa, false)}
      >
        <Phone aria-hidden className="size-5" />
      </button>
      <button
        type="button"
        className={botao}
        disabled={naMesma}
        aria-label="Chamada de vídeo"
        title={ocupado ? 'Você já está numa chamada' : 'Chamada de vídeo'}
        onClick={() => chamadas.ligar(conversa, true)}
      >
        <Video aria-hidden className="size-5" />
      </button>
    </>
  )
}
