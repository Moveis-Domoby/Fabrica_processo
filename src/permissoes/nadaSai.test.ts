/**
 * SESSAO-76c (B-X13): a resposta da pergunta "pode sair?" das funções do servidor
 * que mandam algo para fora do sistema (o envio ao cliente, o teste da mensagem da
 * véspera, a ligação com a Interleads).
 */
import { describe, expect, it } from 'vitest'
import { FRASE_NADA_SAI, respostaDoSair } from '../../supabase/functions/_shared/nada-sai.ts'

describe('nada sai de dentro de um teste do modo espião', () => {
  it('sem a permissão: 403 com a frase da permissão', () => {
    expect(respostaDoSair(null, null, 'Você não tem a permissão de enviar.')).toEqual({ status: 403, mensagem: 'Você não tem a permissão de enviar.' })
  })
  it('dentro de um teste: 409, nada sai (mesmo para o cliente real)', () => {
    expect(respostaDoSair({ pessoa_id: 'p1', no_teste: true }, null, 'x')).toEqual({ status: 409, mensagem: FRASE_NADA_SAI })
    expect(FRASE_NADA_SAI).toBe('No teste, isto não sai do sistema.')
  })
  it('fora do teste e com a permissão: segue com o id da pessoa', () => {
    expect(respostaDoSair({ pessoa_id: 'p1', no_teste: false }, null, 'x')).toEqual({ pessoaId: 'p1' })
  })
  it('o banco caiu: 503, nunca "pode"', () => {
    expect(respostaDoSair(null, { message: 'caiu' }, 'x')).toMatchObject({ status: 503 })
  })
})
