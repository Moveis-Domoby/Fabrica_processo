import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { usePermissao } from '@/permissoes/usePermissao'
import { EstadoComLink } from '@/integracoes/EstadoComLink'
import { CHAVE_INTEGRACOES } from '@/integracoes/api'
import { reenviarEntregaTiny, situacaoEntregaTiny } from './api'

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/**
 * "Entregue vai ao Tiny" (SESSAO-30 · D-113): a chave que faz a entrega registrada
 * na plataforma (e o desfazer) mudar a situação do pedido no Tiny, pela fila do banco.
 * ↪️ SESSAO-87 (o dono, 17/12 17:39): a chave mora em Configurações › Integrações —
 * nos Caminhões fica só o estado e o link, sem botão. A situação vem na abertura da
 * tela dos Caminhões (SESSAO-55: uma requisição); esta consulta acha o dado guardado.
 */
export function CartaoEntregaTiny({ pronto = true }: { pronto?: boolean }) {
  const { data: s, isPending } = useQuery({
    queryKey: ['tiny-entrega'],
    queryFn: situacaoEntregaTiny,
    enabled: pronto,
    staleTime: Infinity,
  })
  if (isPending || !s) return null
  const ligada = Boolean(s.ligado_desde)
  const texto = ligada
    ? `Ligado desde ${quando(s.ligado_desde!)}: a entrega registrada aqui deixa o pedido "Entregue" no Tiny, e o desfazer volta.`
    : 'Desligado: a entrega registrada aqui vale só na plataforma.'
  return (
    <EstadoComLink titulo="Entregue vai ao Tiny" ligado={ligada} texto={texto} bloco="tiny">
      {s.parados.length > 0 && (
        <span className="text-sm font-medium text-danificado-texto">
          {s.parados.length} pedido(s) que o Tiny não aceitou depois de 8 tentativas.
        </span>
      )}
    </EstadoComLink>
  )
}

/**
 * SESSAO-87: os pedidos que o Tiny não aceitou, com o "Mandar de novo" (só o dono) —
 * em Integrações, lidos só no clique (a contagem vem na leitura da tela).
 */
export function ParadosEntregaTiny() {
  const { pode } = usePermissao()
  const mandaNoTiny = pode('super.tiny')
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const { data: s, isPending, isError, error } = useQuery({
    queryKey: ['tiny-entrega'],
    queryFn: situacaoEntregaTiny,
    staleTime: Infinity,
  })
  const reenviar = useMutation({
    mutationFn: reenviarEntregaTiny,
    onSuccess: async () => {
      notificar({ titulo: 'Mandado de novo ao Tiny', tom: 'perfeito' })
      await clienteQuery.invalidateQueries({ queryKey: ['tiny-entrega'] })
      await clienteQuery.invalidateQueries({ queryKey: CHAVE_INTEGRACOES })
    },
    onError: (erro) =>
      notificar({
        titulo: 'Não deu certo',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })

  if (isError) return <p className="text-sm text-danificado-texto">{error.message}</p>
  if (isPending) return <p className="text-sm text-texto-suave">Carregando os pedidos parados…</p>
  if (!s || s.parados.length === 0) return <p className="text-sm text-texto-suave">Nenhum pedido parado.</p>
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-danificado-texto">O Tiny não aceitou depois de 8 tentativas:</p>
      <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda px-3">
        {s.parados.map((p) => (
          <li key={p.pedido_id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="font-medium tabular-nums">Pedido {p.numero}</span>
            <span className="text-texto-suave">→ {p.situacao}</span>
            <span className="flex-1 text-texto-fraco">{p.erro}</span>
            {mandaNoTiny && (
              <Botao
                variante="fantasma"
                tamanho="sm"
                icone={<RefreshCw />}
                carregando={reenviar.isPending && reenviar.variables === p.pedido_id}
                onClick={() => reenviar.mutate(p.pedido_id)}
              >
                Mandar de novo
              </Botao>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
