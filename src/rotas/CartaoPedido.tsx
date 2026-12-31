import { memo, type MouseEvent, type ReactNode } from 'react'
import { MapPin, MapPinCheck, MapPinOff, MapPinPen, Package, RotateCw } from 'lucide-react'
import { AVISO_PONTO_APROXIMADO, dataLegivel, enderecoLegivel } from './api'
import type { EntregueEmParte, EstadoPedido, ItemPedido, PontoAproximado, VoltaDeRota } from './api'
import type { SeloEndereco } from './enderecoDoPedido'
import { SeloEnderecoAlterado } from './SeloEnderecoAlterado'
import { SeloEntregueEmParte } from './SeloEntregueEmParte'
import { SeloEstado } from './SeloEstado'
import { BolinhasDoPedido } from '@/setores/BolinhasDoPedido'
import type { BolinhaDoPedido } from '@/setores/bolinhas'
import { SelosPedidoEsquecido } from './SelosPedidoEsquecido'
import { SeloClienteRemovido } from './avisoEntrega/AvisosDaRota'
import { AVISO_BUSCA_SEM_RESPOSTA, tentarDeNovo, useEstadoDaBusca } from './estadoDaBusca'

/** SESSAO-57: o aviso do pino marcado à mão no centro da cidade (o texto da tela). */
const AVISO_PINO_NO_CENTRO = 'O pino foi salvo no centro da cidade, não na casa — confira o ponto'

export interface DadosCartaoPedido {
  numero: number
  cliente_nome: string
  endereco: string | null
  numero_endereco: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  total_unidades: number
  itens: ItemPedido[]
  data_prevista: string | null
  geo_chave: string | null
  geo_resolvido: boolean | null
  /** SESSAO-56: o endereço que vai à busca — para o "Tentar de novo" do cartão. */
  endereco_geocodificavel?: string | null
  /** SESSAO-45: o ponto foi marcado à mão pela logística. */
  geo_manual?: boolean
  /** SESSAO-45 · ajuste: a rua não foi achada — o ponto veio do CEP, do bairro ou da cidade. */
  geo_aproximado?: PontoAproximado | null
  /** SESSAO-38 (D-156): pronto, em produção ou ainda no PCP. */
  estado?: EstadoPedido | null
  unidades_prontas?: number
  /** SESSAO-50 (bloco C): o endereço foi mudado na plataforma — o selo, com o original do Tiny. */
  endereco_plataforma?: SeloEndereco | null
  /** SESSAO-53: o pedido já teve uma parte entregue — "Entregue em parte (N de M)". */
  entregue_em_parte?: EntregueEmParte | null
  /** SESSAO-79: o transporte que não é entrega própria, há quantos dias está pronto e a última volta de rota. */
  transporte?: string | null
  pronto_ha_dias?: number | null
  nao_entregue?: VoltaDeRota | null
  /** SESSAO-80: o cliente saiu da rota por não confirmar a mensagem da véspera (até ser programado de novo). */
  aviso_cliente?: { dia: string; respondido_em?: string; conversa_id?: number } | null
  /** SESSAO-100: as bolinhas do setor — onde estão as peças que faltam entregar. */
  setores?: BolinhaDoPedido[] | null
}

/**
 * O pedido na Programação (D-111): número, previsão, cliente, endereço e
 * SEMPRE os móveis com a quantidade — "se eu não sei quantos itens vão no
 * caminhão, não faz sentido montar um caminhão". O frete nunca aparece (D-63).
 * `selo` (sugestão, distância…) é da tela que usa o cartão. ↪️ SESSAO-38
 * (D-156): o cartão diz se o pedido está pronto, em produção ou ainda no PCP —
 * agora todos entram na rota.
 */
export const CartaoPedido = memo(function CartaoPedido({
  pedido,
  selo,
  aoMarcarNoMapa,
  aoEditarEndereco,
  pinoNoCentro = false,
}: {
  pedido: DadosCartaoPedido
  selo?: ReactNode
  /**
   * SESSAO-57 (frente 3 — o 13840): o ponto foi marcado à mão no MESMO ponto
   * aproximado da cidade (ninguém arrastou) — o cartão avisa para conferir.
   */
  pinoNoCentro?: boolean
  /**
   * SESSAO-45 (pedido do dono): abre a janela de marcar/acertar o ponto do
   * endereço no mapa — só a logística (quem vê a Programação) recebe.
   */
  aoMarcarNoMapa?: () => void
  /**
   * SESSAO-50 (bloco C — pedido do dono): abre a janela "Editar endereço" do
   * pedido (o endereço de entrega + o pino) — só a logística recebe.
   */
  aoEditarEndereco?: () => void
}) {
  const marcar = aoMarcarNoMapa
    ? (e: MouseEvent<HTMLButtonElement>) => {
        // o cartão mora dentro do rótulo da seleção (aba Programar): o toque não marca o pedido
        e.preventDefault()
        e.stopPropagation()
        aoMarcarNoMapa()
      }
    : undefined
  const editar = aoEditarEndereco
    ? (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault()
        e.stopPropagation()
        aoEditarEndereco()
      }
    : undefined
  const itens = pedido.itens ?? []
  // SESSAO-56: a busca de endereço não respondeu — o cartão avisa em vez de "procurar" para sempre
  const busca = useEstadoDaBusca()
  const semPonto = pedido.geo_resolvido === null && !!pedido.geo_chave
  const tentando = !!pedido.geo_chave && busca.tentando.has(pedido.geo_chave)
  const tentar =
    pedido.geo_chave && pedido.endereco_geocodificavel
      ? (e: MouseEvent<HTMLButtonElement>) => {
          e.preventDefault()
          e.stopPropagation()
          void tentarDeNovo({ chave: pedido.geo_chave!, endereco: pedido.endereco_geocodificavel! })
        }
      : undefined
  // ajuste do dono (05/11): a rua não achada vira o ponto da cidade, com o aviso para ajustar o pino
  const aproximado = pedido.geo_manual ? null : (pedido.geo_aproximado ?? null)
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="font-semibold text-texto tabular-nums">Pedido {pedido.numero}</span>
        {/* SESSAO-100: em que setor e etapa estão as peças (o balão diz o nome) */}
        <BolinhasDoPedido setores={pedido.setores} />
        <SeloEstado
          estado={pedido.estado}
          prontas={pedido.unidades_prontas}
          total={pedido.total_unidades}
        />
        {/* SESSAO-53: o mesmo selo do PCP e da ficha — o resto do pedido é o que se programa */}
        <SeloEntregueEmParte parcial={pedido.entregue_em_parte} />
        <span className="text-sm text-texto-suave tabular-nums">
          {pedido.total_unidades} {pedido.total_unidades === 1 ? 'peça' : 'peças'} · previsão{' '}
          {dataLegivel(pedido.data_prevista)}
        </span>
        {selo}
      </span>
      {/* SESSAO-79: o pedido que não pode ficar esquecido (transporte, pronto há N dias, não entregue) */}
      <SelosPedidoEsquecido
        transporte={pedido.transporte}
        prontoHaDias={pedido.pronto_ha_dias}
        naoEntregue={pedido.nao_entregue}
        dataPrevista={pedido.data_prevista}
      />
      {/* SESSAO-80: "Cliente removido da rota por falar que não confirma a rota…" */}
      <SeloClienteRemovido aviso={pedido.aviso_cliente} />
      <span className="truncate text-sm text-texto">{pedido.cliente_nome || 'Sem cliente'}</span>
      <span className="text-sm text-texto-suave">{enderecoLegivel(pedido)}</span>
      {pedido.endereco_plataforma && <SeloEnderecoAlterado selo={pedido.endereco_plataforma} />}
      {itens.length > 0 ? (
        <ul className="mt-1 flex flex-col gap-0.5 border-l-2 border-borda pl-2" aria-label={`Itens do pedido ${pedido.numero}`}>
          {itens.map((item, i) => (
            <li key={i} className="flex items-start gap-1.5 text-xs text-texto">
              <Package aria-hidden className="mt-0.5 size-3.5 shrink-0 text-texto-suave" />
              <span className="tabular-nums">
                <strong>{item.quantidade}×</strong> {item.descricao}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-xs text-texto-fraco">Sem móveis no pedido (só frete ou serviço)</span>
      )}
      {pedido.geo_resolvido === false && (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-atencao-texto">
          <span className="inline-flex items-center gap-1">
            <MapPinOff aria-hidden className="size-3.5 shrink-0" />
            {!pedido.endereco?.trim() && !pedido.cidade?.trim()
              ? 'Endereço incompleto no cadastro (sem rua e sem cidade) — complete no Tiny'
              : 'Ainda sem ponto no mapa da rota — o Google Maps vai pelo endereço'}
          </span>
          {marcar && (
            <button
              type="button"
              onClick={marcar}
              className="inline-flex min-h-toque-md items-center gap-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2.5 font-semibold text-atencao-texto hover:brightness-95"
            >
              <MapPin aria-hidden className="size-3.5" />
              Marcar no mapa
            </button>
          )}
        </span>
      )}
      {pedido.geo_resolvido === true && aproximado && (
        <span
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto"
        >
          <span className="inline-flex items-start gap-1">
            <MapPinOff aria-hidden className="mt-px size-3.5 shrink-0" />
            {AVISO_PONTO_APROXIMADO}
          </span>
          {marcar && (
            <button
              type="button"
              onClick={marcar}
              className="inline-flex min-h-toque-md items-center gap-1 rounded-dm border border-atencao-borda bg-superficie px-2.5 font-semibold text-atencao-texto hover:brightness-95"
            >
              <MapPin aria-hidden className="size-3.5" />
              Ajustar o pino
            </button>
          )}
        </span>
      )}
      {pedido.geo_resolvido === true && !aproximado && pinoNoCentro && (
        <span
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto"
        >
          <span className="inline-flex items-start gap-1">
            <MapPinOff aria-hidden className="mt-px size-3.5 shrink-0" />
            {AVISO_PINO_NO_CENTRO}
          </span>
          {marcar && (
            <button
              type="button"
              onClick={marcar}
              className="inline-flex min-h-toque-md items-center gap-1 rounded-dm border border-atencao-borda bg-superficie px-2.5 font-semibold text-atencao-texto hover:brightness-95"
            >
              <MapPin aria-hidden className="size-3.5" />
              Ajustar o pino
            </button>
          )}
        </span>
      )}
      {/* SESSAO-50 (bloco C): "Editar endereço" mora ao lado do "Acertar o ponto no mapa" */}
      {((pedido.geo_resolvido === true && !aproximado && !pinoNoCentro && marcar) || editar) && (
        <span className="flex flex-wrap items-center gap-x-4">
          {pedido.geo_resolvido === true && !aproximado && !pinoNoCentro && marcar && (
            <button
              type="button"
              onClick={marcar}
              className="inline-flex min-h-toque-md items-center gap-1 self-start text-left text-xs font-medium text-texto-suave underline-offset-2 hover:text-texto hover:underline"
              title={
                pedido.geo_manual
                  ? 'O ponto foi marcado à mão — ele mostra a parada no mapa da rota; o Google Maps e o Waze vão pelo endereço do cliente'
                  : 'O ponto veio da busca automática — se estiver no lugar errado, acerte aqui (o Google Maps e o Waze vão pelo endereço do cliente)'
              }
            >
              {pedido.geo_manual ? (
                <MapPinCheck aria-hidden className="size-3.5 shrink-0 text-perfeito-forte" />
              ) : (
                <MapPin aria-hidden className="size-3.5 shrink-0" />
              )}
              {pedido.geo_manual ? 'Ponto marcado à mão · acertar' : 'Acertar o ponto no mapa'}
            </button>
          )}
          {editar && (
            <button
              type="button"
              onClick={editar}
              aria-label={`Editar o endereço de entrega do pedido ${pedido.numero}`}
              className="inline-flex min-h-toque-md items-center gap-1 text-left text-xs font-medium text-texto-suave underline-offset-2 hover:text-texto hover:underline"
            >
              <MapPinPen aria-hidden className="size-3.5 shrink-0" />
              Editar endereço
            </button>
          )}
        </span>
      )}
      {semPonto && !busca.semResposta && (
        <span className="text-xs text-texto-fraco">procurando no mapa…</span>
      )}
      {semPonto && busca.semResposta && (
        <span
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto"
        >
          <span className="inline-flex items-start gap-1">
            <MapPinOff aria-hidden className="mt-px size-3.5 shrink-0" />
            {AVISO_BUSCA_SEM_RESPOSTA}
          </span>
          {marcar && (
            <button
              type="button"
              onClick={marcar}
              className="inline-flex min-h-toque-md items-center gap-1 rounded-dm border border-atencao-borda bg-superficie px-2.5 font-semibold text-atencao-texto hover:brightness-95"
            >
              <MapPin aria-hidden className="size-3.5" />
              Marcar no mapa
            </button>
          )}
          {tentar && (
            <button
              type="button"
              onClick={tentar}
              disabled={tentando}
              className="inline-flex min-h-toque-md items-center gap-1 rounded-dm border border-atencao-borda bg-superficie px-2.5 font-semibold text-atencao-texto hover:brightness-95 disabled:opacity-60"
            >
              <RotateCw aria-hidden className={tentando ? 'size-3.5 animate-spin' : 'size-3.5'} />
              {tentando ? 'Tentando…' : 'Tentar de novo'}
            </button>
          )}
        </span>
      )}
      {!pedido.geo_chave && (
        <span className="inline-flex items-center gap-1 text-xs text-atencao-texto">
          <MapPinOff aria-hidden className="size-3.5" />
          Sem endereço cadastrado
        </span>
      )}
    </span>
  )
})

