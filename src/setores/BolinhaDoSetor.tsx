import { cn } from '@/lib/cn'
import { corCss } from './corDoSetor'

/**
 * SESSAO-100: a bolinha da cor de referência do setor (14 px por padrão). O
 * contorno fino (`--dm-setor-contorno`, a cor do texto do tema) garante o
 * contraste de 3:1 em todos os temas. Sem cor: a bolinha vazada. Só a marca —
 * quem usa põe o nome junto (M-12: nunca só por cor).
 */
export function BolinhaDoSetor({
  cor,
  tamanho = 14,
  className,
}: {
  cor: string | null | undefined
  tamanho?: number
  className?: string
}) {
  const fundo = corCss(cor)
  return (
    <span
      aria-hidden
      className={cn('inline-block shrink-0 rounded-full', className)}
      style={{
        width: tamanho,
        height: tamanho,
        background: fundo ?? 'transparent',
        border: `1.5px ${fundo ? 'solid' : 'dashed'} var(--dm-setor-contorno)`,
      }}
    />
  )
}
