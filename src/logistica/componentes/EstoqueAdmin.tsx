import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Scissors } from 'lucide-react'
import { Botao, Campo, Dica, useNotificacao } from '@/componentes/ui'
import { useAgora } from '@/kanban/tempo'
import { configEstoque, definirCorte, definirTopX, situacaoTiny } from '@/logistica/api'
import { formatarQuantidade, idadeDaLeitura } from '@/logistica/estoque'
import { ReservasPresasTiny } from '@/logistica/componentes/ReservasPresasTiny'
import { useAoVivo } from '@/lib/aoVivo'
import { usePermissao } from '@/permissoes/usePermissao'

/**
 * SESSAO-87: o que era a tela Configurações › Estoque (Ajuste Estoque 2 — D-83/D-87),
 * mudado de lugar sem reescrever a regra:
 * - o TOP X e o CORTE de pedido fora do comum foram para a aba "Mínimos e reposição"
 *   do Estoque (`CartaoTopXCorte`);
 * - as duas chaves (a reposição automática e o saldo com o Tiny) foram para
 *   Configurações › Integrações, com o quadro do Tiny no clique (`QuadroTinyEstoque`).
 */

/**
 * O Top X e o pedido fora do comum. Cada campo segue a permissão de hoje: o Top X é
 * dos mínimos (SESSAO-76c — a mesma da porta); o corte, de quem configura o estoque.
 * Sem a permissão, o número aparece sem o "Salvar".
 */
export function CartaoTopXCorte({ ativo }: { ativo: boolean }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const { pode } = usePermissao()
  const podeTopX = pode('logistica.estoque.minimos')
  const podeCorte = pode('configuracoes.estoque.gerir')

  const { data: config } = useQuery({ queryKey: ['estoque', 'config'], queryFn: configEstoque, enabled: ativo })

  const topX = config?.top_x ?? 20
  const [topXTexto, setTopXTexto] = useState<string | null>(null)
  const topXDigitado = topXTexto === null ? topX : Number(topXTexto)
  const topXValido = Number.isInteger(topXDigitado) && topXDigitado >= 1 && topXDigitado <= 50
  const salvarTopX = useMutation({
    mutationFn: (x: number) => definirTopX(x),
    onSuccess: async (_, x) => {
      setTopXTexto(null)
      notificar({
        titulo: 'Top X salvo para toda a equipe',
        descricao: `Só os ${x} mais vendidos têm mínimo; a página da lista passa a ser de ${x}.`,
        tom: 'perfeito',
      })
      await clienteQuery.invalidateQueries({ queryKey: ['estoque'] })
    },
    onError: (erro) =>
      notificar({
        titulo: 'Não deu para salvar o Top X',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })

  const corteAtual = config?.corte_pedido_grande ?? 10
  const [textoCorte, setTextoCorte] = useState<string | null>(null)
  const corteDigitado = textoCorte === null ? corteAtual : Number(textoCorte)
  const corteValido = Number.isInteger(corteDigitado) && corteDigitado >= 1 && corteDigitado <= 100000
  const salvarCorte = useMutation({
    mutationFn: () => definirCorte(corteDigitado),
    onSuccess: async () => {
      setTextoCorte(null)
      notificar({
        titulo: 'Corte salvo',
        descricao: 'O ranking do Top X e as sugestões de mínimo foram recalculados.',
        tom: 'perfeito',
      })
      await clienteQuery.invalidateQueries({ queryKey: ['estoque'] })
    },
    onError: (erro) =>
      notificar({
        titulo: 'Não deu para salvar o corte',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })

  return (
    <section
      aria-label="Top X e corte de pedido fora do comum"
      className="relative flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-4"
    >
      <div className="flex items-center gap-2">
        <Scissors aria-hidden className="size-5 shrink-0 text-texto-suave" />
        <h2 className="text-base font-semibold text-texto">Top X e o pedido fora do comum</h2>
      </div>
      {/* relative na section: os balões dos "i" ancoram na largura toda. */}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <form
          className="flex items-end gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (podeTopX && topXValido && topXDigitado !== topX) salvarTopX.mutate(topXDigitado)
          }}
        >
          <div className="w-24">
            <Campo
              rotulo="Top X"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              step={1}
              readOnly={!podeTopX}
              value={topXTexto ?? String(topX)}
              erro={topXValido ? undefined : 'De 1 a 50'}
              onChange={(e) => setTopXTexto(e.target.value)}
            />
          </div>
          <span className="mb-2 inline-flex">
            <Dica rotulo="O que é o Top X">
              <span className="flex flex-col gap-2">
                <span>
                  Os X produtos mais vendidos dos últimos 90 dias. Só eles têm mínimo e pedem
                  reposição — e X é o tamanho de cada página da lista do Estoque.
                </span>
                <span>Vale para toda a equipe. De 1 a 50.</span>
              </span>
            </Dica>
          </span>
          {/* SESSAO-76c: o Top X é dos mínimos (a mesma permissão da porta) */}
          {topXTexto !== null && topXValido && topXDigitado !== topX && podeTopX && (
            <Botao type="submit" variante="secundaria" carregando={salvarTopX.isPending}>
              Salvar
            </Botao>
          )}
        </form>

        <form
          className="flex items-end gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (podeCorte && corteValido && corteDigitado !== corteAtual) salvarCorte.mutate()
          }}
        >
          <div className="w-44">
            <Campo
              rotulo="Corte: acima de quantas unidades"
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              step={1}
              readOnly={!podeCorte}
              value={textoCorte ?? String(corteAtual)}
              erro={corteValido ? undefined : 'De 1 a 100000'}
              onChange={(e) => setTextoCorte(e.target.value)}
            />
          </div>
          <span className="mb-2 inline-flex">
            <Dica rotulo="O que o corte faz">
              <span className="flex flex-col gap-2">
                <span>
                  Linha de pedido com MAIS unidades que o corte sai da conta de vendas — do
                  ranking do Top X e da sugestão de mínimo — como se o pedido não existisse.
                </span>
                <span>
                  É para o pedido raro e gigante (ex.: 23 closets de uma vez) não inflar o mínimo
                  de um produto que normalmente vende pouco.
                </span>
              </span>
            </Dica>
          </span>
          {textoCorte !== null && corteValido && corteDigitado !== corteAtual && podeCorte && (
            <Botao type="submit" variante="secundaria" carregando={salvarCorte.isPending}>
              Salvar
            </Botao>
          )}
        </form>
      </div>
    </section>
  )
}

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col rounded-dm bg-superficie-sutil px-3 py-2">
      <span className="text-xs text-texto-suave">{rotulo}</span>
      <span className="text-lg font-semibold text-texto tabular-nums">{valor}</span>
    </div>
  )
}

/**
 * O quadro do saldo com o Tiny (D-76…D-80): a fila, os produtos parados com erro,
 * os últimos ajustes e as reservas presas. SESSAO-87: lido só quando a pessoa abre
 * o quadro em Integrações (o estado e a chave vêm na leitura da tela). Ao vivo pelo
 * aviso da fila do Tiny (sem relógio).
 */
export function QuadroTinyEstoque() {
  const agora = useAgora()
  const { data: situacao, isPending, isError, error } = useQuery({
    queryKey: ['estoque', 'tiny'],
    queryFn: situacaoTiny,
    staleTime: Infinity,
  })
  useAoVivo('estoque', [['estoque', 'tiny']], { eventos: ['tiny'] })

  if (isError) return <p className="text-sm text-danificado-texto">{error.message}</p>
  if (isPending) return <p className="text-sm text-texto-suave">Carregando o quadro do Tiny…</p>
  if (!situacao) return null

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Numero rotulo="Produtos na fila" valor={formatarQuantidade(situacao.na_fila)} />
        <Numero rotulo="Última leitura do Tiny" valor={idadeDaLeitura(situacao.ultima_leitura_em, agora) ?? '—'} />
        <Numero rotulo="Parados com erro" valor={formatarQuantidade(situacao.parados.length)} />
      </div>

      {situacao.parados.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-dm border border-atencao-borda bg-atencao-fundo p-3 text-sm text-atencao-texto">
          {situacao.parados.map((p) => (
            <li key={`${p.sku}-${p.desde}`} className="flex flex-col">
              <span className="font-medium">
                {p.sku ? `SKU ${p.sku} · ` : ''}
                {p.descricao}
              </span>
              <span className="text-xs">
                {p.erro ?? 'erro sem descrição'} · parou {idadeDaLeitura(p.desde, agora)}. Um movimento novo do
                produto tenta de novo.
              </span>
            </li>
          ))}
        </ul>
      )}

      {situacao.ultimos_ajustes.length > 0 && (
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-texto">Últimos ajustes gravados no Tiny</h3>
          <ul className="flex flex-col gap-1 text-sm text-texto-suave">
            {situacao.ultimos_ajustes.map((a) => (
              <li key={a.em} className="tabular-nums">
                {a.sku ? `SKU ${a.sku}: ` : ''}
                Tiny de {formatarQuantidade(Number(a.tiny_antes ?? 0))} para{' '}
                <span className="font-medium text-texto">{formatarQuantidade(Number(a.tiny_depois ?? 0))}</span>
                {a.deposito ? ` (depósito ${a.deposito})` : ''} · {idadeDaLeitura(a.em, agora)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ReservasPresasTiny ativo agora={agora} />
      {situacao.ligado_desde && (
        <p className="text-xs text-texto-fraco">Ligado desde {dataHora(situacao.ligado_desde)}.</p>
      )}
    </div>
  )
}
