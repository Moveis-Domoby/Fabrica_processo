import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react'
import { BadgeEstado, Botao } from '@/componentes/ui'
import { nomeDoMaterial } from '../../../supabase/functions/_shared/projeto-factory.ts'
import { corteDoCard, type CorteDoCard } from './api'
import { NOME_DA_MAQUINA, ROTULO_SEM_MARCA, SELO_ENCERRADO, avisoDoPlano, minutos, type Maquina } from './corte'

/**
 * SESSAO-96 · o bloco "Corte" da janela do card: as chapas do projeto do FACTORY
 * por máquina e material, o tempo PREVISTO e quem cortou cada uma. O detalhe só
 * carrega no clique (Lei §2: dado escondido só no clique).
 */
export function BlocoCorteDoCard({ cardId }: { cardId: number }) {
  const [aberto, setAberto] = useState(false)
  const corte = useQuery({
    queryKey: ['corte-do-card', cardId],
    queryFn: () => corteDoCard(cardId),
    enabled: aberto,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })
  return (
    <section aria-label="Corte" className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-texto">
        <Layers aria-hidden className="size-4 text-texto-suave" />
        Corte
        {!aberto && (
          <Botao variante="fantasma" tamanho="sm" onClick={() => setAberto(true)}>
            Ver as chapas do FACTORY
          </Botao>
        )}
      </h3>
      {aberto && corte.isLoading && <p className="text-sm text-texto-suave">Carregando o corte…</p>}
      {aberto && corte.error && <p className="text-sm text-danificado-texto">{(corte.error as Error).message}</p>}
      {aberto && corte.data && <ConteudoDoCorte dados={corte.data} />}
    </section>
  )
}

function ConteudoDoCorte({ dados }: { dados: CorteDoCard }) {
  if (dados.projetos.length === 0)
    return <p className="text-sm text-texto-fraco">Nenhum projeto de corte do FACTORY ligado a este pedido.</p>
  return (
    <div className="flex flex-col gap-3">
      {dados.projetos.map((p) => {
        const grupos = new Map<string, typeof p.chapas>()
        for (const c of p.chapas) {
          const k = `${c.maquina}|${c.material}|${c.espessura}`
          grupos.set(k, [...(grupos.get(k) ?? []), c])
        }
        return (
          <div key={p.id} className="flex flex-col gap-2 rounded-dm border border-borda p-3">
            <p className="text-sm text-texto">
              <strong>{p.nome}</strong>{' '}
              <span className="text-texto-suave">
                · versão {p.versao}
                {p.pelo_nome ? ' · ligado pelo nome' : ''}
                {p.so_dele ? ' · só as chapas deste móvel' : ' · o projeto inteiro'}
              </span>
            </p>
            {p.encerrado && <BadgeEstado estado="informativo" tamanho="sm" rotulo={SELO_ENCERRADO[p.encerrado]} className="self-start" />}
            {p.moveis_a_mais > 0 && (
              <p className="text-xs text-atencao-texto">
                + {p.moveis_a_mais} {p.moveis_a_mais === 1 ? 'móvel de fora do pedido' : 'móveis de fora do pedido'}
              </p>
            )}
            {p.plano_mudou > 0 && (
              <p className="inline-flex items-start gap-1 text-xs text-atencao-texto">
                <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
                {avisoDoPlano(p.plano_mudou)}
              </p>
            )}
            {[...grupos.entries()].map(([k, cs]) => {
              const maquina = cs[0].maquina as Maquina
              const cortadas = cs.filter((c) => c.cortada_em).length
              const tempo = cs.reduce((s, c) => s + (c.tempo_s ?? 0), 0)
              return (
                <div key={k} className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-texto tabular-nums">
                    {NOME_DA_MAQUINA[maquina]} · {nomeDoMaterial(cs[0].material)} {Number(cs[0].espessura).toLocaleString('pt-BR')} mm — {cortadas} de {cs.length}{' '}
                    {cs.length === 1 ? 'chapa' : 'chapas'}
                    {tempo > 0 ? ` · ${minutos(tempo)} previstos` : ''}
                  </p>
                  <ul className="flex flex-col gap-0.5 pl-2">
                    {cs.map((c) => (
                      <li key={c.id} className="text-xs text-texto-suave tabular-nums">
                        Chapa {c.numero}
                        {c.sobra ? ' (retalho)' : ''} · {c.pecas} {c.pecas === 1 ? 'peça' : 'peças'} ·{' '}
                        {c.cortada_em ? (
                          <span className="inline-flex items-center gap-0.5 text-perfeito-texto">
                            <CheckCircle2 aria-hidden className="size-3" />
                            cortada por {c.cortada_por ?? 'alguém'} em{' '}
                            {new Date(c.cortada_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                        ) : (
                          ROTULO_SEM_MARCA[p.encerrado ? 'sem_registro' : 'a_cortar'].toLowerCase()
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
