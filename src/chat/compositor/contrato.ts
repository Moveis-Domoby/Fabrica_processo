import type { TipoMensagem } from '../tipos'

/**
 * O CONTRATO dos encaixes do compositor (SESSAO-60 · guia §4.6). A fundação
 * cria os encaixes VAZIOS (não mostram nada — nenhum botão sem efeito); as
 * frentes preenchem cada um no SEU arquivo:
 *
 *   EncaixeEmoji.tsx  → frente de emojis e figurinhas (o botão do seletor,
 *                        e o "+" das reações: TEM_SELETOR_DE_REACAO)
 *   EncaixeAnexo.tsx  → frente de arquivos (clipe, colar print, arrastar)
 *   EncaixeAudio.tsx  → frente de arquivos (o microfone no lugar do enviar
 *                        quando o texto está vazio: AUDIO_LIGADO)
 *
 * Tudo o que é pesado entra por `lazy` dentro do encaixe (o seletor, o
 * gravador) — o pacote do chat não cresce.
 */
export interface EnvioDoEncaixe {
  tipo: TipoMensagem
  /** Legenda (anexo/áudio/figurinha: pode ser ''); na enquete, a pergunta. */
  texto: string
  /** No formato do contrato do tipo (handoff da fundação). */
  dados?: Record<string, unknown> | null
}

export interface PropsEncaixe {
  conversaId: number
  /** A conversa aceita mensagem agora (sem permissão, o compositor nem aparece). */
  desabilitado: boolean
  /** O campo de texto está vazio (o áudio só aparece assim). */
  textoVazio: boolean
  /** Põe texto no campo, na posição do cursor (o emoji). */
  inserirTexto: (texto: string) => void
  /**
   * Envia pela porta única: idempotente (o id do aparelho é gerado aqui), com
   * a citação que estiver aberta e o "não enviada — tocar para reenviar" se a
   * rede cair. Resolve quando o banco gravou.
   */
  enviar: (envio: EnvioDoEncaixe) => Promise<void>
  /** O efêmero "gravando áudio…" (e "parou" ao terminar). */
  avisar: (evento: 'gravando_audio' | 'parou') => void
}
