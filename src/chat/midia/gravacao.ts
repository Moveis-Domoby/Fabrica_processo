import type { PropsEncaixe } from '../compositor/contrato'
import { novoEnvioDeAudio } from './envios'
import { Gravador } from './gravador'
import { AUDIO_MIN_MS } from './limites'
import { pausar as pausarReprodutor } from './reprodutor'

/**
 * O PEDAÇO DO GRAVADOR (SESSAO-61) — só baixa no 1º toque no microfone:
 * o gravador, o painel de gravação e o aviso do microfone bloqueado.
 */
export { Gravador }
export { AvisoMicrofone, PainelGravacao } from './PainelGravacao'

/** Gravar para o áudio que estiver tocando (o do chat). */
export function pararOutrosSons() {
  pausarReprodutor()
}

/** Termina e manda pela porta única (a bolha aparece na hora; sobe e grava). */
export async function enviarGravacao(
  gravador: Gravador,
  { conversaId, eu, enviar, aoCurto }: { conversaId: number; eu: string; enviar: PropsEncaixe['enviar']; aoCurto: () => void },
) {
  const gravado = await gravador.terminar()
  if (gravado.duracao_ms < AUDIO_MIN_MS || gravado.blob.size === 0) {
    aoCurto()
    return
  }
  const envio = novoEnvioDeAudio(conversaId, eu, gravado)
  // o "não enviada — tocar para reenviar" e o aviso de erro são da conversa
  void enviar({ tipo: 'audio', texto: '', dados: envio.dadosLocais, preparar: envio.preparar }).catch(() => undefined)
}

