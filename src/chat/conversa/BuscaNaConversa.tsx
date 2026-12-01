import { useEffect, useRef, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { buscarNasMensagens, POR_PAGINA_BUSCA } from '../api'

/**
 * A busca dentro da conversa (SESSAO-60): a lupa do cabeçalho abre esta
 * barra; a busca vai ao servidor (em português, por página de 20) depois de
 * uma pausa na digitação; as setas pulam entre os resultados (↑ = mais
 * antigo), e a conversa rola até cada um. Esc fecha.
 */
export function BuscaNaConversa({
  conversaId,
  aoIrPara,
  aoFechar,
}: {
  conversaId: number
  aoIrPara: (mensagemId: number) => void
  aoFechar: () => void
}) {
  const [termo, setTermo] = useState('')
  const [feito, setFeito] = useState('')
  const [atual, setAtual] = useState(-1)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => campo.current?.focus(), [])
  useEffect(() => {
    const espera = setTimeout(() => {
      setFeito(termo.trim())
      setAtual(-1)
    }, 350)
    return () => clearTimeout(espera)
  }, [termo])

  const resultados = useInfiniteQuery({
    queryKey: ['chat-busca', conversaId, feito],
    queryFn: ({ pageParam }) => buscarNasMensagens(feito, conversaId, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (ultima) =>
      ultima.length === POR_PAGINA_BUSCA ? ultima[ultima.length - 1].mensagem_id : undefined,
    enabled: feito.length >= 2,
    gcTime: 0,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })
  const lista = resultados.data?.pages.flat() ?? []

  async function ir(indice: number) {
    if (indice >= lista.length && resultados.hasNextPage) {
      const mais = await resultados.fetchNextPage()
      const todos = mais.data?.pages.flat() ?? []
      if (indice < todos.length) {
        setAtual(indice)
        aoIrPara(todos[indice].mensagem_id)
      }
      return
    }
    if (indice < 0 || indice >= lista.length) return
    setAtual(indice)
    aoIrPara(lista[indice].mensagem_id)
  }

  const situacao =
    feito.length < 2
      ? 'Digite pelo menos 2 letras'
      : resultados.isPending
        ? 'Buscando…'
        : resultados.isError
          ? resultados.error.message
          : lista.length === 0
            ? 'Nada encontrado'
            : atual >= 0
              ? `${atual + 1} de ${lista.length}${resultados.hasNextPage ? '+' : ''}`
              : `${lista.length}${resultados.hasNextPage ? '+' : ''} ${lista.length === 1 ? 'resultado' : 'resultados'}`

  return (
    <div className="flex items-center gap-1 border-b border-borda bg-superficie-sutil px-2 py-1.5">
      <label htmlFor={`chat-busca-${conversaId}`} className="sr-only">
        Buscar nesta conversa
      </label>
      <input
        id={`chat-busca-${conversaId}`}
        ref={campo}
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            aoFechar()
          } else if (e.key === 'Enter') {
            e.preventDefault()
            void ir(atual + 1)
          }
        }}
        placeholder="Buscar nesta conversa"
        className="min-h-toque-md min-w-0 flex-1 rounded-dm border border-borda-forte bg-superficie px-3 text-base text-texto placeholder:text-texto-fraco"
      />
      <span className="shrink-0 px-1 text-xs text-texto-suave tabular-nums" aria-live="polite">
        {situacao}
      </span>
      <button
        type="button"
        onClick={() => void ir(atual + 1)}
        disabled={lista.length === 0 || (atual >= lista.length - 1 && !resultados.hasNextPage)}
        aria-label="Resultado mais antigo"
        className="toque-seguro inline-flex size-10 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie disabled:opacity-40"
      >
        <ChevronUp aria-hidden className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => void ir(atual - 1)}
        disabled={atual <= 0}
        aria-label="Resultado mais novo"
        className="toque-seguro inline-flex size-10 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie disabled:opacity-40"
      >
        <ChevronDown aria-hidden className="size-5" />
      </button>
      <button
        type="button"
        onClick={aoFechar}
        aria-label="Fechar a busca"
        className="toque-seguro inline-flex size-10 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  )
}
