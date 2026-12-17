import { useMemo, useState } from 'react'
import { ChevronDown, Minus, Plus, Search } from 'lucide-react'
import { Botao, CaixaDeMarcar, Campo } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { CATALOGO, GRUPOS } from './catalogo'
import type { Grupo, Permissao } from './catalogo'

const semAcento = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** "Pode ver o PCP" → "Ver o PCP": dentro da árvore o "pode" já está dito. */
const curta = (acao: string) => {
  const sem = acao.replace(/^Pode /, '')
  return sem.charAt(0).toLocaleUpperCase('pt-BR') + sem.slice(1)
}

/**
 * A árvore Área › Tela › Ação (SESSAO-74). Serve ao cargo (marca o que ele dá), à
 * pessoa (o que vem do cargo, o que foi acrescentado e o que foi tirado) e ao "ver
 * como esta pessoa vê" (só leitura, só o que ela tem). O que quem edita não tem
 * aparece apagado: ninguém dá nem tira o que não tem.
 */
export function ArvorePermissoes({
  marcadas,
  aoMudar,
  possoDar,
  doCargo,
  soMarcadas = false,
}: {
  marcadas: ReadonlySet<string>
  /** Sem ela, a árvore é só de leitura. */
  aoMudar?: (novas: Set<string>) => void
  possoDar: ReadonlySet<string>
  /** Na pessoa: o que o cargo dá (o resto é ajuste). */
  doCargo?: ReadonlySet<string>
  soMarcadas?: boolean
}) {
  const [busca, setBusca] = useState('')
  const [abertos, setAbertos] = useState<ReadonlySet<Grupo>>(new Set())

  const visiveis = useMemo(() => {
    const q = semAcento(busca.trim())
    return CATALOGO.filter(
      (p) =>
        !p.modo &&
        !p.reservada &&
        (!p.soSuper || possoDar.has(p.codigo) || marcadas.has(p.codigo)) &&
        (!soMarcadas || marcadas.has(p.codigo)) &&
        (!q || semAcento(`${GRUPOS[p.grupo]} ${p.tela} ${p.acao} ${p.descricao}`).includes(q)),
    )
  }, [busca, possoDar, marcadas, soMarcadas])

  const grupos = useMemo(() => {
    const mapa = new Map<Grupo, Map<string, Permissao[]>>()
    for (const p of visiveis) {
      const telas = mapa.get(p.grupo) ?? new Map<string, Permissao[]>()
      telas.set(p.tela, [...(telas.get(p.tela) ?? []), p])
      mapa.set(p.grupo, telas)
    }
    return [...mapa]
  }, [visiveis])

  const contar = (lista: Permissao[]) => lista.filter((p) => marcadas.has(p.codigo)).length
  const mudar = (codigos: string[], marcar: boolean) => {
    const novas = new Set(marcadas)
    for (const c of codigos) {
      if (marcar) novas.add(c)
      else novas.delete(c)
    }
    aoMudar?.(novas)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <Campo
            rotulo="Procurar permissão"
            prefixo={<Search />}
            placeholder="Ex.: entrega, estoque, card"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <p className="pb-3 text-sm text-texto-suave tabular-nums" aria-live="polite">
          {contar(visiveis)} de {visiveis.length}
        </p>
      </div>

      {grupos.length === 0 && (
        <p className="rounded-dm border border-borda p-4 text-sm text-texto-suave">
          {busca ? 'Nenhuma permissão com esse nome.' : 'Nenhuma permissão liberada.'}
        </p>
      )}

      {grupos.map(([grupo, telas]) => {
        const todas = [...telas.values()].flat()
        const aberto = busca.trim() !== '' || abertos.has(grupo)
        return (
          <section key={grupo} className="rounded-dm border border-borda">
            <button
              type="button"
              aria-expanded={aberto}
              onClick={() =>
                setAbertos((a) => {
                  const n = new Set(a)
                  if (n.has(grupo)) n.delete(grupo)
                  else n.add(grupo)
                  return n
                })
              }
              className="flex min-h-toque-md w-full items-center gap-2 px-3 py-2 text-left"
            >
              <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-texto-fraco transition-transform', !aberto && '-rotate-90')} />
              <span className="min-w-0 flex-1 font-medium text-texto">{GRUPOS[grupo]}</span>
              <span className="text-sm text-texto-suave tabular-nums">
                {contar(todas)} de {todas.length}
              </span>
            </button>
            {aberto && (
              <div className="flex flex-col gap-4 border-t border-borda px-3 py-3">
                {[...telas].map(([tela, acoes]) => {
                  const editaveis = acoes.filter((p) => possoDar.has(p.codigo)).map((p) => p.codigo)
                  const tudo = editaveis.length > 0 && editaveis.every((c) => marcadas.has(c))
                  return (
                    <div key={tela}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-texto-suave">
                          {tela} <span className="font-normal tabular-nums">· {contar(acoes)} de {acoes.length}</span>
                        </h3>
                        {aoMudar && editaveis.length > 1 && (
                          <Botao variante="fantasma" tamanho="sm" onClick={() => mudar(editaveis, !tudo)}>
                            {tudo ? 'Desmarcar tudo desta tela' : 'Marcar tudo desta tela'}
                          </Botao>
                        )}
                      </div>
                      <ul className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
                        {acoes.map((p) => {
                          const marcada = marcadas.has(p.codigo)
                          const semPoder = aoMudar !== undefined && !possoDar.has(p.codigo)
                          const ajuste = doCargo && marcada !== doCargo.has(p.codigo) ? (marcada ? 'mais' : 'menos') : null
                          return (
                            <li key={p.codigo}>
                              {aoMudar ? (
                                <CaixaDeMarcar
                                  marcada={marcada}
                                  desabilitado={semPoder}
                                  aoMudar={(v) => mudar([p.codigo], v)}
                                  rotulo={<RotuloDaAcao acao={curta(p.acao)} ajuste={ajuste} />}
                                  ajuda={semPoder ? 'Você não tem esta permissão.' : p.descricao}
                                />
                              ) : (
                                <div className="flex flex-col py-2">
                                  <span className="text-sm text-texto">
                                    <RotuloDaAcao acao={curta(p.acao)} ajuste={ajuste} />
                                  </span>
                                  <span className="text-xs text-texto-suave">{p.descricao}</span>
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** O ajuste da pessoa aparece com ícone e palavra, nunca só pela cor. */
function RotuloDaAcao({ acao, ajuste }: { acao: string; ajuste: 'mais' | 'menos' | null }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <span className={cn(ajuste === 'menos' && 'line-through')}>{acao}</span>
      {ajuste && (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 text-xs',
            ajuste === 'mais'
              ? 'border-perfeito-borda bg-perfeito-fundo text-perfeito-texto'
              : 'border-atencao-borda bg-atencao-fundo text-atencao-texto',
          )}
        >
          {ajuste === 'mais' ? <Plus aria-hidden className="size-3" /> : <Minus aria-hidden className="size-3" />}
          {ajuste === 'mais' ? 'acrescentada' : 'tirada'}
        </span>
      )}
    </span>
  )
}
