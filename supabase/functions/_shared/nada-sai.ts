// ============================================================================
// PLATAFORMA DOMOBY · nada sai de dentro de um teste do modo espião (SESSAO-76c, B-X13)
//
// A resposta de `plt_fn_servidor_pode_sair` (a pergunta de toda função do servidor
// que manda algo para FORA do sistema) vira o id da pessoa ou a recusa pronta.
// Sem import: o vitest das telas testa este arquivo direto.
// ============================================================================

/** A frase de quem está num teste do modo espião (a mesma das telas). */
export const FRASE_NADA_SAI = 'No teste, isto não sai do sistema.'

/**
 * SESSAO-76c (B-X13): a resposta de `plt_fn_servidor_pode_sair` → o id da pessoa, ou a
 * recusa pronta (sem a permissão: 403; dentro de um teste: 409, nada sai).
 */
export function respostaDoSair(
  data: unknown,
  error: { message: string } | null,
  frase: string,
): { pessoaId: string } | { status: number; mensagem: string } {
  if (error) return { status: 503, mensagem: 'Não deu para conferir a permissão agora. Tente de novo em instantes.' }
  const r = data as { pessoa_id?: string; no_teste?: boolean } | null
  if (!r?.pessoa_id) return { status: 403, mensagem: frase }
  if (r.no_teste) return { status: 409, mensagem: FRASE_NADA_SAI }
  return { pessoaId: r.pessoa_id }
}
