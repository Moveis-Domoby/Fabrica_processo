import { ClipboardCheck, Factory, Minus, Plus } from 'lucide-react'
import { Botao, Modal } from '@/componentes/ui'
import { useAgora } from '@/kanban/tempo'
import type { LinhaEstoqueProduto, OperacaoEstoque } from '@/logistica/api'
import {
  formatarQuantidade,
  idadeDaLeitura,
  rotuloPosicao,
  textoReposicao,
} from '@/logistica/estoque'
import { FotoProduto } from './FotoProduto'
import { PecasDoProduto } from './PecasDoEstoque'
import { usePermissao } from '@/permissoes/usePermissao'

export interface ModalProdutoEstoqueProps {
  produto: LinhaEstoqueProduto | null
  podeMexer: boolean
  aoFechar: () => void
  aoMovimentar: (operacao: OperacaoEstoque) => void
  /** SESSAO-40 (D-186): lançar este móvel para produção (qualquer um, a qualquer momento). */
  aoLancar?: () => void
}

/**
 * O produto aberto (tocar na foto do cartão): a foto grande — e a troca dela —,
 * os números, as peças uma a uma e o que o Tiny diz (as duas empresas somadas,
 * quando a plataforma já leu). O cartão fica enxuto; o detalhe mora aqui.
 */
export function ModalProdutoEstoque({
  produto,
  podeMexer,
  aoFechar,
  aoMovimentar,
  aoLancar,
}: ModalProdutoEstoqueProps) {
  const agora = useAgora()
  const podeFoto = usePermissao().pode('logistica.estoque.imagem')
  const reposicao = produto ? textoReposicao(produto.reposicao_estado) : undefined
  const idade = produto ? idadeDaLeitura(produto.lido_em, agora) : null

  return (
    <Modal
      aberto={produto !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo={produto?.descricao || 'Produto'}
      descricao={
        produto
          ? [
              produto.codigo ? `SKU ${produto.codigo}` : 'sem SKU',
              produto.posicao !== null
                ? `${rotuloPosicao(produto.posicao)} mais vendido em 90 dias`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : undefined
      }
      tamanho="galpao"
    >
      {produto && (
        <div className="flex flex-col gap-4">
          <FotoProduto
            produto={produto}
            // SESSAO-76c: trocar a foto do produto é uma permissão própria
            podeTrocar={podeFoto}
            className="mx-auto aspect-square w-full max-w-sm rounded-dm-lg sm:max-w-md"
          />

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold text-texto tabular-nums">
                {formatarQuantidade(produto.em_estoque ?? 0)}
              </span>
              <span className="text-sm text-texto-suave">
                {/* SESSAO-45: o número é o LIVRE; a reservada pela venda aparece ao lado */}
                {(produto.reservadas_estoque ?? 0) > 0
                  ? (produto.em_estoque ?? 0) === 1
                    ? 'livre no estoque'
                    : 'livres no estoque'
                  : 'em estoque'}
              </span>
            </p>
            <p className="text-sm text-texto-suave tabular-nums">
              Mínimo{' '}
              <span className="font-medium text-texto">
                {produto.no_top && produto.minimo !== null && produto.minimo > 0
                  ? formatarQuantidade(produto.minimo)
                  : '—'}
              </span>
              {produto.no_top
                ? produto.minimo_travado
                  ? ' (travado à mão)'
                  : ' (automático)'
                : ' (fora do Top X)'}
            </p>
            {produto.reservados_producao > 0 && (
              <p className="text-sm text-texto-suave tabular-nums">
                {produto.reservados_producao === 1
                  ? '1 reservado p/ produção'
                  : `${produto.reservados_producao} reservados p/ produção`}
              </p>
            )}
            {(produto.reservadas_estoque ?? 0) > 0 && (
              <p className="text-sm font-medium text-texto tabular-nums">
                + {produto.reservadas_estoque} no estoque{' '}
                {produto.reservadas_estoque === 1 ? 'reservada' : 'reservadas'} para venda
              </p>
            )}
            {produto.reservados_venda > 0 && (
              <p className="text-sm text-texto-suave tabular-nums">
                {produto.reservados_venda === 1
                  ? '1 reservado em venda'
                  : `${produto.reservados_venda} reservados em venda`}
              </p>
            )}
            {produto.em_devolucao > 0 && (
              // SESSAO-31 (D-129): a peça devolvida esperando a decisão da logística.
              <p className="text-sm text-atencao-texto tabular-nums">
                {produto.em_devolucao === 1
                  ? '1 em decisão pós devolução'
                  : `${produto.em_devolucao} em decisão pós devolução`}
              </p>
            )}
          </div>

          {reposicao && <p className="text-sm text-texto-suave">{reposicao}</p>}

          {podeMexer && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Botao variante="secundaria" icone={<Plus />} onClick={() => aoMovimentar('entrada')}>
                Entrada
              </Botao>
              <Botao
                variante="secundaria"
                icone={<Minus />}
                onClick={() => aoMovimentar('baixa')}
                disabled={(produto.em_estoque ?? 0) === 0}
              >
                Baixa
              </Botao>
              <Botao
                variante="secundaria"
                icone={<ClipboardCheck />}
                onClick={() => aoMovimentar('contagem')}
              >
                Contagem
              </Botao>
              {aoLancar && (
                <Botao
                  variante="secundaria"
                  icone={<Factory />}
                  onClick={aoLancar}
                  className="sm:col-span-3"
                >
                  Lançar para produção
                </Botao>
              )}
            </div>
          )}

          <section aria-label="Peças deste produto" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-texto">Peça por peça</h3>
            <PecasDoProduto produtoTinyId={produto.tiny_id} agora={agora} />
          </section>

          {produto.saldo_tiny !== null && (
            <p className="text-xs text-texto-fraco tabular-nums">
              {/* D-76: a leitura da plataforma traz as duas empresas somadas (o
                  "multiempresa" que a equipe olha); o aviso cru do Tiny, só o
                  depósito Geral da fábrica. */}
              {produto.origem_leitura === 'webhook'
                ? 'No Tiny, só o depósito da fábrica: '
                : 'No Tiny, as duas empresas somadas: '}
              {formatarQuantidade(produto.saldo_tiny)}
              {idade && ` · lido ${idade}`}.
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
