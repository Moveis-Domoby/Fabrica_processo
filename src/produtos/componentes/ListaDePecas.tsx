import { useState } from 'react'
import { Link } from 'react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Box, ListOrdered } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { enderecoDo3d, listarPecasDaVersao, type PecaDoModelo } from '../api'
import { colagemCurta, colagemPorExtenso, materialLegivel, rotuloDasFitas } from '../formatar'

const mm = (n: number | null) => (n == null ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }))

function medidas(p: PecaDoModelo) {
  if (p.tipo === 'tubo') return `${p.perfil ?? 'tubo'} · ${mm(p.comprimento_mm)} mm`
  return `${mm(p.comprimento_mm)} × ${mm(p.largura_mm)} × ${mm(p.espessura_mm)} mm`
}

/**
 * SESSAO-93 · As peças de uma versão (uma linha por peça física): o número (o mesmo
 * do 3D, da etiqueta e do QR), o nome, as medidas, o material, as fitas ("2C + 1L") e a
 * colagem (D1, E1…). A lista só é buscada quando a pessoa pede (Lei §3: dado escondido
 * só no clique), 50 por vez no servidor ("Ver mais").
 */
export function ListaDePecas({
  versaoId,
  versao,
  codigo,
  total,
  com3d,
}: {
  versaoId: number
  versao: number
  codigo: string
  total: number
  /** a versão tem forma 3D: cada peça abre o 3D com ela marcada */
  com3d: boolean
}) {
  const [aberta, setAberta] = useState(false)
  const consulta = useInfiniteQuery({
    queryKey: ['modelos', 'pecas', versaoId],
    queryFn: ({ pageParam }) => listarPecasDaVersao(versaoId, pageParam),
    initialPageParam: null as { numero: number; copia: number } | null,
    getNextPageParam: (ultima) => ultima.proximo ?? undefined,
    enabled: aberta,
  })
  const pecas = consulta.data?.pages.flatMap((p) => p.itens) ?? []

  return (
    <section aria-label={`Peças da versão ${versao}`} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-texto">
          Peças da versão {versao} ({total})
        </h3>
        {!aberta && (
          <Botao variante="secundaria" icone={<ListOrdered aria-hidden />} onClick={() => setAberta(true)}>
            Ver as peças
          </Botao>
        )}
      </div>
      {aberta &&
        (consulta.isError ? (
          <p className="text-sm text-danificado-forte">
            {consulta.error instanceof Error ? consulta.error.message : 'Não deu para carregar as peças.'}
          </p>
        ) : consulta.isPending ? (
          <p className="text-sm text-texto-fraco">Carregando…</p>
        ) : pecas.length === 0 ? (
          <p className="text-sm text-texto-suave">
            As peças desta versão não estão separadas no sistema (ela chegou antes da lista de peças existir).
          </p>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda" aria-busy={consulta.isFetching}>
              {pecas.map((p) => (
                <li key={`${p.numero}-${p.copia}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                  <span
                    className="inline-flex min-w-9 items-center justify-center rounded-dm bg-superficie-sutil px-1.5 py-0.5 font-semibold text-texto tabular-nums"
                    title="O número da peça: o mesmo do 3D e da etiqueta"
                  >
                    {p.numero}
                    {p.copia > 1 ? `·${p.copia}` : ''}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium break-words text-texto">{p.nome}</span>
                    <span className="block text-xs text-texto-suave tabular-nums">
                      {medidas(p)} · {materialLegivel(p.material)}
                      {p.tipo === 'chapa' && (rotuloDasFitas(p.fitas) === 'sem fita' ? ' · sem fita' : ` · fita ${rotuloDasFitas(p.fitas)}`)}
                      {p.veio ? ' · com veio' : ''}
                    </span>
                  </span>
                  {p.colagem && (
                    <span
                      className="inline-flex items-center rounded-full border border-borda-forte px-2 py-0.5 text-xs font-semibold text-texto"
                      title={colagemPorExtenso(p.colagem)}
                    >
                      {colagemCurta(p.colagem)}
                      <span className="sr-only"> ({colagemPorExtenso(p.colagem)})</span>
                    </span>
                  )}
                  {com3d && p.tipo === 'chapa' && (
                    <Link
                      to={enderecoDo3d(codigo, { versao, peca: p.numero })}
                      aria-label={`Ver a peça ${p.numero} no 3D`}
                      className="inline-flex min-h-toque-md items-center gap-1.5 rounded-dm border border-borda-forte px-3 text-xs font-medium text-texto hover:bg-superficie-sutil"
                    >
                      <Box aria-hidden className="size-3.5" />
                      no 3D
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {consulta.hasNextPage && (
              <Botao variante="secundaria" carregando={consulta.isFetchingNextPage} onClick={() => consulta.fetchNextPage()}>
                Ver mais
              </Botao>
            )}
            <p className="text-xs text-texto-fraco">C = lados do comprimento, L = lados da largura. D = duplado, E = engrossado (o número é o par colado junto).</p>
          </>
        ))}
    </section>
  )
}
