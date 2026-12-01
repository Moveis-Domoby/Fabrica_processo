import type { PropsEncaixe } from './contrato'

/**
 * ENCAIXE DA FRENTE DE EMOJIS E FIGURINHAS (SESSAO-60 deixa vazio).
 * Preencher: o botão que abre o seletor (por `lazy`) e insere com
 * `props.inserirTexto(emoji)`; a figurinha sai por `props.enviar({ tipo:
 * 'figurinha', texto: '', dados })`. Vazio = não desenha nada.
 */
export function EncaixeEmoji(props: PropsEncaixe) {
  void props
  return null
}

/**
 * O "+" da barra de reações rápidas abre o seletor completo. Enquanto a
 * frente de emojis não ligar, o "+" NÃO aparece (nenhum botão sem efeito).
 * Ligar = trocar para `true` e preencher `SeletorDeReacao` (escolhe um emoji
 * e chama `aoEscolher`).
 */
export const TEM_SELETOR_DE_REACAO = false

export function SeletorDeReacao(props: { aoEscolher: (emoji: string) => void; aoFechar: () => void }) {
  void props
  return null
}
