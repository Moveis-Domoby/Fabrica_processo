import type { ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { useLinkFigurinha } from './links'

/**
 * SESSAO-68: a imagem de uma figurinha do armário privado. Enquanto o link
 * assinado não chega, o MESMO espaço fica reservado (nada pula); se não deu,
 * um quadro tracejado no lugar.
 */
export function ImagemFigurinha({
  sha256,
  className,
  alt = '',
  onError,
  ...resto
}: { sha256: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  const { url, falhou } = useLinkFigurinha(sha256)
  if (!url) {
    return (
      <span
        aria-hidden={alt === '' ? true : undefined}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn(
          'inline-block rounded-dm',
          falhou ? 'border border-dashed border-borda' : 'bg-superficie-sutil motion-safe:animate-pulse',
          className,
        )}
      />
    )
  }
  return <img src={url} alt={alt} onError={onError} className={className} {...resto} />
}
