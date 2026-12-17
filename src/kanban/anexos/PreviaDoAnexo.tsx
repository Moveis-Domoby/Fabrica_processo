import { useState } from 'react'
import { Expand, FileText, Image as IconeCapa, ImageOff, Mic } from 'lucide-react'
import { cn } from '@/lib/cn'
import { borradaDe, rotuloDoTipo } from './previa'
import type { TipoDePrevia } from './previa'
import { tentarAnexoDeNovo, useLinkDoAnexo } from './links'

/**
 * A prévia de um anexo dentro de uma caixa de tamanho FIXO (quem chama dá a
 * altura — a tela não pula): a imagem inteira, sem cortar o desenho, sobre a
 * cor média; até o link chegar, a prévia borrada. Sem prévia (Word, HEIC, PDF
 * antigo), o quadro do arquivo: ícone, tipo grande e nome.
 *
 * SESSAO-73b: com `destaque`, a prévia reage a quem a aponta — escurece de
 * leve, mostra no canto o ícone do que o clique faz e a imagem cresce um
 * pouquinho dentro da própria caixa. Quem reage é o botão em volta, que leva a
 * classe `GATILHO_DA_PREVIA` (o mesmo padrão na capa do quadro, na faixa da
 * janela, nas miniaturas dos anexos e em "trocar a capa"). O `hover:` do
 * Tailwind 4 só vale com mouse (`@media (hover: hover)`): no toque nada fica
 * preso; o teclado (`focus-visible`) ganha o mesmo destaque; com movimento
 * reduzido a imagem não cresce.
 */
export const GATILHO_DA_PREVIA = 'group/previa cursor-pointer'

/** O que o clique faz: abrir o arquivo (ampliar) ou escolhê-lo como capa. */
export type DestaqueDaPrevia = 'abrir' | 'escolher'

const CRESCE =
  'transition-transform duration-150 motion-safe:group-hover/previa:scale-[1.03] motion-safe:group-focus-visible/previa:scale-[1.03]'

function VeuDoDestaque({ destaque }: { destaque: DestaqueDaPrevia }) {
  const Icone = destaque === 'escolher' ? IconeCapa : Expand
  return (
    <span
      aria-hidden
      data-veu-da-previa
      className="pointer-events-none absolute inset-0 bg-transparent transition-colors duration-150 group-hover/previa:bg-grafite-950/25 group-focus-visible/previa:bg-grafite-950/25"
    >
      <span className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-grafite-950/60 text-white opacity-0 transition-opacity duration-150 group-hover/previa:opacity-100 group-focus-visible/previa:opacity-100">
        <Icone className="size-4" />
      </span>
    </span>
  )
}
export function PreviaDoAnexo({
  previa,
  caminho,
  nome,
  thumbhash,
  comNome = true,
  className,
  destaque,
}: {
  previa: TipoDePrevia
  /** A miniatura (ou o original da imagem); nulo = quadro do arquivo. */
  caminho: string | null
  nome: string
  thumbhash?: string | null
  /** O nome no quadro do arquivo (a grade já o escreve embaixo). */
  comNome?: boolean
  className?: string
  /** O destaque de quem aponta (o botão em volta leva `GATILHO_DA_PREVIA`). */
  destaque?: DestaqueDaPrevia
}) {
  const { url, falhou } = useLinkDoAnexo(caminho)
  // O quadro do galpão fica aberto o dia todo e o link vale 1 h: a imagem que já
  // está na tela continua com o link dela (nada de pedir de novo a cada hora).
  const [guardado, setGuardado] = useState<{ caminho: string; url: string } | null>(null)
  if (caminho && url && (guardado?.caminho !== caminho || guardado.url !== url)) setGuardado({ caminho, url })
  const fonte = guardado?.caminho === caminho ? guardado?.url : null
  const [carregada, setCarregada] = useState<string | null>(null)
  const [erros, setErros] = useState(0)
  const borrada = borradaDe(thumbhash)

  if (!caminho || falhou || erros > 1) {
    const Icone = previa === 'audio' ? Mic : caminho ? ImageOff : FileText
    return (
      <span
        data-destaque={destaque}
        className={cn(
          'relative flex flex-col items-center justify-center gap-0.5 overflow-hidden bg-superficie-sutil px-3 text-center text-texto-suave',
          className,
        )}
      >
        <Icone aria-hidden className="size-6 shrink-0" />
        <span className="text-xl leading-tight font-bold tracking-wide text-texto">{rotuloDoTipo(nome, previa)}</span>
        {comNome && <span className="w-full truncate text-xs">{nome}</span>}
        {destaque && <VeuDoDestaque destaque={destaque} />}
      </span>
    )
  }
  return (
    <span
      data-destaque={destaque}
      className={cn('relative block overflow-hidden bg-superficie-sutil', className)}
      style={borrada ? { backgroundColor: borrada.cor } : undefined}
    >
      {/* a borrada sai quando a imagem chega (a proporção dela é arredondada: sobraria uma franja) */}
      {borrada && (!fonte || carregada !== fonte) && (
        <img
          src={borrada.url}
          alt=""
          draggable={false}
          className={cn('pointer-events-none absolute inset-0 size-full object-contain', destaque && CRESCE)}
        />
      )}
      {fonte && (
        <img
          src={fonte}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setCarregada(fonte)}
          onError={() => {
            setErros((n) => n + 1)
            if (erros === 0) tentarAnexoDeNovo(caminho)
          }}
          // sem eventos: o arrasto e o toque são de quem está em volta (nada de
          // arrastar a imagem do navegador nem do menu de segurar o dedo)
          className={cn('pointer-events-none absolute inset-0 size-full object-contain', destaque && CRESCE)}
        />
      )}
      {destaque && <VeuDoDestaque destaque={destaque} />}
    </span>
  )
}
