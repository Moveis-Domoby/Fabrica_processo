import type { ReactNode } from 'react'
import { blocosDoTexto, enderecoSeguro } from './formatacaoRegras'

/**
 * A formatação estilo WhatsApp (SESSAO-60): *negrito*, _itálico_, ~tachado~,
 * ```monoespaçado``` (e `código`), listas com "- " e "1. ", citação com "> ",
 * e links clicáveis (nova aba, rel="noopener noreferrer"). Tudo vira nó do
 * React — NADA de HTML do usuário entra na página (o React escapa o texto);
 * link só http(s) (javascript:, data: e afins nunca viram link).
 */

/** Os pedaços de uma linha: o primeiro marcador que aparece ganha. */
const PADRAO_INLINE = new RegExp(
  [
    '```([^`\\n][^`]*?)```', // 1 · monoespaçado (três crases)
    '`([^`\\n]+)`', // 2 · código (uma crase)
    '((?:https?:\\/\\/|www\\.)[^\\s<>"]+)', // 3 · link
    '(?<![\\p{L}\\p{N}*])\\*(?=\\S)([^*\\n]*?\\S)\\*(?![\\p{L}\\p{N}*])', // 4 · negrito
    '(?<![\\p{L}\\p{N}_])_(?=\\S)([^_\\n]*?\\S)_(?![\\p{L}\\p{N}_])', // 5 · itálico
    '(?<![\\p{L}\\p{N}~])~(?=\\S)([^~\\n]*?\\S)~(?![\\p{L}\\p{N}~])', // 6 · tachado
  ].join('|'),
  'u',
)

/** O link limpo: tira a pontuação do fim ("veja www.x.com." → sem o ponto). */
function separarLink(bruto: string): { link: string; resto: string } {
  const m = /[.,;:!?)\]'"]+$/.exec(bruto)
  if (!m) return { link: bruto, resto: '' }
  return { link: bruto.slice(0, m.index), resto: m[0] }
}

/**
 * SESSAO-65: as menções (`@todos` e `@Nome Sobrenome`) destacadas na bolha —
 * só nas mensagens que levam menção (o compositor insere o nome completo).
 */
const PADRAO_MENCAO = /@todos\b|@[\p{Lu}][\p{L}'-]*(?: [\p{Lu}][\p{L}'-]*){0,3}/gu

function comMencoes(texto: string, chave: string, mencoes: boolean): ReactNode[] {
  if (!mencoes || !texto.includes('@')) return [texto]
  const nos: ReactNode[] = []
  let ultimo = 0
  let i = 0
  for (const m of texto.matchAll(PADRAO_MENCAO)) {
    const ini = m.index ?? 0
    if (ini > ultimo) nos.push(texto.slice(ultimo, ini))
    nos.push(
      <span key={`${chave}-m${i++}`} data-mencao className="rounded bg-info-fundo px-0.5 font-semibold text-info-texto">
        {m[0]}
      </span>,
    )
    ultimo = ini + m[0].length
  }
  if (ultimo < texto.length) nos.push(texto.slice(ultimo))
  return nos
}

function formatarLinha(texto: string, chave = 'l', mencoes = false): ReactNode[] {
  const nos: ReactNode[] = []
  let resto = texto
  let i = 0
  while (resto.length > 0) {
    const m = PADRAO_INLINE.exec(resto)
    if (!m) {
      nos.push(...comMencoes(resto, `${chave}-f${i}`, mencoes))
      break
    }
    if (m.index > 0) nos.push(...comMencoes(resto.slice(0, m.index), `${chave}-a${i}`, mencoes))
    const k = `${chave}-${i++}`
    if (m[1] !== undefined || m[2] !== undefined) {
      nos.push(
        <code key={k} className="rounded bg-black/10 px-1 font-mono text-[0.92em]">
          {m[1] ?? m[2]}
        </code>,
      )
    } else if (m[3] !== undefined) {
      const { link, resto: depois } = separarLink(m[3])
      const href = enderecoSeguro(link)
      nos.push(
        href ? (
          <a
            key={k}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all underline underline-offset-2"
          >
            {link}
          </a>
        ) : (
          link
        ),
      )
      if (depois) nos.push(depois)
    } else if (m[4] !== undefined) {
      nos.push(<strong key={k}>{formatarLinha(m[4], k, mencoes)}</strong>)
    } else if (m[5] !== undefined) {
      nos.push(<em key={k}>{formatarLinha(m[5], k, mencoes)}</em>)
    } else if (m[6] !== undefined) {
      nos.push(<s key={k}>{formatarLinha(m[6], k, mencoes)}</s>)
    }
    resto = resto.slice(m.index + m[0].length)
  }
  return nos
}

function comQuebras(linhas: string[], chave: string, mencoes = false): ReactNode[] {
  return linhas.flatMap((l, i) => [
    ...(i > 0 ? [<br key={`${chave}-br-${i}`} />] : []),
    ...formatarLinha(l, `${chave}-${i}`, mencoes),
  ])
}

/** O texto de uma mensagem, formatado (seguro: só nós do React). */
export function TextoFormatado({ texto, mencoes = false }: { texto: string; mencoes?: boolean }) {
  const blocos = blocosDoTexto(texto)
  return (
    <>
      {blocos.map((b, i) => {
        const k = `b${i}`
        switch (b.tipo) {
          case 'codigo':
            return (
              <pre key={k} className="my-1 overflow-x-auto rounded bg-black/10 p-2 font-mono text-[0.92em] whitespace-pre">
                {b.texto}
              </pre>
            )
          case 'citacao':
            return (
              <blockquote key={k} className="my-1 border-l-4 border-current/40 pl-2 opacity-90">
                {comQuebras(b.linhas, k, mencoes)}
              </blockquote>
            )
          case 'lista': {
            const itens = b.itens.map((t, j) => <li key={`${k}-${j}`}>{formatarLinha(t, `${k}-${j}`, mencoes)}</li>)
            return b.ordenada ? (
              <ol key={k} start={b.inicio} className="my-1 list-decimal pl-5">
                {itens}
              </ol>
            ) : (
              <ul key={k} className="my-1 list-disc pl-5">
                {itens}
              </ul>
            )
          }
          default:
            return (
              <p key={k} className="whitespace-pre-wrap break-words">
                {comQuebras(b.linhas, k, mencoes)}
              </p>
            )
        }
      })}
    </>
  )
}
