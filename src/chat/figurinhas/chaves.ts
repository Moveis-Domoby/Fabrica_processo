/** SESSAO-62 · as chaves do cache das figurinhas (a pessoa vai na chave, como no chat). */
export const chaveFigurinhas = (eu: string) => ['chat', eu, 'figurinhas'] as const
export const chaveAberturaFigurinhas = (eu: string) => ['chat', eu, 'figurinhas', 'abertura'] as const
export const chaveMinhasFigurinhas = (eu: string) => ['chat', eu, 'figurinhas', 'minhas'] as const
export const chavePacote = (eu: string, pacoteId: number) => ['chat', eu, 'figurinhas', 'pacote', pacoteId] as const
