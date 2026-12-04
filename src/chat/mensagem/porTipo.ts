import { lazy } from 'react'
import type { ComponentType } from 'react'
import type { MensagemChat, TipoMensagem } from '../tipos'
import { MensagemFigurinha } from '../figurinhas/MensagemFigurinha'
import { soEmojis } from '../emojis/soEmojis'
import { MensagemSistemaGrupo, MensagemTextoDoGrupo } from '../grupos/desenhos'
import { MensagemEnqueteSobDemanda } from '../grupos/MensagemEnqueteSobDemanda'
import { MensagemContatoSobDemanda, MensagemEventoSobDemanda } from '../contatoEvento/sobDemanda'
import { MensagemAniversario, MensagemMencao, MensagemNaoSuportada } from './corpos'

/**
 * O desenho de cada TIPO de mensagem (SESSAO-60 · guia §4.6) — o registro
 * `porTipo`. A fundação desenha texto, sistema, aniversário e menção do card;
 * os outros tipos nascem como "precisa de uma versão mais nova" e cada frente
 * troca SÓ a linha do seu tipo (de preferência por `lazy`, para o desenho
 * pesado não entrar no pacote do chat):
 *
 *   anexo, audio → frente de arquivos · figurinha → frente de emojis
 *   enquete → frente de grupos · chamada → frente de chamadas
 *
 * `formato`: 'bolha' = dentro do balão (com autor, citação, reações, menu);
 * 'centro' = cartão no meio da conversa (sem balão nem menu).
 */
export interface PropsCorpo {
  mensagem: MensagemChat
  minha: boolean
  souAdmin: boolean
}

export interface DesenhoDoTipo {
  Corpo: ComponentType<PropsCorpo>
  formato: 'bolha' | 'centro'
  /**
   * SESSAO-62: a mensagem aparece SEM o balão (a figurinha; o texto que é só 1
   * a 3 emojis) — o resto da bolha (autor, citação, hora, ✓, reações, menu)
   * continua igual.
   */
  semBalao?: (mensagem: MensagemChat) => boolean
}

export const porTipo: Record<TipoMensagem, DesenhoDoTipo> = {
  // SESSAO-65 (grupos): o texto ganha as menções destacadas, a ciência e o
  // "visto por N" dos canais; o sistema monta a frase a partir dos dados.
  // SESSAO-62: só 1 a 3 emojis (sem citação) = grande e sem balão, como no WhatsApp
  texto: {
    Corpo: MensagemTextoDoGrupo,
    formato: 'bolha',
    semBalao: (m) => !m.apagada_em && !m.resposta && soEmojis(m.texto) > 0,
  },
  sistema: { Corpo: MensagemSistemaGrupo, formato: 'centro' },
  aniversario: { Corpo: MensagemAniversario, formato: 'centro' },
  mencao: { Corpo: MensagemMencao, formato: 'centro' },
  // ↓ cada frente troca só a sua linha
  // SESSAO-61 (arquivos e áudio): pedaços próprios, só baixam quando a conversa tem o tipo
  anexo: { Corpo: lazy(() => import('../midia/corpos').then((m) => ({ default: m.CorpoAnexo }))), formato: 'bolha' },
  audio: { Corpo: lazy(() => import('../midia/corpos').then((m) => ({ default: m.CorpoAudio }))), formato: 'bolha' },
  figurinha: { Corpo: MensagemFigurinha, formato: 'bolha', semBalao: (m) => !m.apagada_em },
  enquete: { Corpo: MensagemEnqueteSobDemanda, formato: 'bolha' },
  // SESSAO-66 (junção): a chamada na linha do tempo — pedaço próprio, só baixa
  // quando a conversa tem chamada
  chamada: { Corpo: lazy(() => import('../chamadas/MensagemChamada').then((m) => ({ default: m.MensagemChamada }))), formato: 'bolha' },
  // SESSAO-70: contato e evento, pelo clipe — pedaços próprios, só baixam quando a conversa tem o tipo
  contato: { Corpo: MensagemContatoSobDemanda, formato: 'bolha' },
  evento: { Corpo: MensagemEventoSobDemanda, formato: 'bolha' },
}

/** O desenho de um tipo (tipo desconhecido — banco mais novo que a tela — cai no aviso). */
export function desenhoDe(tipo: string): DesenhoDoTipo {
  return porTipo[tipo as TipoMensagem] ?? { Corpo: MensagemNaoSuportada, formato: 'bolha' }
}
