import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PackageX, RotateCcw, Undo2 } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { desfazerEntrega, listarMotivos, marcarDevolvido, marcarNaoEntregue } from './api'
import type { TipoMotivo } from './api'
import { regraDataCombinada } from './dataCombinada'
import { MOTIVO_OUTRO_MAX, motivoOutroValido } from './motivoOutro'
import { diaCurto, hojeNaFabrica } from './diaDaEntrega'

/** O pedido em que se está mexendo (o mínimo que os modais mostram). */
export interface PedidoDaEntrega {
  card_id: number
  numero: number
  cliente_nome?: string | null
}

/** Depois de qualquer gesto da entrega, o que a tela relê. */
const CHAVES_ENTREGA = [
  ['rotas'],
  ['programacao'],
  ['programadas'],
  ['entregas-do-dia'],
  ['estoque'],
  ['pedidos-lista'],
  ['pedido-ficha'],
  ['devolucoes'],
]

const TEXTOS: Record<
  Exclude<TipoMotivo, 'pausa' | 'saida'>,
  {
    titulo: string
    explica: string
    botao: string
    feito: string
    erro: string
    acao: (parametros: { cardId: number; motivoId: number; observacao?: string }) => Promise<void>
  }
> = {
  nao_entregue: {
    titulo: 'Não entregue',
    explica:
      'O pedido sai do caminhão e volta para "Programar". Os móveis continuam na ROTAS e o Tiny não muda.',
    botao: 'Marcar não entregue',
    feito: 'não entregue — volta para Programar',
    erro: 'Não deu para marcar não entregue',
    acao: marcarNaoEntregue,
  },
  desfazer_entrega: {
    titulo: 'Desfazer a entrega',
    explica:
      'Só a entrega de hoje se desfaz. Os móveis voltam para a ROTAS e o Tiny volta para a situação de antes (se ainda estiver "Entregue").',
    botao: 'Desfazer a entrega',
    feito: 'entrega desfeita',
    erro: 'Não deu para desfazer a entrega',
    acao: desfazerEntrega,
  },
  // SESSAO-31 (D-129): gesto da logística — o entregador não tem esse botão.
  devolucao: {
    titulo: 'Pedido devolvido',
    explica:
      'As peças voltam para a fábrica e ficam em "Em decisão pós devolução" (Estoque) — continuam do pedido até a logística decidir: reenviar, estoque, outro pedido, loja, danificados ou ajuste. O Tiny não muda.',
    botao: 'Marcar devolvido',
    feito: 'devolvido — as peças esperam a decisão no Estoque',
    erro: 'Não deu para marcar devolvido',
    acao: marcarDevolvido,
  },
}

/**
 * "Não entregue" e "Desfazer a entrega" (D-113/D-116): escolher o motivo numa
 * lista curta (Configurações → Utilitários) e, se quiser, escrever um detalhe.
 * Os botões de motivo são grandes — o entregador usa no celular (D-06).
 */
/**
 * SESSAO-44 (D-213): o mesmo gesto do desfazer, no nome do administrador —
 * entrega de outro dia ou a que veio do Tiny.
 */
const TEXTOS_REABRIR = {
  titulo: 'Reabrir entrega',
  explica:
    'Só o administrador reabre a entrega de outro dia ou a que veio do Tiny. O pedido e os móveis voltam; a peça do estoque volta reservada para o pedido. O Tiny só volta para a situação de antes se ainda estiver "Entregue".',
  botao: 'Reabrir entrega',
  feito: 'entrega reaberta',
  erro: 'Não deu para reabrir a entrega',
}

export function ModalMotivoEntrega({
  tipo,
  reabrir = false,
  pedido,
  pecas,
  podeProgramar = false,
  aoFechar,
}: {
  tipo: Exclude<TipoMotivo, 'pausa' | 'saida'>
  /** SESSAO-44: o desfazer como "Reabrir entrega" do administrador (só os textos mudam). */
  reabrir?: boolean
  pedido: PedidoDaEntrega | null
  /**
   * SESSAO-31 (D-129): pedido já entregue — quais peças voltaram (todas
   * marcadas de início). Só no "Pedido devolvido".
   */
  pecas?: { id: number; rotulo: string }[]
  /**
   * SESSAO-79: quem pode programar (logística e admin) vê, no "Não entregue" com a
   * data combinada, o "Já colocar na rota de dd/mm" (marcado). O entregador não.
   */
  podeProgramar?: boolean
  aoFechar: () => void
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const textos =
    reabrir && tipo === 'desfazer_entrega' ? { ...TEXTOS[tipo], ...TEXTOS_REABRIR } : TEXTOS[tipo]
  const [motivoId, setMotivoId] = useState<number | null>(null)
  // SESSAO-100 (frente 3): "Outra opção" — só no "Não entregue"; o motivo é o texto escrito
  const [outra, setOutra] = useState(false)
  const temOutra = tipo === 'nao_entregue'
  const campoRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (outra) campoRef.current?.focus()
  }, [outra])
  const [observacao, setObservacao] = useState('')
  const [escolhidas, setEscolhidas] = useState<number[]>(() => (pecas ?? []).map((p) => p.id))
  // SESSAO-79: "Para quando ficou combinado?" (só no "Não entregue") e o "Já colocar na rota"
  const [dataCombinada, setDataCombinada] = useState('')
  const [colocarNaRota, setColocarNaRota] = useState(true)
  const hoje = hojeNaFabrica()

  const { data: motivos = [], isPending } = useQuery({
    queryKey: ['motivos', tipo],
    queryFn: () => listarMotivos(tipo),
    enabled: pedido !== null,
    staleTime: 5 * 60_000,
  })

  const motivoEscolhido = outra ? null : (motivos.find((m) => m.id === motivoId) ?? null)
  // A regra da data olha o BOTÃO, não o texto: na "Outra opção" a data é sempre opcional
  const regraData =
    tipo === 'nao_entregue'
      ? outra
        ? 'opcional'
        : motivoEscolhido
          ? regraDataCombinada(motivoEscolhido.texto)
          : null
      : null
  const temMotivo = outra ? motivoOutroValido(observacao) : motivoId !== null
  const dataValendo = regraData !== null && regraData !== 'escondida' && dataCombinada ? dataCombinada : null
  const dataNoPassado = dataValendo !== null && dataValendo < hoje
  const faltaData = regraData === 'obrigatoria' && !dataValendo
  const vaiNaRota = podeProgramar && dataValendo !== null && colocarNaRota

  const confirmar = useMutation({
    mutationFn: () =>
      tipo === 'devolucao'
        ? marcarDevolvido({
            cardId: pedido!.card_id,
            motivoId: motivoId!,
            observacao,
            pecas: escolhidas,
          })
        : tipo === 'nao_entregue'
          ? marcarNaoEntregue({
              cardId: pedido!.card_id,
              motivoId: outra ? null : motivoId!,
              observacao,
              dataCombinada: dataValendo,
              colocarNaRota: vaiNaRota,
            })
          : textos.acao({ cardId: pedido!.card_id, motivoId: motivoId!, observacao }),
    onSuccess: async () => {
      const feito =
        tipo === 'nao_entregue' && dataValendo
          ? vaiNaRota
            ? `não entregue — volta na rota de ${diaCurto(dataValendo)}`
            : `não entregue — combinado para ${diaCurto(dataValendo)}`
          : textos.feito
      notificar({ titulo: `Pedido ${pedido?.numero}: ${feito}`, tom: 'perfeito' })
      aoFechar()
      await Promise.all(
        CHAVES_ENTREGA.map((queryKey) => clienteQuery.invalidateQueries({ queryKey })),
      )
    },
    onError: (erro) =>
      notificar({
        titulo: textos.erro,
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })

  return (
    <Modal
      aberto={pedido !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo={`${textos.titulo} — pedido ${pedido?.numero ?? ''}`}
      descricao={pedido?.cliente_nome ?? undefined}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (temMotivo && (!pecas || escolhidas.length > 0) && !faltaData && !dataNoPassado)
            confirmar.mutate()
        }}
      >
        <p className="text-sm text-texto-suave">{textos.explica}</p>
        {pecas && pecas.length > 0 && (
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium text-texto">Quais peças voltaram</legend>
            {pecas.map((p) => (
              <label
                key={p.id}
                className="flex min-h-toque-md cursor-pointer items-center gap-2 text-sm text-texto"
              >
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--dm-acao)]"
                  checked={escolhidas.includes(p.id)}
                  onChange={() =>
                    setEscolhidas((atual) =>
                      atual.includes(p.id) ? atual.filter((x) => x !== p.id) : [...atual, p.id],
                    )
                  }
                />
                {p.rotulo}
              </label>
            ))}
          </fieldset>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-texto">Motivo</legend>
          {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {motivos.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={!outra && motivoId === m.id}
                onClick={() => {
                  setMotivoId(m.id)
                  setOutra(false)
                }}
                className={cn(
                  'min-h-12 rounded-dm border px-3 py-2 text-left text-sm transition-colors',
                  !outra && motivoId === m.id
                    ? 'border-acao-ativa bg-acao/15 font-medium text-texto'
                    : 'border-borda bg-superficie text-texto hover:bg-superficie-sutil',
                )}
              >
                {m.texto}
              </button>
            ))}
            {/* SESSAO-100: sempre o último, fixo na tela (não é linha de Configurações) */}
            {temOutra && !isPending && (
              <button
                type="button"
                aria-pressed={outra}
                onClick={() => setOutra(true)}
                className={cn(
                  'min-h-12 rounded-dm border px-3 py-2 text-left text-sm transition-colors',
                  outra
                    ? 'border-acao-ativa bg-acao/15 font-medium text-texto'
                    : 'border-borda bg-superficie text-texto hover:bg-superficie-sutil',
                )}
              >
                Outra opção
              </button>
            )}
          </div>
        </fieldset>
        {regraData !== null && regraData !== 'escondida' && (
          <div className="flex flex-col gap-2">
            <Campo
              type="date"
              rotulo={
                regraData === 'obrigatoria'
                  ? 'Para quando ficou combinado?'
                  : 'Para quando ficou combinado? (opcional)'
              }
              ajuda="Vira a data de entrega do pedido aqui na plataforma (o Tiny não muda)."
              min={hoje}
              required={regraData === 'obrigatoria'}
              value={dataCombinada}
              onChange={(e) => setDataCombinada(e.target.value)}
              erro={dataNoPassado ? 'A data combinada é de hoje em diante.' : undefined}
            />
            {podeProgramar && dataValendo && !dataNoPassado && (
              <label className="flex min-h-toque-md cursor-pointer items-start gap-2 text-sm text-texto">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-[var(--dm-acao)]"
                  checked={colocarNaRota}
                  onChange={(e) => setColocarNaRota(e.target.checked)}
                />
                <span>
                  Já colocar na rota de {diaCurto(dataValendo)}
                  <span className="block text-xs text-texto-suave">
                    No mesmo caminhão e na mesma rota de onde saiu, no fim da ordem.
                  </span>
                </span>
              </label>
            )}
          </div>
        )}
        <Campo
          ref={campoRef}
          rotulo={outra ? 'Qual foi o motivo?' : 'Detalhe (opcional)'}
          placeholder={outra ? 'Ex.: o portão estava fechado e ninguém atendeu' : 'Ex.: volta amanhã depois das 10h'}
          required={outra}
          maxLength={outra ? MOTIVO_OUTRO_MAX : undefined}
          ajuda={outra ? 'Obrigatório — pelo menos 3 letras ou números.' : undefined}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Botao
            type="submit"
            icone={
              tipo === 'nao_entregue' ? (
                <RotateCcw />
              ) : tipo === 'devolucao' ? (
                <PackageX />
              ) : (
                <Undo2 />
              )
            }
            disabled={
              !temMotivo ||
              (pecas !== undefined && escolhidas.length === 0) ||
              faltaData ||
              dataNoPassado
            }
            carregando={confirmar.isPending}
          >
            {textos.botao}
          </Botao>
          <Botao type="button" variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
        </div>
      </form>
    </Modal>
  )
}

/**
 * "Pedido devolvido" — ↩️ SESSAO-31 (D-129): da LOGÍSTICA, com motivo da lista
 * (Configurações → Utilitários → Motivos). As peças ficam em decisão no Estoque.
 */
export function ModalDevolvido({
  pedido,
  pecas,
  aoFechar,
}: {
  pedido: PedidoDaEntrega | null
  pecas?: { id: number; rotulo: string }[]
  aoFechar: () => void
}) {
  return <ModalMotivoEntrega tipo="devolucao" pedido={pedido} pecas={pecas} aoFechar={aoFechar} />
}
