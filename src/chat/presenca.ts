import { useEffect, useSyncExternalStore } from 'react'
import { CARENCIA_MS } from '@/tablet/presenca'

/**
 * A presença do chat (SESSAO-60 · P14): só a bolinha — sem "visto por último".
 * Um canal privado da empresa (plt-chat-online) com a Presença do Realtime.
 * Nada se grava no banco.
 *
 * ↩️ SESSAO-68 (o dono, 02/12: "o online deve ficar enquanto a pessoa está
 * online na plataforma, deve seguir o mesmo timer que hoje avisa se a pessoa
 * está ausente"):
 *   - ONLINE (verde) enquanto a pessoa está na plataforma, em qualquer tela —
 *     com a aba escondida também (sai a regra da auditoria de "sumir 5 min
 *     depois de esconder a aba");
 *   - AUSENTE (amarelo) depois do MESMO tempo sem gesto que a plataforma já
 *     usa para "ausente" (CARENCIA_MS, 15 min — src/tablet/presenca.ts), pelo
 *     mesmo último gesto que a plataforma guarda (inatividade.ts);
 *   - OFFLINE quando fecha (o websocket cai e a Presença tira a pessoa).
 * O estado só é anunciado quando MUDA (o temporizador é de tela, como o
 * useAgora — nunca busca dado).
 *
 * Peso no Realtime: cada anúncio chega a todos os que estão online. Para a
 * conta não crescer com o número de abas, só UMA aba por navegador entra no
 * canal (a que pega a trava `navigator.locks`); as outras recebem o retrato
 * pelo BroadcastChannel. Sem trava/BroadcastChannel (navegador antigo), cada
 * aba entra sozinha (o jeito de antes).
 */
export const TOPICO_ONLINE = 'plt-chat-online'
export type EstadoPresenca = 'online' | 'ausente'

let mapa = new Map<string, EstadoPresenca>()
const ouvintes = new Set<() => void>()
function publicar(novo: Map<string, EstadoPresenca>) {
  mapa = novo
  for (const o of ouvintes) o()
}
function assinar(o: () => void) {
  ouvintes.add(o)
  return () => {
    ouvintes.delete(o)
  }
}

/** O retrato do canal: online se QUALQUER aparelho da pessoa está online. */
export function lerRetrato(estado: Record<string, Array<{ estado?: unknown }>>): Map<string, EstadoPresenca> {
  const saida = new Map<string, EstadoPresenca>()
  for (const [id, metas] of Object.entries(estado)) {
    if (!metas || metas.length === 0) continue
    // sem "estado" (a versão de antes): online
    saida.set(id, metas.some((m) => m?.estado !== 'ausente') ? 'online' : 'ausente')
  }
  return saida
}

/** O estado de alguém agora: 'online', 'ausente' ou null (fora). Re-desenha quando muda. */
export function usePresencaDe(usuarioId: string | null | undefined): EstadoPresenca | null {
  return useSyncExternalStore(assinar, () => (usuarioId ? (mapa.get(usuarioId) ?? null) : null))
}

/** O texto do estado (cabeçalho da conversa e leitor de tela). */
export function textoPresenca(estado: EstadoPresenca | null): string | null {
  return estado === 'online' ? 'online agora' : estado === 'ausente' ? 'ausente' : null
}

/** Está online agora (a bolinha verde)? Ausente não conta. */
export function useOnline(usuarioId: string | null | undefined): boolean {
  return usePresencaDe(usuarioId) === 'online'
}

/** O estado pelo último gesto (o mesmo tempo do "ausente" da plataforma). */
export function estadoPeloGesto(ultimo: number | null, agora = Date.now()): EstadoPresenca {
  return ultimo !== null && agora - ultimo >= CARENCIA_MS ? 'ausente' : 'online'
}

/** Liga a presença da pessoa (uma vez, no provedor do chat). O motor vem sob demanda. */
export function usePresenca(eu: string, ligada = true) {
  useEffect(() => {
    // SESSAO-66: a conta do tablet do setor não aparece (é um aparelho, não uma pessoa)
    if (!ligada || !eu) return
    let fim = false
    let desligar: (() => void) | null = null
    void import('./presencaMotor').then((m) => {
      if (!fim) desligar = m.ligarPresenca(eu, publicar, () => mapa)
    })
    return () => {
      fim = true
      desligar?.()
      publicar(new Map())
    }
  }, [eu, ligada])
}
