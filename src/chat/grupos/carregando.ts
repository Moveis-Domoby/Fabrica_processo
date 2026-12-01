/**
 * "Carregando…" ou, sem internet, o que fazer (revisão r1 da SESSAO-65): a
 * consulta fica PAUSADA enquanto o navegador está sem rede — sem isto a tela
 * dizia "Carregando…" para sempre.
 */
export function textoCarregando(consulta: { fetchStatus: string }): string {
  return consulta.fetchStatus === 'paused'
    ? 'Sem internet: aparece quando a conexão voltar.'
    : 'Carregando…'
}
