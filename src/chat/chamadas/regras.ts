import type { ChamadasDoGrupo, LinhaHistorico } from './tipos'

/**
 * As regras das chamadas num lugar só (SESSAO-63).
 *
 * `podeLigarNaConversa` é o ESPELHO de plt_privado.fn_chat_chamada_permitida
 * (migration 20261201140000): particular e grupo têm chamada; os Avisos gerais
 * e os canais de avisos (a SESSAO-65 cria o tipo) não. Mudou lá, muda aqui.
 */
export function podeLigarNaConversa(tipo: string | null | undefined): boolean {
  return tipo === 'particular' || tipo === 'canal' || tipo === 'grupo'
}

/**
 * SESSAO-68 (o dono, 02/12) — o ESPELHO de plt_privado.fn_chat_pode_ligar e
 * fn_chat_pode_entrar_chamada (migration 20261202100000). Quem decide é o
 * banco (ele manda "pode_ligar" na lista e no sinal 'permissao'); isto serve à
 * vitrine e aos testes. ↩️ Sai a regra da auditoria ("começar segue a regra
 * de escrever" e "grupo arquivado não liga"): vale a configuração do grupo.
 *   · a chave "Chamadas" da empresa desligada: ninguém liga nem entra;
 *   · particular: os dois ativos e nenhum é o tablet do setor (o tablet só toca
 *     nas chamadas do GRUPO dele — ninguém liga para ele em particular);
 *   · grupo: todos · só administradores iniciam · desligadas;
 *   · a conta do tablet não começa chamada (só atende a do grupo).
 */
export interface SituacaoParaLigar {
  ligadas: boolean
  tipo: string | null | undefined
  chamadas?: ChamadasDoGrupo
  administra?: boolean
  souTablet?: boolean
  /** Particular: a outra pessoa é a conta do tablet do setor (ou não está ativa). */
  outroNaoAtende?: boolean
}

export function podeComecarChamada(s: SituacaoParaLigar): boolean {
  if (!s.ligadas || s.souTablet || !podeLigarNaConversa(s.tipo)) return false
  if (s.tipo === 'particular') return !s.outroNaoAtende
  const regra = s.chamadas ?? 'todos'
  return regra === 'todos' || (regra === 'admins' && s.administra === true)
}

/** Entrar numa chamada que já existe: quem não pode começar ainda entra — menos com as chamadas desligadas. */
export function podeEntrarNaChamada(s: SituacaoParaLigar): boolean {
  if (!s.ligadas || !podeLigarNaConversa(s.tipo)) return false
  if (s.tipo === 'particular') return !s.souTablet && !s.outroNaoAtende
  return (s.chamadas ?? 'todos') !== 'desligadas'
}

/** Quanto tempo toca antes de virar "chamada perdida" (o navegador de quem liga decide). */
export const TEMPO_TOCANDO_MS = 45_000
/** Quem recebe: a janela some sozinha um pouco depois, se o aviso do fim não chegar. */
export const TEMPO_JANELA_RECEBENDO_MS = 50_000
/** Até 16 quadros de vídeo por página; até 50 pessoas na chamada. */
export const QUADROS_POR_PAGINA = 16
export const MAXIMO_NA_CHAMADA = 50

export const MSG_LIMITE = 'As chamadas atingiram o limite do mês. Fale com o administrador.'

/** "4 min", "1 h 05 min", "38 s". */
export function formatarDuracao(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  if (s < 60) return `${s} s`
  const min = Math.floor(s / 60)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return `${h} h ${String(min % 60).padStart(2, '0')} min`
}

/** O cronômetro da tela: "0:07", "12:30", "1:02:03". */
export function cronometro(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/**
 * O texto da chamada na linha do tempo da conversa — para a JUNÇÃO (SESSAO-66)
 * transformar cada chamada numa mensagem do tipo `chamada`. Do ponto de vista
 * de quem lê (`eu`):
 *   "📞 Chamada de voz · 4 min" · "🎥 Chamada de vídeo · 1 h 05 min"
 *   "📞 Chamada perdida" (eu fui chamado e não atendi)
 *   "📞 Chamada de voz · não atendida" (eu liguei e ninguém atendeu)
 *   "📞 Chamada de voz · recusada"
 *   "📞 Chamada de voz · cancelada" (eu liguei e desisti antes de atenderem;
 *    para quem foi chamado, a mesma chamada é "📞 Chamada perdida")
 *   "📞 Chamada de voz em andamento"
 */
export function textoDaChamada(
  c: Pick<LinhaHistorico, 'video' | 'situacao' | 'iniciada_por' | 'duracao_s' | 'minha_resposta'>,
  eu: string,
): string {
  const icone = c.video ? '🎥' : '📞'
  const nome = c.video ? 'Chamada de vídeo' : 'Chamada de voz'
  const liguei = c.iniciada_por === eu
  switch (c.situacao) {
    case 'tocando':
    case 'em_andamento':
      return `${icone} ${nome} em andamento`
    case 'encerrada':
      if (!liguei && (c.minha_resposta === 'perdeu' || c.minha_resposta === 'tocando')) {
        return `${icone} Chamada perdida`
      }
      if (!liguei && c.minha_resposta === 'recusou') return `${icone} ${nome} · recusada`
      return `${icone} ${nome}${c.duracao_s != null ? ` · ${formatarDuracao(c.duracao_s)}` : ''}`
    case 'perdida':
      return liguei ? `${icone} ${nome} · não atendida` : `${icone} Chamada perdida`
    case 'cancelada':
      // como no WhatsApp: quem desistiu antes de atenderem vê "cancelada"; quem foi chamado, "perdida"
      return liguei ? `${icone} ${nome} · cancelada` : `${icone} Chamada perdida`
    case 'recusada':
      return `${icone} ${nome} · recusada`
  }
}

/** Um identificador desta aba: "atendeu numa aba, para nas outras". */
export const APARELHO = (() => {
  try {
    return crypto.randomUUID().slice(0, 18)
  } catch {
    return Math.random().toString(36).slice(2, 20)
  }
})()
