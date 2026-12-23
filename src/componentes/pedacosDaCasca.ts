import { pedacoDaCasca } from '@/lib/pedacoDaCasca'

/**
 * SESSAO-90 · os pedaços que saíram da casca (a lista num lugar só). A casca
 * monta cada um quando há o que mostrar e pede todos ao navegador quando ele
 * fica parado depois da abertura (`baixarQuandoParado` no `Layout`), para o
 * primeiro clique não esperar.
 */

/** O painel do sino (a lista e os botões) — o botão com o número fica na casca. */
export const painelDoSino = pedacoDaCasca(() => import('@/notificacoes/PainelDoSino'), 'PainelDoSino')

/** A bolinha do "em execução agora" (com a janela da tarefa) — só quando algo conta tempo. */
export const bolhaExecucao = pedacoDaCasca(() => import('@/afazeres/BolhaExecucao'), 'BolhaExecucao')

/** A bolinha das sugestões (fixa no canto: chega logo depois, sem empurrar nada). */
export const bolhaSugestao = pedacoDaCasca(() => import('@/tech/BolhaSugestao'), 'BolhaSugestao')

/** O pedido de troca de senha (urgente, do administrador) — só com pedido em aberto. */
export const alertaTrocaSenha = pedacoDaCasca(() => import('@/notificacoes/AlertaTrocaSenha'), 'AlertaTrocaSenha')

/** "Ainda tem alguém neste card?" — só com aviso em aberto. */
export const alertaCardEsquecido = pedacoDaCasca(
  () => import('@/notificacoes/AlertaCardEsquecido'),
  'AlertaCardEsquecido',
)

/** Os pedaços que a casca de quem está logado pede quando o navegador fica parado. */
export const PEDACOS_DA_CASCA_LOGADA = [painelDoSino, bolhaSugestao, bolhaExecucao, alertaCardEsquecido]
