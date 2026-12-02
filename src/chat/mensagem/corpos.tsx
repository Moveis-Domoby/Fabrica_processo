import { Cake, CircleAlert, Info, Pin, SquareArrowOutUpRight } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import { horaDaMensagem } from '../formato'
import type { PropsCorpo } from './porTipo'
import { TextoFormatado } from './formatacao'
import { soEmojis } from '../emojis/soEmojis'

const TAMANHO_DO_EMOJI_SOZINHO = ['', 'text-5xl', 'text-4xl', 'text-3xl'] as const

/** Os desenhos da fundação (SESSAO-60): texto, sistema, aniversário, menção e o aviso do tipo sem desenho. O registro é porTipo.ts. */

/**
 * SESSAO-68 (o dono, 02/12: "apagar uma mensagem de fato delete ela da
 * existência"): a marca que fica no lugar de QUALQUER mensagem apagada — sem
 * conteúdo nenhum, para todos (nem o admin vê o texto: ele não existe mais).
 */
export function MensagemApagada() {
  return (
    <p className="text-sm italic opacity-75">
      <span aria-hidden>🚫 </span>Mensagem apagada
    </p>
  )
}

export function MensagemTexto({ mensagem }: PropsCorpo) {
  if (mensagem.apagada_em) return <MensagemApagada />
  // SESSAO-62: só 1 a 3 emojis = grande (1 maior, 3 menor), como no WhatsApp
  const emojis = mensagem.resposta ? 0 : soEmojis(mensagem.texto)
  if (emojis > 0) {
    return (
      <p className={cn('emoji-nativo leading-tight', TAMANHO_DO_EMOJI_SOZINHO[emojis])} aria-label={mensagem.texto ?? ''}>
        {mensagem.texto?.trim()}
      </p>
    )
  }
  return (
    <div className="text-sm">
      <TextoFormatado texto={mensagem.texto ?? ''} />
    </div>
  )
}

/** "Fulano adicionou Beltrano", "Chamada perdida"… — no centro, discreto. */
export function MensagemSistema({ mensagem }: PropsCorpo) {
  return (
    <p className="my-1 flex max-w-[92%] items-center gap-1.5 self-center rounded-full bg-superficie-sutil px-3 py-1 text-center text-xs text-texto-suave">
      <Info aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 break-words">{mensagem.texto}</span>
      <span className="shrink-0 text-texto-fraco tabular-nums">· {horaDaMensagem(mensagem.criada_em)}</span>
    </p>
  )
}

export function MensagemAniversario({ mensagem }: PropsCorpo) {
  return (
    <div className="my-1 flex max-w-[92%] items-start gap-2 self-center rounded-dm-lg border-2 border-acao-ativa bg-superficie px-3 py-2">
      <Cake aria-hidden className="mt-0.5 size-5 shrink-0 text-texto" />
      <div className="min-w-0">
        <p className="whitespace-pre-wrap break-words text-sm text-texto">{mensagem.texto}</p>
        <p className="mt-0.5 text-xs text-texto-fraco">Sistema · {horaDaMensagem(mensagem.criada_em)}</p>
      </div>
    </div>
  )
}

/** SESSAO-31 (§3): o cartão "mencionou você no card" — com o card para abrir. */
export function MensagemMencao({ mensagem }: PropsCorpo) {
  const abrirCard = useAbrirCard()
  const apagada = Boolean(mensagem.apagada_em)
  return (
    <div className="my-1 flex max-w-[92%] flex-col gap-1.5 self-center rounded-dm-lg border-2 border-acao-ativa bg-superficie px-3 py-2">
      <div className="flex items-start gap-2">
        <Pin aria-hidden className="mt-0.5 size-5 shrink-0 text-texto" />
        <div className="min-w-0">
          <p className="whitespace-pre-wrap break-words text-sm text-texto">
            <span className="font-semibold">{mensagem.autor_nome}</span>{' '}
            {apagada ? '🚫 Mensagem apagada' : mensagem.texto}
          </p>
          <p className="mt-0.5 text-xs text-texto-fraco">{horaDaMensagem(mensagem.criada_em)}</p>
        </div>
      </div>
      {mensagem.card_id && (
        <Botao
          tamanho="sm"
          variante="secundaria"
          icone={<SquareArrowOutUpRight />}
          className="self-start"
          onClick={() => abrirCard(mensagem.card_id!)}
        >
          Abrir card
        </Botao>
      )}
    </div>
  )
}

/** O tipo que esta versão ainda não desenha (a frente dona troca a linha dela). */
export function MensagemNaoSuportada() {
  return (
    <p className="flex items-center gap-1.5 text-sm italic opacity-80">
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      Esta mensagem precisa de uma versão mais nova da plataforma.
    </p>
  )
}

