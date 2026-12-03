import { previaDoSistema } from '../grupos/frasesSistema'
import type { MensagemChat, PreviaDados, TipoMensagem } from '../tipos'

/**
 * O texto curto de uma mensagem por TIPO (SESSAO-60) — num lugar só: a lista
 * de conversas, a citação, a faixa das fixadas, as favoritas e a busca usam
 * este. Os textos dos tipos que ainda não estão ligados já ficam prontos aqui;
 * a frente dona do tipo só precisa mandar os dados no formato do contrato
 * (nome, mime, duracao_s, imagem, video, situacao).
 */
export function duracaoCurta(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  const min = Math.floor(s / 60)
  return `${min}:${String(s % 60).padStart(2, '0')}`
}

function minutos(segundos: number): string {
  const min = Math.max(1, Math.round(segundos / 60))
  return min === 1 ? '1 min' : `${min} min`
}

/**
 * O texto sem as marcas da formatação do WhatsApp (*negrito* _itálico_
 * ~tachado~ ```código```) — a prévia da lista e da citação mostra só as
 * palavras. Marca sem par (um asterisco solto) fica como está.
 */
export function semFormatacao(texto: string): string {
  return texto
    .replace(/```([\s\S]*?)```/g, '$1')
    .replace(/(^|[\s(])([*_~])(?=\S)([^\n]*?\S)\2(?=$|[\s.,!?;:)])/g, '$1$3')
}

export function previaDoTipo(parametros: {
  tipo: TipoMensagem | null | undefined
  texto: string | null
  previaDados?: PreviaDados | null
  apagada?: boolean
}): string {
  const { tipo, texto, apagada } = parametros
  const d = parametros.previaDados ?? {}
  const legenda = texto?.trim() ? ` ${texto.trim()}` : ''
  if (apagada) return '🚫 Mensagem apagada'
  switch (tipo ?? 'texto') {
    case 'anexo':
      if (d.imagem) return `📷 Foto${legenda}`
      if (d.video) return `🎥 Vídeo${legenda}`
      return `📄 ${d.nome || 'Arquivo'}${legenda}`
    case 'audio':
      return `🎤 Áudio${typeof d.duracao_s === 'number' ? ` ${duracaoCurta(d.duracao_s)}` : ''}`
    case 'figurinha':
      return 'Figurinha'
    case 'enquete':
      return `📊 Enquete: ${texto ?? ''}`.trim()
    // SESSAO-70: o contato da plataforma traz o nome na prévia (do cadastro); o de fora e o evento, no texto
    case 'contato':
      return `👤 Contato: ${d.nome || texto || ''}`.trim()
    case 'evento':
      return d.situacao === 'cancelado' ? `📅 Evento cancelado: ${texto ?? ''}`.trim() : `📅 Evento: ${texto ?? ''}`.trim()
    case 'chamada': {
      const video = d.video === true
      if (d.situacao === 'perdida') return video ? '📹 Chamada de vídeo perdida' : '📞 Chamada perdida'
      if (d.situacao === 'recusada') return video ? '📹 Chamada de vídeo recusada' : '📞 Chamada recusada'
      const base = video ? '📹 Chamada de vídeo' : '📞 Chamada de voz'
      return typeof d.duracao_s === 'number' ? `${base} · ${minutos(d.duracao_s)}` : base
    }
    case 'aniversario':
      return `🎂 ${texto ?? ''}`.trim()
    case 'mencao':
      return `📌 ${texto ?? ''}`.trim()
    case 'sistema':
      // SESSAO-65: a frase da mensagem de sistema sai da ação (a tela monta)
      return previaDoSistema(d.acao, texto)
    case 'texto':
    default:
      // SESSAO-66: a prévia não mostra os asteriscos da formatação
      return semFormatacao(texto ?? '')
  }
}

/** As 6 reações rápidas (P5) — o "+" abre o seletor completo da frente de emojis. */
export const REACOES_RAPIDAS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const

/** O pouco dos dados de uma mensagem que a prévia usa (para a citação no compositor). */
export function previaDadosDe(m: MensagemChat): PreviaDados | null {
  const d = m.dados as PreviaDados | null | undefined
  if (!d) return null
  // SESSAO-70: o nome do contato da plataforma vem do cartão (o banco não guarda o nome junto)
  if (m.tipo === 'contato') return { nome: m.contato?.nome }
  if (m.tipo === 'evento') return (d as { cancelado?: boolean }).cancelado ? { situacao: 'cancelado' } : null
  return { nome: d.nome, mime: d.mime, duracao_s: d.duracao_s, imagem: d.imagem, video: d.video, situacao: d.situacao }
}
