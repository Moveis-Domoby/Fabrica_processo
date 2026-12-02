import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Info, Repeat, Search, Undo2 } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { chaveDoGesto } from '@/rotas/api'
import type { EscolhaDoTiny } from '@/logistica/api'
import { RELER_TROCA, avaliarTroca, faltaEscolhaTiny, kn, trocarPecas } from '../troca'
import { EscolhaDaTroca } from './EscolhaDaTroca'

/**
 * SESSAO-59: "Trocar com peça de outro pedido". A pessoa diz o número do outro
 * pedido; a janela mostra as peças desse móvel nele (k/n, setor · etapa, quem
 * está nela), o resumo de quem fica com qual (com as entregas previstas), o
 * motivo opcional e, se couber, a escolha do Tiny. Só o dono de cada peça
 * muda — cada uma continua onde está. Lê ao abrir e quando o pedido é achado.
 */
export function ModalTrocarPeca({
  cardId,
  aoFechar,
}: {
  cardId: number | null
  aoFechar: () => void
}) {
  return (
    <Modal
      aberto={cardId !== null}
      aoFechar={(v) => !v && aoFechar()}
      tamanho="md"
      titulo="Trocar com peça de outro pedido"
    >
      {cardId !== null && <Conteudo key={cardId} cardId={cardId} aoFechar={aoFechar} />}
    </Modal>
  )
}

function Conteudo({ cardId, aoFechar }: { cardId: number; aoFechar: () => void }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [chave] = useState(() => chaveDoGesto())
  const [numeroTexto, setNumeroTexto] = useState('')
  const [escolhaFeita, setEscolhida] = useState<number | null>(null)
  const [motivo, setMotivo] = useState('')
  const [escolhaTiny, setEscolhaTiny] = useState<EscolhaDoTiny | null>(null)
  const [erro, setErro] = useState('')

  const inicio = useQuery({
    queryKey: ['troca-origem', cardId],
    queryFn: () => avaliarTroca(cardId, null),
    staleTime: 0,
    gcTime: 0,
  })
  const origem = inicio.data?.origem
  // o mesmo jeito da janela de liberar peça: lê quando a pessoa para de digitar
  const numero = Number(useDebouncedValue(numeroTexto.replace(/\D/g, ''), 350)) || null
  const busca = useQuery({
    queryKey: ['troca-destino', cardId, numero],
    queryFn: () => avaliarTroca(cardId, numero),
    enabled: inicio.data?.ok === true && numero !== null,
    staleTime: 0,
  })
  const av = busca.data
  const candidatas = av?.ok ? (av.candidatas ?? []) : []
  // uma só: já vem marcada; mais de uma: a pessoa escolhe
  const escolhida =
    escolhaFeita !== null && candidatas.some((c) => c.peca_id === escolhaFeita)
      ? escolhaFeita
      : candidatas.length === 1
        ? candidatas[0].peca_id
        : null
  const peca = candidatas.find((c) => c.peca_id === escolhida) ?? null
  const pode =
    !!origem &&
    peca !== null &&
    !faltaEscolhaTiny(candidatas, escolhida, escolhaTiny) &&
    motivo.trim().length <= 300

  const trocar = useMutation({
    mutationFn: () =>
      trocarPecas({
        pecaA: cardId,
        pecaB: peca!.peca_id,
        numeroA: origem!.numero,
        numeroB: peca!.numero,
        motivo,
        chave,
        tiny: (peca?.tiny?.length ?? 0) > 0 ? escolhaTiny : null,
      }),
    onSuccess: async (r) => {
      notificar({
        titulo: r.repetido ? 'Essa troca já tinha sido feita' : 'Peças trocadas',
        descricao: r.repetido
          ? undefined
          : `O ${peca!.numero} ficou com esta peça e o ${origem!.numero} com a ${kn(peca!)} dele — cada uma onde estava.`,
        tom: 'perfeito',
      })
      aoFechar()
      await Promise.all(RELER_TROCA.map((queryKey) => clienteQuery.invalidateQueries({ queryKey })))
    },
    onError: (e) => setErro(e instanceof Error ? e.message : 'Não deu para trocar. Tente de novo.'),
  })

  if (inicio.isPending) return <p className="text-sm text-texto-fraco">Carregando…</p>
  if (inicio.isError)
    return (
      <p role="alert" className="text-sm text-danificado-forte">
        {inicio.error instanceof Error ? inicio.error.message : 'Não deu para carregar.'}
      </p>
    )
  if (!origem) return null

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (pode && !trocar.isPending) trocar.mutate()
      }}
    >
      <p className="text-sm text-texto">
        <span className="font-semibold">{origem.descricao ?? 'Peça'}</span>{' '}
        <span className="tabular-nums">({kn(origem)})</span> do pedido {origem.numero}
        {origem.onde ? ` · ${origem.onde}` : ''}
        {origem.pronta ? ' (pronta)' : ''}.
      </p>

      {!inicio.data?.ok ? (
        <p className="flex items-start gap-2 rounded-dm border border-borda bg-superficie-sutil p-3 text-sm text-texto">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {inicio.data?.motivo}
        </p>
      ) : (
        <>
          <p className="text-xs text-texto-suave">
            Troca-se só o pedido dono das duas peças iguais: cada uma continua onde está, com quem
            está nela. Nenhum pedido volta ao PCP.
          </p>
          <div className="flex flex-col gap-2">
            <Campo
              rotulo="Com qual pedido?"
              prefixo={<Search />}
              inputMode="numeric"
              placeholder="Número do pedido"
              value={numeroTexto}
              onChange={(e) => {
                setNumeroTexto(e.target.value)
                setEscolhida(null)
                setEscolhaTiny(null)
                setErro('')
              }}
              autoFocus
            />
            {numero !== null && busca.isFetching && (
              <p className="text-sm text-texto-fraco">Procurando o pedido {numero}…</p>
            )}
            {numero !== null && !busca.isFetching && av && !av.ok && (
              <p className="rounded-dm border border-atencao-borda bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto">
                {av.motivo}
              </p>
            )}
            {busca.isError && (
              <p className="text-sm text-atencao-texto">
                Não deu para procurar o pedido agora — tente de novo.
              </p>
            )}
            {av?.ok && av.destino && (
              <p className="text-sm text-texto-suave">
                Pedido {av.destino.numero}
                {av.destino.cliente ? ` — ${av.destino.cliente}` : ''}
              </p>
            )}
          </div>

          {av?.ok && candidatas.length > 0 && (
            <EscolhaDaTroca
              origem={origem}
              candidatas={candidatas}
              escolhida={escolhida}
              aoEscolher={(id) => {
                setEscolhida(id)
                setEscolhaTiny(null)
                setErro('')
              }}
              entregaDestino={av.destino?.entrega_prevista}
              escolhaTiny={escolhaTiny}
              aoEscolherTiny={setEscolhaTiny}
              tinyLigado={av.tiny_ligado !== false}
            />
          )}

          {peca && (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-texto">
              Motivo (opcional)
              <textarea
                className="min-h-20 rounded-dm border border-borda-forte bg-superficie p-2 text-base font-normal text-texto placeholder:text-texto-fraco"
                maxLength={300}
                placeholder="Ex.: o cliente do outro pedido tem entrega marcada antes"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </label>
          )}
        </>
      )}

      {erro && (
        <p role="alert" className="text-sm text-danificado-forte">
          {erro}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Botao
          type="button"
          variante="secundaria"
          tamanho="lg"
          icone={<Undo2 />}
          disabled={trocar.isPending}
          onClick={aoFechar}
        >
          {inicio.data?.ok ? 'Cancelar' : 'Fechar'}
        </Botao>
        {inicio.data?.ok && (
          <Botao type="submit" tamanho="lg" icone={<Repeat />} disabled={!pode} carregando={trocar.isPending}>
            Trocar
          </Botao>
        )}
      </div>
    </form>
  )
}
