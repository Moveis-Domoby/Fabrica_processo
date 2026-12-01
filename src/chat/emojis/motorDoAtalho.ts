/**
 * SESSAO-62 · o "motor" do atalho `:` — os dados dos emojis e a busca —
 * num pedaço próprio: o pedaço do chat só leva a regra que reconhece o
 * `:abc` (sugestoes.ts → atalhoAntesDoCursor). Este só baixa quando a pessoa
 * digita um atalho num aparelho que já baixou os emojis.
 */
export { carregarEmojis, emojisNaMemoria } from './dados'
export { sugerirEmojis } from './sugestoes'
export { tomDePele } from './preferencias'
