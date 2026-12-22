import { CircleCheck, Clock, FilePen, OctagonX, Package, Replace } from 'lucide-react'
import { urlFotoProduto } from '@/logistica/api'
import { cn } from '@/lib/cn'
import { ROTULO_SITUACAO, type SituacaoVersao } from '../api'

/** A situação sempre com ícone e texto (estado nunca só por cor). */
export function SituacaoDoModelo({ situacao, tamanho = 'sm' }: { situacao: SituacaoVersao; tamanho?: 'sm' | 'md' }) {
  const mapa = {
    rascunho: { cor: 'bg-superficie-sutil border-borda text-texto-suave', icone: <FilePen aria-hidden /> },
    pendente: { cor: 'bg-atencao-fundo border-atencao-borda text-atencao-texto', icone: <Clock aria-hidden /> },
    aprovada: { cor: 'bg-perfeito-fundo border-perfeito-borda text-perfeito-texto', icone: <CircleCheck aria-hidden /> },
    recusada: { cor: 'bg-danificado-fundo border-danificado-borda text-danificado-texto', icone: <OctagonX aria-hidden /> },
    substituida: { cor: 'bg-superficie-sutil border-borda text-texto-suave', icone: <Replace aria-hidden /> },
  } as const
  const { cor, icone } = mapa[situacao]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        cor,
        tamanho === 'sm' ? 'px-2 py-0.5 text-xs [&>svg]:size-3.5' : 'px-2.5 py-1 text-sm [&>svg]:size-4',
      )}
    >
      {icone}
      {ROTULO_SITUACAO[situacao]}
    </span>
  )
}

/** A miniatura (o armário de imagens é público: nenhuma leitura a mais por linha). */
export function Miniatura({ caminho, nome, className }: { caminho: string | null; nome: string; className?: string }) {
  const url = urlFotoProduto(caminho)
  return url ? (
    <img
      src={url}
      alt={`Foto de ${nome}`}
      loading="lazy"
      width={64}
      height={64}
      className={cn('size-16 shrink-0 rounded-dm border border-borda bg-white object-contain', className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'flex size-16 shrink-0 items-center justify-center rounded-dm border border-borda bg-superficie-sutil text-texto-fraco',
        className,
      )}
    >
      <Package className="size-6" />
    </span>
  )
}
