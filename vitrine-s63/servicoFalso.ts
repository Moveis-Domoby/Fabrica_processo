/**
 * VITRINE DA SESSAO-63 — só no servidor de desenvolvimento (fora do site
 * publicado: a montagem só leva o index.html da raiz; conferido no build).
 *
 * Faz o papel do banco e da função `chat-chamada` ENTRE AS ABAS do mesmo
 * navegador (BroadcastChannel + localStorage), com as mesmas regras das
 * portas (provadas de verdade na bateria do banco): uma chamada viva por
 * conversa, tocar para os outros, atendida (com o aparelho), recusou,
 * particular acaba quando um sai, grupo acaba quando o último sai.
 *
 * A credencial é assinada AQUI com a chave do MODO DE DESENVOLVIMENTO do
 * servidor LiveKit local ("devkey"/"secret", públicas na documentação dele —
 * não são de conta nenhuma). Mídia de verdade: o servidor local em
 * ws://127.0.0.1:7880.
 */
import { assinarCredencial } from '../supabase/functions/chat-chamada/livekit.ts'
import type { RespostaConexao, ServicoChamadas, PedidoChamada } from '../src/chat/chamadas/servico'
import type { LinhaHistorico, SinalChamada, SituacaoChamada } from '../src/chat/chamadas/tipos'

export const PESSOAS: Record<string, { id: string; nome: string }> = {
  ana: { id: '00000000-0000-4000-8000-0000000000a1', nome: 'Ana Souza' },
  bia: { id: '00000000-0000-4000-8000-0000000000b2', nome: 'Beatriz Lima (Bia)' },
  caio: { id: '00000000-0000-4000-8000-0000000000c3', nome: 'Caio Ferreira' },
}

export const CONVERSAS = [
  { conversa_id: 1, tipo: 'particular', membros: ['ana', 'bia'] },
  { conversa_id: 2, tipo: 'canal', nome: 'Montagem — turno da manhã', membros: ['ana', 'bia', 'caio'] },
  { conversa_id: 3, tipo: 'particular', membros: ['ana', 'caio'] },
  { conversa_id: 4, tipo: 'avisos', nome: 'Avisos gerais', membros: ['ana', 'bia', 'caio'] },
]

interface ChamadaFalsa {
  id: number
  conversa: number
  video: boolean
  de: string
  situacao: SituacaoChamada
  criada: number
  atendida: number | null
  dentro: string[]
  tocando: string[]
}

const CHAVE = 'vitrine-s63-chamadas'
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vitrine-s63') : null
const SERVIDOR = 'ws://127.0.0.1:7880'

const ler = (): ChamadaFalsa[] => JSON.parse(localStorage.getItem(CHAVE) ?? '[]')
const gravar = (l: ChamadaFalsa[]) => localStorage.setItem(CHAVE, JSON.stringify(l))
const idDe = (quem: string) => PESSOAS[quem].id
const quemDe = (id: string) => Object.keys(PESSOAS).find((k) => PESSOAS[k].id === id) ?? ''

export function criarServicoFalso(eu: string): ServicoChamadas {
  const ouvintes = new Set<(s: SinalChamada) => void>()
  // SESSAO-85: o que este canal já recebeu (a reprise depois da queda repete tudo)
  const recebidos: SinalChamada[] = []
  const entregar = (para: string, s: SinalChamada) => {
    if (para !== eu) return
    recebidos.push(s)
    for (const o of ouvintes) o(s)
  }
  /** Simula a queda e a volta da internet: o servidor repete, de uma vez, os avisos de antes. */
  const quedaEVolta = () => {
    for (const s of recebidos.slice(-25)) for (const o of ouvintes) o({ ...s, reprise: true })
  }
  ;(window as unknown as { quedaEVolta: () => void }).quedaEVolta = quedaEVolta
  canal?.addEventListener('message', (e: MessageEvent<{ para: string; s: SinalChamada }>) => entregar(e.data.para, e.data.s))
  const avisar = (destinos: string[], s: SinalChamada) => {
    for (const d of destinos) {
      canal?.postMessage({ para: d, s })
      entregar(d, s)
    }
  }
  const membrosDe = (c: ChamadaFalsa) => CONVERSAS.find((x) => x.conversa_id === c.conversa)!.membros
  const sinal = (c: ChamadaFalsa, acao: SinalChamada['acao'], extra: Partial<SinalChamada> = {}): SinalChamada => ({
    acao,
    chamada_id: c.id,
    conversa_id: c.conversa,
    video: c.video,
    situacao: c.situacao,
    ...extra,
  })
  const fechar = (l: ChamadaFalsa[], c: ChamadaFalsa, situacao: SituacaoChamada) => {
    if (c.situacao !== 'tocando' && c.situacao !== 'em_andamento') return
    c.situacao = c.situacao === 'em_andamento' ? 'encerrada' : situacao
    gravar(l)
    avisar(membrosDe(c), sinal(c, 'encerrar'))
  }
  async function resposta(c: ChamadaFalsa, nova: boolean): Promise<RespostaConexao> {
    const credencial = await assinarCredencial({
      chave: 'devkey',
      segredo: 'secret',
      sala: `plt-chamada-${c.id}`,
      identidade: idDe(eu),
      nome: PESSOAS[eu].nome,
    })
    return {
      credencial,
      servidor: SERVIDOR,
      chamada: {
        chamada_id: c.id,
        conversa_id: c.conversa,
        sala: `plt-chamada-${c.id}`,
        video: c.video,
        situacao: c.situacao,
        nova,
        iniciada_por: idDe(c.de),
        criada_em: new Date(c.criada).toISOString(),
        atendida_em: c.atendida ? new Date(c.atendida).toISOString() : null,
        eu_id: idDe(eu),
        eu_nome: PESSOAS[eu].nome,
      },
    }
  }

  function entrar(l: ChamadaFalsa[], c: ChamadaFalsa, aparelho: string) {
    if (c.situacao !== 'tocando' && c.situacao !== 'em_andamento') throw new Error('Esta chamada já terminou.')
    if (!c.dentro.includes(eu)) c.dentro.push(eu)
    c.tocando = c.tocando.filter((x) => x !== eu)
    if (c.situacao === 'tocando' && c.de !== eu) {
      c.situacao = 'em_andamento'
      c.atendida = Date.now()
    }
    gravar(l)
    avisar(membrosDe(c), sinal(c, 'atendida', { por: idDe(eu), aparelho }))
  }

  const pedir = async (p: PedidoChamada): Promise<unknown> => {
    await new Promise((r) => setTimeout(r, 150)) // a ida e volta da rede
    const l = ler()
    if (p.acao === 'iniciar') {
      const conv = CONVERSAS.find((x) => x.conversa_id === p.conversa_id)
      if (!conv || !conv.membros.includes(eu)) throw new Error('Você não participa desta conversa.')
      if (conv.tipo === 'avisos') throw new Error('Esta conversa não tem chamadas.')
      const viva = l.find((c) => c.conversa === p.conversa_id && (c.situacao === 'tocando' || c.situacao === 'em_andamento'))
      if (viva) {
        entrar(l, viva, p.aparelho)
        return resposta(viva, false)
      }
      const c: ChamadaFalsa = {
        id: (l.reduce((m, x) => Math.max(m, x.id), 0) || 100) + 1,
        conversa: p.conversa_id,
        video: p.video,
        de: eu,
        situacao: 'tocando',
        criada: Date.now(),
        atendida: null,
        dentro: [eu],
        tocando: conv.membros.filter((m) => m !== eu),
      }
      l.push(c)
      gravar(l)
      avisar(
        c.tocando,
        sinal(c, 'tocar', {
          de_id: idDe(eu),
          de_nome: PESSOAS[eu].nome,
          de_foto: null,
          tipo_conversa: conv.tipo,
          nome_conversa: conv.nome ?? null,
        }),
      )
      return resposta(c, true)
    }
    const c = l.find((x) => x.id === p.chamada_id)
    if (!c || !membrosDe(c).includes(eu)) throw new Error('Você não participa desta chamada.')
    if (p.acao === 'entrar') {
      entrar(l, c, p.aparelho)
      return resposta(c, false)
    }
    if (p.acao === 'recusar') {
      if (!c.tocando.includes(eu)) return { situacao: c.situacao }
      c.tocando = c.tocando.filter((x) => x !== eu)
      gravar(l)
      avisar(membrosDe(c), sinal(c, 'recusou', { por: idDe(eu) }))
      if (c.situacao === 'tocando' && c.tocando.length === 0) fechar(l, c, 'recusada')
      return { situacao: c.situacao }
    }
    // encerrar
    if (p.motivo === 'sair') {
      c.dentro = c.dentro.filter((x) => x !== eu)
      gravar(l)
      avisar(membrosDe(c), sinal(c, 'saiu', { por: idDe(eu) }))
      const particular = CONVERSAS.find((x) => x.conversa_id === c.conversa)!.tipo === 'particular'
      if (c.situacao === 'tocando' && c.de === eu) fechar(l, c, 'perdida')
      else if (c.situacao === 'em_andamento' && (particular || c.dentro.length === 0)) fechar(l, c, 'encerrada')
    } else if (c.situacao === 'tocando' && c.de === eu) {
      fechar(l, c, p.motivo === 'cancelar' ? 'cancelada' : 'perdida')
    }
    return { situacao: c.situacao }
  }

  // SESSAO-85: a porta do histórico com limite 1 (a minha ligação mais recente)
  const ultimaChamada = async (): Promise<LinhaHistorico | null> => {
    await new Promise((r) => setTimeout(r, 150))
    const c = ler()
      .filter((x) => membrosDe(x).includes(eu))
      .sort((a, b) => b.id - a.id)[0]
    if (!c) return null
    return {
      chamada_id: c.id,
      conversa_id: c.conversa,
      video: c.video,
      situacao: c.situacao,
      iniciada_por: idDe(c.de),
      iniciada_nome: PESSOAS[c.de].nome,
      criada_em: new Date(c.criada).toISOString(),
      atendida_em: c.atendida ? new Date(c.atendida).toISOString() : null,
      encerrada_em: null,
      duracao_s: null,
      minha_resposta: c.de === eu ? 'ligou' : c.tocando.includes(eu) ? 'tocando' : c.dentro.includes(eu) ? 'atendeu' : 'perdeu',
    }
  }

  return {
    ultimaChamada,
    pedir: pedir as ServicoChamadas['pedir'],
    ouvir: (_eu, aoSinal) => {
      ouvintes.add(aoSinal)
      return () => ouvintes.delete(aoSinal)
    },
  }
}

export { quemDe }
