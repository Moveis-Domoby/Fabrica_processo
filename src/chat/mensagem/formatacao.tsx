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

function formatarLinha(texto: string, chave = 'l'): ReactNode[] {
  const nos: ReactNode[] = []
  let resto = texto
  let i = 0
  while (resto.length > 0) {
    const m = PADRAO_INLINE.exec(resto)
    if (!m) {
      nos.push(resto)
      break
    }
    if (m.index > 0) nos.push(resto.slice(0, m.index))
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
      nos.push(<strong key={k}>{formatarLinha(m[4], k)}</strong>)
    } else if (m[5] !== undefined) {
      nos.push(<em key={k}>{formatarLinha(m[5], k)}</em>)
    } else if (m[6] !== undefined) {
      nos.push(<s key={k}>{formatarLinha(m[6], k)}</s>)
    }
    resto = resto.slice(m.index + m[0].length)
  }
  return nos
}

function comQuebras(linhas: string[], chave: string): ReactNode[] {
  return linhas.flatMap((l, i) => [
    ...(i > 0 ? [<br key={`${chave}-br-${i}`} />] : []),
    ...formatarLinha(l, `${chave}-${i}`),
  ])
}

/** O texto de uma mensagem, formatado (seguro: só nós do React). */
export function TextoFormatado({ texto }: { texto: string }) {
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
                {comQuebras(b.linhas, k)}
              </blockquote>
            )
          case 'lista': {
            const itens = b.itens.map((t, j) => <li key={`${k}-${j}`}>{formatarLinha(t, `${k}-${j}`)}</li>)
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
                {comQuebras(b.linhas, k)}
              </p>
            )
        }
      })}
    </>
  )
}
