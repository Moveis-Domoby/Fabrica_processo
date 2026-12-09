import { assinar } from '@/chat/midia/armario'
import { criarLinks } from '@/chat/midia/links'

/** O armário privado dos anexos dos cards. */
export const ARMARIO_ANEXOS = 'plt-anexos'

/**
 * SESSAO-73: os links dos anexos dos cards, EM LOTE — o mesmo assinador do
 * chat, no armário dos cards. Todas as capas do quadro (todas as colunas e o
 * "Ver mais") e a grade da janela saem numa ida só por desenho (Lei §2).
 */
export const {
  contagem: contagemDosAnexos,
  useLink: useLinkDoAnexo,
  tentarDeNovo: tentarAnexoDeNovo,
  zerarLinks: zerarLinksDosAnexos,
} = criarLinks((caminhos) => assinar(caminhos, ARMARIO_ANEXOS))
