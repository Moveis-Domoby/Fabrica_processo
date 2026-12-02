import type { CacheMensagens } from '../cacheMensagens'
import type { ConversaResumo, MensagemChat } from '../tipos'
import type { ResultadoEnquete } from './tipos'

/**
 * O que os eventos desta frente fazem com o cache da conversa aberta
 * (SESSAO-65) — lógica pura, testada. Nada aqui relê o banco: o "voto" traz a
 * contagem nova, a "ciencia" traz quantos confirmaram, "conversa_alterada"
 * traz os dados novos do grupo.
 */
function mexer(cache: CacheMensagens | undefined, id: number, mudar: (m: MensagemChat) => MensagemChat) {
  if (!cache) return cache
  let mudou = false
  const pages = cache.pages.map((p) => {
    if (!p.mensagens.some((m) => m.id === id)) return p
    mudou = true
    return { ...p, mensagens: p.mensagens.map((m) => (m.id === id ? mudar(m) : m)) }
  })
  return mudou ? { ...cache, pages } : cache
}

/** O evento "voto" (de qualquer pessoa) ou a volta do MEU voto. */
export function aplicarVoto(
  cache: CacheMensagens | undefined,
  evento: { mensagem_id: number; contagem: number[]; votantes: number; usuario_id?: string; opcoes?: number[] },
  eu: string,
): CacheMensagens | undefined {
  return mexer(cache, evento.mensagem_id, (m) => {
    const antes: ResultadoEnquete = m.enquete ?? { contagem: [], votantes: 0, minhas: [] }
    return {
      ...m,
      enquete: {
        contagem: evento.contagem,
        votantes: evento.votantes,
        minhas: evento.usuario_id === eu && evento.opcoes ? evento.opcoes : antes.minhas,
      },
    }
  })
}

/** O meu voto na hora do toque (otimista): a conta anda junto com a marca. */
export function votoOtimista(m: MensagemChat, novas: number[]): ResultadoEnquete {
  const antes = m.enquete ?? { contagem: [], votantes: 0, minhas: [] }
  const qtd = Array.isArray((m.dados as { opcoes?: unknown[] } | null)?.opcoes)
    ? ((m.dados as { opcoes: unknown[] }).opcoes.length)
    : antes.contagem.length
  const contagem = Array.from({ length: qtd }, (_, i) => antes.contagem[i] ?? 0)
  for (const o of antes.minhas) contagem[o] = Math.max(0, (contagem[o] ?? 0) - 1)
  for (const o of novas) contagem[o] = (contagem[o] ?? 0) + 1
  const votava = antes.minhas.length > 0
  const vota = novas.length > 0
  return { contagem, votantes: antes.votantes + (vota ? 1 : 0) - (votava ? 1 : 0), minhas: novas }
}

/** Troca o resultado de uma enquete (o otimista, ou o que voltou do servidor). */
export function trocarEnquete(cache: CacheMensagens | undefined, id: number, enquete: ResultadoEnquete) {
  return mexer(cache, id, (m) => ({ ...m, enquete }))
}

/** O evento "ciencia" (alguém confirmou) ou o MEU toque em "Li e estou ciente". */
export function aplicarCiencia(
  cache: CacheMensagens | undefined,
  evento: { mensagem_id: number; qtd: number; usuario_id?: string },
  eu: string,
): CacheMensagens | undefined {
  return mexer(cache, evento.mensagem_id, (m) => ({
    ...m,
    ciencia: {
      qtd: Math.max(evento.qtd, m.ciencia?.qtd ?? 0),
      minha: Boolean(m.ciencia?.minha) || evento.usuario_id === eu,
    },
  }))
}

/** "conversa_alterada" no tópico da conversa: o resumo (cabeçalho, compositor) acompanha. */
export function resumoComDadosNovos(
  resumo: ConversaResumo,
  evento: Record<string, unknown>,
): ConversaResumo {
  const novo: ConversaResumo = { ...resumo }
  if (typeof evento.nome === 'string') novo.titulo = evento.nome
  if ('foto_caminho' in evento) novo.foto_caminho = (evento.foto_caminho as string | null) ?? null
  if (typeof evento.so_admins_enviam === 'boolean') {
    novo.so_admins_enviam = evento.so_admins_enviam
    // a regra do banco: com "só admins enviam", só quem administra escreve
    if (resumo.tipo === 'canal') {
      novo.pode_escrever = !evento.so_admins_enviam || resumo.administra
    }
  }
  // SESSAO-68: a configuração "Chamadas" do grupo (o "pode ligar" de cada um vem no sinal de permissão)
  if (evento.chamadas === 'todos' || evento.chamadas === 'admins' || evento.chamadas === 'desligadas') {
    novo.chamadas = evento.chamadas
  }
  if (typeof evento.obrigatorio === 'boolean') novo.obrigatorio = evento.obrigatorio
  return novo
}
