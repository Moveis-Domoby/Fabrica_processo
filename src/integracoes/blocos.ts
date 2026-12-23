import type { EstadoIntegracoes } from './api'

/** SESSAO-87: os blocos de Integrações, na ordem do desenho. */
export type IdBloco = 'tiny' | 'whatsapp' | 'sozinho' | 'chat' | 'outros' | 'espaco'

export const TITULO_DO_BLOCO: Record<IdBloco, string> = {
  tiny: 'Tiny',
  whatsapp: 'WhatsApp (Interleads)',
  sozinho: 'O sistema faz sozinho',
  chat: 'Chat e chamadas',
  outros: 'Outros programas',
  espaco: 'Espaço usado',
}

/** A pessoa vê só as linhas que pode; o bloco sem nenhuma linha some. */
export function blocosVisiveis(d: EstadoIntegracoes): IdBloco[] {
  const ve: Record<IdBloco, boolean> = {
    tiny: Boolean(d.tiny_estoque || d.tiny_entrega || d.tiny_consulta || d.tiny_acesso),
    whatsapp: Boolean(d.interleads || d.vespera),
    sozinho: Boolean(d.reposicao),
    chat: Boolean(d.chat),
    outros: Boolean(d.outros),
    espaco: Boolean(d.espaco),
  }
  return (Object.keys(TITULO_DO_BLOCO) as IdBloco[]).filter((b) => ve[b])
}
