import type { RefObject } from 'react'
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
  /**
   * SESSAO-61 (arquivos e áudio): a bolha local nasce com `dados` (a prévia
   * do aparelho) e a conversa chama `preparar` antes de gravar — ele sobe o
   * arquivo ao armário e devolve os dados de verdade. O "tocar para reenviar"
   * chama de novo (o que já subiu não sobe outra vez). Cancelar = o preparar
   * rejeita com um erro que tem `cancelado: true` (a bolha some, sem aviso).
   */
  preparar?: (clienteId: string) => Promise<Record<string, unknown>>
}

export interface PropsEncaixe {
  conversaId: number
  /** A conversa aceita mensagem agora (sem permissão, o compositor nem aparece). */
  desabilitado: boolean
  /** O campo de texto está vazio (o áudio só aparece assim). */
  textoVazio: boolean
  /** Põe texto no campo, na posição do cursor (o emoji). */
  inserirTexto: (texto: string) => void
  /** SESSAO-62: o campo de texto (o atalho `:` lê o que está antes do cursor e as setas). */
  campo: RefObject<HTMLTextAreaElement | null>
  /** SESSAO-62: o texto do campo agora. */
  texto: string
  /**
   * SESSAO-62: troca o texto inteiro e põe o cursor em `cursor`. `focar` =
   * devolver o foco ao campo (no celular o seletor NÃO foca: o teclado não pula).
   */
  trocarTexto: (novo: string, cursor: number, focar: boolean) => void
  /**
   * Envia pela porta única: idempotente (o id do aparelho é gerado aqui), com
   * a citação que estiver aberta e o "não enviada — tocar para reenviar" se a
   * rede cair. Resolve quando o banco gravou.
   */
  enviar: (envio: EnvioDoEncaixe) => Promise<void>
  /** O efêmero "gravando áudio…" (e "parou" ao terminar). */
  avisar: (evento: 'gravando_audio' | 'parou') => void
}
