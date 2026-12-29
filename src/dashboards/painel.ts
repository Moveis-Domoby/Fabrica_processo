import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSessao } from '@/autenticacao/sessao-contexto'
import {
  PAINEL_PADRAO,
  chaveVisualizacoes,
  listarVisualizacoes,
  normalizarConfiguracao,
} from '@/dashboards/api'
import type {
  ConfiguracaoPainel,
  PedidoDoPainel,
  PeriodoDash,
  TelaDash,
  VisualizacaoSalva,
} from '@/dashboards/api'

/**
 * O estado do painel de cada tela de dashboard (SESSAO-16).
 *
 * Os filtros vivem na URL (?dias=7&setor=3&tempo=util&v=12): trocar de tela
 * não os perde, a visualização salva vira um link aplicável (?v=id) e a Visão
 * do dia da TV do galpão tem URL fixa e limpa. Precedência: parâmetro explícito
 * na URL > visualização selecionada > painel padrão. Mexer num filtro NÃO
 * desmarca a visualização — o gesto "Atualizar a selecionada" grava por cima.
 */
export function usePainelDash(tela: TelaDash, opcoes?: { comPorta?: boolean }) {
  const { perfil } = useSessao()
  const clienteQuery = useQueryClient()
  const navigate = useNavigate()
  const [parametros, definirParametros] = useSearchParams()

  // SESSAO-32 (Lei §3): as visualizações salvas são da própria pessoa e só
  // mudam pelo gesto dela (salvar/excluir invalida) — lidas uma vez por
  // abertura, não a cada painel que abre.
  // SESSAO-55 (Lei §2): na tela que tem porta de abertura (`comPorta`), as
  // visualizações vêm junto com os dados da tela — esta consulta só liga depois
  // de a porta guardá-las (acha o dado e não pede de novo; relê no salvar/excluir).
  const chave = chaveVisualizacoes(perfil?.id)
  const jaGuardadas = clienteQuery.getQueryData(chave) !== undefined
  const { data: visualizacoes = [] } = useQuery({
    queryKey: chave,
    queryFn: () => listarVisualizacoes(perfil!.id),
    enabled: perfil !== null && (!opcoes?.comPorta || jaGuardadas),
    staleTime: Infinity,
  })

  // O que o endereço diz, cru — é o que a porta de abertura recebe (o banco
  // resolve com a mesma precedência do `config` abaixo).
  const pedido: PedidoDoPainel = useMemo(() => {
    const dias = parametros.get('dias')
    const setor = parametros.get('setor')
    const v = parametros.get('v') ?? ''
    return {
      dias: dias !== null && Number(dias) > 0 ? Number(dias) : null,
      setorDito: setor !== null,
      setorId: setor === null || setor === 'todos' ? null : Number(setor) || null,
      v: /^[1-9][0-9]*$/.test(v) ? Number(v) : null,
    }
  }, [parametros])

  const idSelecionada = parametros.get('v') ?? ''
  const selecionada: VisualizacaoSalva | null =
    visualizacoes.find((v) => String(v.id) === idSelecionada) ?? null

  const config: ConfiguracaoPainel = useMemo(() => {
    const base = selecionada
      ? normalizarConfiguracao(selecionada.configuracao)
      : { ...PAINEL_PADRAO, tela }
    const dias = parametros.get('dias')
    const setor = parametros.get('setor')
    const tempo = parametros.get('tempo')
    return {
      tela,
      periodoDias: dias !== null && Number(dias) > 0 ? Number(dias) : base.periodoDias,
      setorId:
        setor === null ? base.setorId : setor === 'todos' ? null : Number(setor) || null,
      tempo: tempo === 'bruto' ? 'bruto' : tempo === 'util' ? 'util' : base.tempo,
    }
  }, [selecionada, parametros, tela])

  // O relógio do painel: [agora - N dias, agora).
  const periodo: PeriodoDash = useMemo(() => {
    const ate = new Date()
    const de = new Date(ate.getTime() - config.periodoDias * 86_400_000)
    return { de: de.toISOString(), ate: ate.toISOString() }
  }, [config.periodoDias])

  function mudar(parcial: Partial<Pick<ConfiguracaoPainel, 'periodoDias' | 'setorId' | 'tempo'>>) {
    const proximos = new URLSearchParams(parametros)
    if (parcial.periodoDias !== undefined) proximos.set('dias', String(parcial.periodoDias))
    if (parcial.setorId !== undefined)
      proximos.set('setor', parcial.setorId === null ? 'todos' : String(parcial.setorId))
    if (parcial.tempo !== undefined) proximos.set('tempo', parcial.tempo)
    definirParametros(proximos, { replace: true })
  }

  /** Aplicar uma visualização leva à TELA dela, com os filtros dela. */
  function aplicarVisualizacao(id: string) {
    if (!id) {
      // SESSAO-98: a aba fica (a lista de Execuções mora numa aba de Tempos de produção)
      const aba = parametros.get('aba')
      definirParametros(new URLSearchParams(aba ? { aba } : {}), { replace: true })
      return
    }
    const alvo = visualizacoes.find((v) => String(v.id) === id)
    if (!alvo) return
    const cfg = normalizarConfiguracao(alvo.configuracao)
    if (cfg.tela === 'tempos-de-producao') {
      // SESSAO-43 (F5): a visualização de "Tempo por setor" abre a aba Período
      // com o período e o setor dela (a tela nova guarda os filtros no endereço).
      const p = new URLSearchParams({ aba: 'periodo', p: [7, 30, 90].includes(cfg.periodoDias) ? String(cfg.periodoDias) : '7' })
      if (cfg.setorId !== null) p.set('setor', String(cfg.setorId))
      navigate(`/dashboards/tempos-de-producao?${p.toString()}`)
      return
    }
    // ↪️ SESSAO-98: Pessoas virou a aba Execuções de Tempos de produção e Qualidade
    // saiu (o que ela mostrava está na parte "Onde a peça sai com problema" de Motivos)
    if (cfg.tela === 'pessoas') {
      navigate(`/dashboards/tempos-de-producao?aba=execucoes&v=${id}`)
      return
    }
    if (cfg.tela === 'qualidade') {
      navigate(`/dashboards/motivos?dias=${cfg.periodoDias}#qualidade`)
      return
    }
    navigate(`/dashboards/${cfg.tela}?v=${id}`)
  }

  return { perfil, config, periodo, pedido, visualizacoes, selecionada, mudar, aplicarVisualizacao }
}
