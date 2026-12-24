import { previaDoTipo } from '../mensagem/previa'
import type { SinalMensagem } from '../tipos'
import type { AvisoNavegador } from './avisosNoApp'

/** O texto do aviso de uma mensagem (o mesmo vocabulário da lista). */
export function avisoDaMensagem(sinal: SinalMensagem, urlFoto: (c: string | null) => string | null): AvisoNavegador {
  const previa = previaDoTipo({ tipo: sinal.tipo, texto: sinal.previa, previaDados: sinal.previa_dados ?? null })
  const particular = sinal.tipo_conversa === 'particular'
  const autor = sinal.autor_nome || 'Alguém'
  return {
    titulo: particular ? autor : sinal.nome_conversa || 'Conversa',
    corpo: `${sinal.menciona ? 'Mencionou você · ' : ''}${particular ? previa : `${autor}: ${previa}`}`.slice(0, 180),
    icone: urlFoto(sinal.autor_foto) ?? '/icones/domoby-192.png',
    etiqueta: `c-${sinal.conversa_id}`,
    url: `/inicio/chat?c=${sinal.conversa_id}`,
  }
}
