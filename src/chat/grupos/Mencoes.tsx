import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AtSign, Users } from 'lucide-react'
import { cn } from '@/lib/cn'
import { AvatarChat } from '../componentes/AvatarChat'
import { membrosDaConversa } from './api'

/**
 * As menções no compositor (SESSAO-65 · P12): "@" abre a lista das pessoas da
 * conversa (do servidor, só quem participa, uma busca depois de uma pausa
 * curta); ↑/↓ andam, Enter ou Tab escolhem, Esc fecha. "@todos" aparece para
 * quem pode (o banco confere de novo). Na hora de enviar, viram
 * `dados.mencoes` (os ids que ainda estão no texto) e `dados.todos`.
 */
interface Escolhida {
  id: string
  nome: string
}

const PADRAO_GATILHO = /(^|\s)@([^\s@][^@\n]{0,29}|)$/u

export function useMencoes({
  conversaId,
  eu,
  ligado,
  podeTodos,
  texto,
  setTexto,
  campo,
}: {
  conversaId: number
  eu: string
  ligado: boolean
  podeTodos: boolean
  texto: string
  setTexto: (t: string) => void
  campo: RefObject<HTMLTextAreaElement | null>
}) {
  const [consulta, setConsulta] = useState<string | null>(null)
  const [consultaFeita, setConsultaFeita] = useState('')
  const [indice, setIndice] = useState(0)
  const escolhidas = useRef<Escolhida[]>([])

  useEffect(() => {
    if (consulta === null) return
    const espera = setTimeout(() => setConsultaFeita(consulta.trim()), 250)
    return () => clearTimeout(espera)
  }, [consulta])

  const pessoas = useQuery({
    queryKey: ['chat-mencoes', conversaId, consultaFeita],
    queryFn: () => membrosDaConversa(conversaId, consultaFeita, null),
    enabled: ligado && consulta !== null,
    staleTime: 60_000,
    gcTime: 60_000,
    refetchOnWindowFocus: false,
  })
  const opcoes = [
    ...(podeTodos && (consultaFeita === '' || 'todos'.startsWith(consultaFeita.toLowerCase()))
      ? [{ id: 'todos', nome: 'todos' }]
      : []),
    ...(pessoas.data ?? []).filter((p) => p.usuario_id !== eu && p.ativo).slice(0, 8).map((p) => ({ id: p.usuario_id, nome: p.nome, foto: p.foto_caminho })),
  ] as { id: string; nome: string; foto?: string | null }[]

  /** O texto mudou (ou o cursor andou): abre/fecha a lista. */
  function aoMudar(novo: string, cursor: number) {
    if (!ligado) return
    const antes = novo.slice(0, cursor)
    const m = PADRAO_GATILHO.exec(antes)
    // a menção já escolhida (o "@Nome Sobrenome " inteiro) não reabre a lista
    const jaEscolhida =
      m && (m[2].toLowerCase().startsWith('todos ') || escolhidas.current.some((e) => m[2].startsWith(`${e.nome} `)))
    if (m && !jaEscolhida) {
      setConsulta(m[2])
      setIndice(0)
    } else {
      setConsulta(null)
    }
  }

  function escolher(op: { id: string; nome: string }) {
    const c = campo.current
    const cursor = c?.selectionStart ?? texto.length
    const antes = texto.slice(0, cursor)
    const m = PADRAO_GATILHO.exec(antes)
    if (!m) return
    const ini = cursor - m[2].length - 1
    const inserido = `@${op.nome} `
    const novo = (texto.slice(0, ini) + inserido + texto.slice(cursor)).slice(0, 2000)
    if (op.id !== 'todos' && !escolhidas.current.some((e) => e.id === op.id)) escolhidas.current.push({ id: op.id, nome: op.nome })
    setTexto(novo)
    setConsulta(null)
    requestAnimationFrame(() => {
      c?.focus()
      c?.setSelectionRange(ini + inserido.length, ini + inserido.length)
    })
  }

  /** As teclas da lista aberta: devolve true se a tecla foi da lista. */
  function aoTeclar(e: KeyboardEvent<HTMLTextAreaElement>): boolean {
    if (consulta === null || opcoes.length === 0) {
      if (consulta !== null && e.key === 'Escape') {
        setConsulta(null)
        return true
      }
      return false
    }
    if (e.key === 'ArrowDown') {
      setIndice((i) => (i + 1) % opcoes.length)
      return true
    }
    if (e.key === 'ArrowUp') {
      setIndice((i) => (i - 1 + opcoes.length) % opcoes.length)
      return true
    }
    if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') {
      // a lista ainda é da busca anterior (a pausa curta não passou): espera
      if (consulta.trim() !== consultaFeita) return true
      escolher(opcoes[Math.min(indice, opcoes.length - 1)])
      return true
    }
    if (e.key === 'Escape') {
      setConsulta(null)
      return true
    }
    return false
  }

  /** Na hora de enviar: as menções que ainda estão no texto. */
  function dadosDoEnvio(final: string): { mencoes?: string[]; todos?: boolean } | null {
    const mencoes = escolhidas.current.filter((e) => final.includes(`@${e.nome}`)).map((e) => e.id)
    const todos = podeTodos && /(^|\s)@todos\b/u.test(final)
    if (mencoes.length === 0 && !todos) return null
    return { ...(mencoes.length > 0 ? { mencoes } : {}), ...(todos ? { todos: true } : {}) }
  }

  function limpar() {
    escolhidas.current = []
    setConsulta(null)
  }

  const lista =
    consulta !== null && ligado ? (
      <div
        role="listbox"
        aria-label="Mencionar alguém"
        className="absolute right-2 bottom-full left-2 z-20 mb-1 max-h-64 overflow-y-auto rounded-dm-lg border border-borda bg-superficie py-1 shadow-xl"
      >
        {pessoas.isFetching && opcoes.length === 0 && <p className="px-3 py-2 text-sm text-texto-suave">Buscando…</p>}
        {!pessoas.isFetching && opcoes.length === 0 && (
          <p className="px-3 py-2 text-sm text-texto-suave">Ninguém da conversa com esse nome.</p>
        )}
        {opcoes.map((op, i) => (
          <button
            key={op.id}
            type="button"
            role="option"
            aria-selected={i === indice}
            onMouseDown={(e) => {
              e.preventDefault()
              escolher(op)
            }}
            className={cn(
              'flex min-h-toque-md w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-texto',
              i === indice ? 'bg-superficie-sutil' : 'hover:bg-superficie-sutil',
            )}
          >
            {op.id === 'todos' ? (
              <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-full bg-superficie-sutil">
                <Users className="size-4" />
              </span>
            ) : (
              <AvatarChat nome={op.nome} foto={op.foto ?? null} tamanho="sm" />
            )}
            <span className="min-w-0 flex-1 truncate">
              {op.id === 'todos' ? (
                <>
                  <span className="font-semibold">@todos</span>
                  <span className="text-texto-suave"> — avisa todo mundo da conversa</span>
                </>
              ) : (
                op.nome
              )}
            </span>
            {i === indice && <AtSign aria-hidden className="size-4 text-texto-suave" />}
          </button>
        ))}
      </div>
    ) : null

  return { aoMudar, aoTeclar, dadosDoEnvio, limpar, lista }
}
