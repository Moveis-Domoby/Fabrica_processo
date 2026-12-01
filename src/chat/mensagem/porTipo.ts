import { lazy } from 'react'
import type { ComponentType } from 'react'
import type { MensagemChat, TipoMensagem } from '../tipos'
import {
  MensagemAniversario,
  MensagemMencao,
  MensagemNaoSuportada,
  MensagemSistema,
  MensagemTexto,
} from './corpos'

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
}

export const porTipo: Record<TipoMensagem, DesenhoDoTipo> = {
  texto: { Corpo: MensagemTexto, formato: 'bolha' },
  sistema: { Corpo: MensagemSistema, formato: 'centro' },
  aniversario: { Corpo: MensagemAniversario, formato: 'centro' },
  mencao: { Corpo: MensagemMencao, formato: 'centro' },
  // ↓ cada frente troca só a sua linha
  // SESSAO-61 (arquivos e áudio): pedaços próprios, só baixam quando a conversa tem o tipo
  anexo: { Corpo: lazy(() => import('../midia/CorpoAnexo').then((m) => ({ default: m.CorpoAnexo }))), formato: 'bolha' },
  audio: { Corpo: lazy(() => import('../midia/CorpoAudio').then((m) => ({ default: m.CorpoAudio }))), formato: 'bolha' },
  figurinha: { Corpo: MensagemNaoSuportada, formato: 'bolha' },
  enquete: { Corpo: MensagemNaoSuportada, formato: 'bolha' },
  chamada: { Corpo: MensagemNaoSuportada, formato: 'bolha' },
}

/** O desenho de um tipo (tipo desconhecido — banco mais novo que a tela — cai no aviso). */
export function desenhoDe(tipo: string): DesenhoDoTipo {
  return porTipo[tipo as TipoMensagem] ?? { Corpo: MensagemNaoSuportada, formato: 'bolha' }
}
