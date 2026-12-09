import { useState } from 'react'
import { FileText, ImageOff, Mic } from 'lucide-react'
import { cn } from '@/lib/cn'
import { borradaDe, rotuloDoTipo } from './previa'
import type { TipoDePrevia } from './previa'
import { tentarAnexoDeNovo, useLinkDoAnexo } from './links'

/**
 * A prévia de um anexo dentro de uma caixa de tamanho FIXO (quem chama dá a
 * altura — a tela não pula): a imagem inteira, sem cortar o desenho, sobre a
 * cor média; até o link chegar, a prévia borrada. Sem prévia (Word, HEIC, PDF
 * antigo), o quadro do arquivo: ícone, tipo grande e nome.
 */
export function PreviaDoAnexo({
  previa,
  caminho,
  nome,
  thumbhash,
  comNome = true,
  className,
}: {
  previa: TipoDePrevia
  /** A miniatura (ou o original da imagem); nulo = quadro do arquivo. */
  caminho: string | null
  nome: string
  thumbhash?: string | null
  /** O nome no quadro do arquivo (a grade já o escreve embaixo). */
  comNome?: boolean
  className?: string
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
        className={cn(
          'flex flex-col items-center justify-center gap-0.5 overflow-hidden bg-superficie-sutil px-3 text-center text-texto-suave',
          className,
        )}
      >
        <Icone aria-hidden className="size-6 shrink-0" />
        <span className="text-xl leading-tight font-bold tracking-wide text-texto">{rotuloDoTipo(nome, previa)}</span>
        {comNome && <span className="w-full truncate text-xs">{nome}</span>}
      </span>
    )
  }
  return (
    <span
      className={cn('relative block overflow-hidden bg-superficie-sutil', className)}
      style={borrada ? { backgroundColor: borrada.cor } : undefined}
    >
      {/* a borrada sai quando a imagem chega (a proporção dela é arredondada: sobraria uma franja) */}
      {borrada && (!fonte || carregada !== fonte) && (
        <img src={borrada.url} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-contain" />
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
          className="pointer-events-none absolute inset-0 size-full object-contain"
        />
      )}
    </span>
  )
}
