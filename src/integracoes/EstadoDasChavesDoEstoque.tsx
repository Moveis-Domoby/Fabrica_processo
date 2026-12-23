import { useQuery } from '@tanstack/react-query'
import { abrirIntegracoes, CHAVE_INTEGRACOES, dataCurta } from './api'
import { EstadoComLink } from './EstadoComLink'

/**
 * SESSAO-87: as duas chaves que saíram de Configurações › Estoque (o saldo com o
 * Tiny e a reposição automática) aparecem na aba "Mínimos e reposição" só com o
 * estado e o link para Integrações. Uma leitura no clique da aba — a mesma porta
 * (e o mesmo guardado) de Integrações; quem não configura o estoque não vê.
 */
export function EstadoDasChavesDoEstoque() {
  const { data } = useQuery({ queryKey: CHAVE_INTEGRACOES, queryFn: abrirIntegracoes, staleTime: 60_000 })
  if (!data?.tiny_estoque || !data.reposicao) return null
  const tiny = data.tiny_estoque
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      <EstadoComLink
        titulo="Saldo do estoque com o Tiny"
        ligado={Boolean(tiny.ligado_desde)}
        texto={
          tiny.ligado_desde
            ? `Ligado desde ${dataCurta(tiny.ligado_desde)}${tiny.parados ? ` · ${tiny.parados} produto(s) parado(s) com erro` : ''}`
            : 'Desligado: o número daqui não conversa com o Tiny'
        }
        bloco="tiny"
      />
      <EstadoComLink
        titulo="Reposição automática"
        ligado={data.reposicao.ligada}
        texto={data.reposicao.ligada ? 'Ligada: o que fica abaixo do mínimo vira card de reposição no PCP' : 'Desligada: a logística lança para produção à mão'}
        bloco="sozinho"
      />
    </div>
  )
}
