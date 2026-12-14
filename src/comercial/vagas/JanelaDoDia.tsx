import { useQuery } from '@tanstack/react-query'
import { Clock, MapPin, Star } from 'lucide-react'
import { Botao, Modal } from '@/componentes/ui'
import { comUnidade, diaCurto, lerDia, nomeDaSaida, ROTULO_ESTADO } from './api'
import type { ParadaDaSaida, SaidaDoDia } from './api'

const moeda = (v: number | null | undefined) =>
  v == null ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function Parada({ p, unidade }: { p: ParadaDaSaida; unidade: string }) {
  if (p.tipo === 'outra') {
    return (
      <li className="flex items-center gap-3 py-2 text-sm text-texto-suave">
        <span className="w-6 text-right font-semibold tabular-nums">{p.posicao}</span>
        Outra parada
      </li>
    )
  }
  const lugar = [p.bairro, p.cidade].filter(Boolean).join(', ') || 'Bairro não informado'
  const estado = p.estado ? ROTULO_ESTADO[p.estado] : null
  if (p.cliente === undefined) {
    // de outro vendedor (ou da fábrica): só o que todos podem ver
    return (
      <li className="flex items-center gap-3 py-2 text-sm">
        <span className="w-6 text-right font-semibold tabular-nums text-texto-suave">{p.posicao}</span>
        <span className="flex-1 text-texto">{lugar}</span>
        <span className="tabular-nums text-texto-suave">{comUnidade(p.volumes, unidade)}</span>
        {estado && <span className="text-xs text-texto-fraco">{estado}</span>}
      </li>
    )
  }
  return (
    <li className="flex gap-3 rounded-dm bg-superficie-sutil px-2 py-2 text-sm">
      <span className="w-6 text-right font-semibold tabular-nums text-texto-suave">{p.posicao}</span>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 font-semibold text-texto">
          {p.cliente || 'Cliente sem nome'} · Nº {p.numero}
          {p.seu && (
            <span className="inline-flex items-center gap-1 rounded-full bg-perfeito-fundo px-2 py-0.5 text-xs text-perfeito-texto">
              <Star className="size-3" aria-hidden />
              Seu cliente
            </span>
          )}
        </span>
        <span className="text-texto-suave">
          <MapPin className="mr-1 inline size-3.5" aria-hidden />
          {[p.endereco, lugar].filter(Boolean).join(' · ')}
        </span>
        <span className="text-texto-suave">
          {(p.moveis ?? []).map((m) => `${m.quantidade}× ${m.descricao}`).join(' · ')}
        </span>
        <span className="tabular-nums text-texto-suave">
          {comUnidade(p.volumes, unidade)}
          {p.valor != null ? ` · ${moeda(p.valor)}` : ''}
          {estado ? ` · ${estado}` : ''}
        </span>
      </div>
    </li>
  )
}

function Saida({ s, unidade }: { s: SaidaDoDia; unidade: string }) {
  return (
    <section className="rounded-dm border border-borda p-3">
      <header className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-texto">{nomeDaSaida(s)}</h3>
        <span className="inline-flex items-center gap-1 text-sm tabular-nums text-texto-suave">
          {s.sai_as && (
            <>
              <Clock className="size-3.5" aria-hidden /> Sai às {s.sai_as} ·
            </>
          )}
          {s.fechada ? (s.motivo ?? 'Saída fechada') : `${comUnidade(s.ocupado, unidade)} de ${comUnidade(s.limite, unidade)}`}
        </span>
      </header>
      {!s.fechada &&
        (s.paradas.length === 0 ? (
          <p className="text-sm text-texto-suave">Nenhuma parada ainda.</p>
        ) : (
          <ol className="divide-y divide-borda">
            {s.paradas.map((p) => (
              <Parada key={p.posicao} p={p} unidade={unidade} />
            ))}
          </ol>
        ))}
    </section>
  )
}

/** O dia num toque (uma requisição): as saídas, as paradas na ordem da rota e os previstos sem caminhão. */
export function JanelaDoDia({ dia, vendedor, aoFechar }: { dia: string; vendedor: string | null; aoFechar: () => void }) {
  const q = useQuery({ queryKey: ['vagas', 'dia', dia, vendedor], queryFn: () => lerDia(dia, vendedor) })
  const d = q.data
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={`A rota de ${diaCurto(dia)}`}
      descricao="Dos outros vendedores, só o bairro, a cidade e os volumes. Os seus clientes aparecem completos."
      tamanho="tela"
      rodape={
        <Botao variante="secundaria" onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="flex flex-col gap-3 overflow-y-auto">
        {q.isPending && <p className="text-sm text-texto-suave">Carregando o dia…</p>}
        {q.isError && (
          <p className="text-sm text-danificado-texto" role="alert">
            {q.error instanceof Error ? q.error.message : 'Não deu para abrir o dia.'}
          </p>
        )}
        {d?.saidas.map((s) => <Saida key={`${s.caminhao_id}-${s.rota}`} s={s} unidade={d.unidade} />)}
        {d && d.saidas.length === 0 && <p className="text-sm text-texto-suave">Nenhuma saída neste dia.</p>}
        {d && (
          <section className="rounded-dm border border-dashed border-borda p-3">
            <h3 className="font-semibold text-texto">Previstos para este dia, ainda sem caminhão</h3>
            <p className="text-sm tabular-nums text-texto-suave">
              {d.previstos.quantidade === 0
                ? 'Nenhum.'
                : `${d.previstos.quantidade} ${d.previstos.quantidade === 1 ? 'pedido' : 'pedidos'} · ${comUnidade(d.previstos.volumes, d.unidade)}`}
            </p>
            {d.previstos.meus.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {d.previstos.meus.map((m) => (
                  <li key={m.numero} className="rounded-dm bg-superficie-sutil px-2 py-1">
                    {m.seu ? 'Seu cliente · ' : ''}
                    {m.cliente || 'Cliente sem nome'} · Nº {m.numero} · {[m.bairro, m.cidade].filter(Boolean).join(', ')} ·{' '}
                    {comUnidade(m.volumes, d.unidade)}
                    {m.valor != null ? ` · ${moeda(m.valor)}` : ''}
                  </li>
                ))}
              </ul>
            )}
            {d.previstos.bairros.length > 0 && (
              <p className="mt-2 text-sm text-texto-suave">
                {d.previstos.bairros
                  .map((b) => `${[b.bairro, b.cidade].filter(Boolean).join(', ') || 'Bairro não informado'} (${b.pedidos})`)
                  .join(' · ')}
              </p>
            )}
          </section>
        )}
      </div>
    </Modal>
  )
}
