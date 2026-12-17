// ============================================================================
// PLATAFORMA DOMOBY · `aviso-entrega` — o núcleo (SESSAO-80)
//
// Quem chama:
//   · o RELÓGIO do banco (pg_net), com o cabeçalho X-Segredo (o segredo da
//     configuração, conferido em tempo constante):
//       { acao: 'rodada', criar: true }   → a mensagem da véspera (cria e envia)
//       { acao: 'rodada', criar: false }  → tenta de novo a falha passageira
//       { acao: 'encerrar' }              → o fim do fluxo (devolve a IA)
//   · a TELA (Configurações › Mensagens de entrega), com o token do admin:
//       { acao: 'testar_agora' }          → o "Enviar teste agora" (só em Teste)
// A regra da rodada e da conversa mora em _shared/aviso-entrega.ts.
// ============================================================================
import { mensagemDoErro, ErroInterleads } from '../_shared/interleads.ts'
import type { Interleads } from '../_shared/interleads.ts'
import type { Banco } from '../_shared/enviar-modelo.ts'
import { encerrarFluxos, rodadaDeAvisos } from '../_shared/aviso-entrega.ts'
import { segredoConfere } from '../webhook-interleads/nucleo.ts'

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export interface AmbienteAvisoEntrega {
  banco: Banco
  api: Interleads
  /** O token da pessoa → o id dela no login; null = não vale. */
  conferirToken: (token: string) => Promise<string | null>
  /** O segredo que o banco manda no X-Segredo (lido da configuração). */
  lerSegredo: () => Promise<string | null>
  registro?: (linha: string) => void
  intervaloMs?: number
  dormir?: (ms: number) => Promise<void>
}

export interface Resposta {
  status: number
  corpo: unknown
}
const erro = (status: number, mensagem: string): Resposta => ({ status, corpo: { mensagem } })

export async function tratarAviso(
  metodo: string,
  cabecalhos: { segredo: string | null; autorizacao: string | null },
  corpo: string,
  amb: AmbienteAvisoEntrega,
): Promise<Resposta> {
  if (metodo === 'OPTIONS') return { status: 200, corpo: null }
  if (metodo !== 'POST') return erro(405, 'Pedido inválido.')
  const registro = amb.registro ?? (() => {})
  let pedido: { acao?: unknown; criar?: unknown }
  try {
    pedido = (JSON.parse(corpo || '{}') ?? {}) as { acao?: unknown; criar?: unknown }
  } catch {
    return erro(400, 'Pedido inválido.')
  }
  try {
    // 1 · o relógio do banco
    if (cabecalhos.segredo) {
      const guardado = await amb.lerSegredo()
      if (!guardado || !(await segredoConfere(cabecalhos.segredo, guardado))) return erro(401, 'Não autorizado.')
      if (pedido.acao === 'rodada') {
        const resumo = await rodadaDeAvisos(amb.banco, amb.api, {
          criar: pedido.criar === true,
          intervaloMs: amb.intervaloMs,
          dormir: amb.dormir,
          registro,
        })
        return { status: 200, corpo: resumo }
      }
      if (pedido.acao === 'encerrar') {
        return { status: 200, corpo: { devolvidas: await encerrarFluxos(amb.banco, amb.api, registro) } }
      }
      return erro(400, 'Pedido inválido.')
    }

    // 2 · a tela: quem cuida das mensagens de entrega (SESSAO-76c: pergunta ao motor das
    // permissões, e de dentro de um teste do modo espião nada sai — B-X13)
    const authId = await amb.conferirToken((cabecalhos.autorizacao ?? '').replace(/^Bearer\s+/i, ''))
    if (!authId) return erro(401, 'Entre de novo na plataforma.')
    const { data: quem, error } = await amb.banco.rpc('plt_fn_servidor_pode_sair', {
      p_auth: authId,
      p_codigos: ['configuracoes.mensagens_entrega.gerir'],
    })
    if (error) throw new Error(error.message)
    const pessoa = quem as { pessoa_id?: string; no_teste?: boolean } | null
    if (!pessoa?.pessoa_id) return erro(403, 'Você não tem a permissão de cuidar das mensagens de entrega.')
    if (pessoa.no_teste) return erro(409, 'No teste, isto não sai do sistema.')
    if (pedido.acao !== 'testar_agora') return erro(400, 'Pedido inválido.')
    const { error: logErro } = await amb.banco.from('plt_logs_atividade').insert({
      usuario_id: pessoa.pessoa_id,
      acao: 'mensagens_entrega_teste_agora',
      rota: '/configuracoes/mensagens-entrega',
      contexto: {},
    })
    if (logErro) registro(`aviso-entrega: falha ao registrar o teste: ${logErro.message}`)
    const resumo = await rodadaDeAvisos(amb.banco, amb.api, {
      criar: false,
      manual: true,
      intervaloMs: amb.intervaloMs,
      dormir: amb.dormir,
      registro,
    })
    return { status: 200, corpo: resumo }
  } catch (e) {
    registro(`aviso-entrega: ${e instanceof Error ? e.message : 'falha'}`)
    if (e instanceof ErroInterleads) return erro(502, mensagemDoErro(e))
    const texto = e instanceof Error ? e.message : ''
    // a porta do banco recusou (ex.: "Enviar teste agora" fora do Teste): a explicação é dela
    if (/Teste/.test(texto)) return erro(409, 'O "Enviar teste agora" só funciona com a situação em Teste.')
    return erro(500, 'Não deu certo agora. Tente de novo em instantes.')
  }
}
