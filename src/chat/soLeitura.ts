/**
 * SESSAO-71 (o dono, 03/12): o grupo VAZIO aberto pelo super admin é SÓ
 * LEITURA. As leituras dele vão por portas próprias (que conferem quem é,
 * que o grupo está vazio e gravam a abertura na trilha) — este registro diz,
 * a quem busca mensagens e mídia, que aquela conversa está nesse modo.
 * Registro só de entrada (idempotente): o vazio não deixa de ser vazio para
 * quem não participa — qualquer leitura dele por ele vai pelas portas próprias.
 */
const soLeitura = new Set<number>()

export function marcarSoLeitura(conversaId: number): void {
  soLeitura.add(conversaId)
}

export const ehSoLeitura = (conversaId: number) => soLeitura.has(conversaId)
