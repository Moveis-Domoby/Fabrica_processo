// ============================================================================
// PLATAFORMA DOMOBY · quem chamou a função do servidor (SESSAO-75)
//
// Confere o token da pessoa LOCALMENTE, com as chaves públicas do projeto (a
// mesma conferência da `interleads`), e pergunta ao motor das permissões se ela
// tem alguma das permissões pedidas (`plt_fn_servidor_pode`). Devolve o id dela
// na plataforma, ou a resposta de recusa já pronta.
// ============================================================================
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'

// deno-lint-ignore no-explicit-any
type Servidor = { auth: any; rpc: (f: string, p: Record<string, unknown>) => PromiseLike<{ data: any; error: { message: string } | null }> }

export function criarConferencia(urlSupabase: string, servidor: Servidor) {
  const chavesPublicas = createRemoteJWKSet(new URL(`${urlSupabase}/auth/v1/.well-known/jwks.json`))

  async function loginDoToken(autorizacao: string | null): Promise<string | null> {
    const token = (autorizacao ?? '').replace(/^Bearer\s+/i, '')
    if (!token) return null
    let payload: Record<string, unknown>
    try {
      payload = (await jwtVerify(token, chavesPublicas, { issuer: `${urlSupabase}/auth/v1` })).payload
    } catch (e) {
      // projeto ainda com a chave simétrica: confere pelo servidor de login
      if ((e as { code?: string }).code !== 'ERR_JWKS_NO_MATCHING_KEY') return null
      const { data, error } = await servidor.auth.getClaims(token)
      if (error || !data) return null
      payload = data.claims as Record<string, unknown>
    }
    return payload.role === 'authenticated' && typeof payload.sub === 'string' ? payload.sub : null
  }

  /** O id da pessoa que pode (alguma das permissões), ou o status e a frase da recusa. */
  return async function exigir(
    autorizacao: string | null,
    codigos: string[],
    frase: string,
  ): Promise<{ pessoaId: string } | { status: number; mensagem: string }> {
    const authId = await loginDoToken(autorizacao)
    if (!authId) return { status: 401, mensagem: 'Entre de novo na plataforma.' }
    const { data, error } = await servidor.rpc('plt_fn_servidor_pode', { p_auth: authId, p_codigos: codigos })
    if (error) return { status: 503, mensagem: 'Não deu para conferir a permissão agora. Tente de novo em instantes.' }
    if (!data) return { status: 403, mensagem: frase }
    return { pessoaId: data as string }
  }
}
