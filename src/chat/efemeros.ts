import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { ouvirCanal, topicoDosEfemeros, transmitir } from './canais'

/**
 * "Digitando…" e "gravando áudio…" (SESSAO-60 · guia §4.3): efêmeros do
 * navegador — nada se grava no banco. Vão no tópico dos efêmeros da conversa
 * (plt-chat-e:{id}), que só o participante ouve e escreve. Quem digita manda
 * no máximo 1 aviso a cada 3 s; quem recebe apaga o aviso sozinho 6 s depois
 * do último (um temporizador por aviso — nunca um relógio buscando dado).
 *
 * Só com a conversa ABERTA (dos dois lados): a lista mostra "Digitando…" na
 * linha da conversa aberta. Ouvir os efêmeros de todas as conversas da lista
 * custaria um canal por conversa e dobraria as mensagens do websocket do
 * plano gratuito — decisão provisória no pacote do cofre.
 */
export type EventoEfemero = 'digitando' | 'gravando_audio'

export interface QuemEsta {
  usuarioId: string
  nome: string
  evento: EventoEfemero
}

// SESSAO-67 (auditoria): 3 s/6 s → 5 s/8 s — o "digitando" era a 2ª maior
// fatia das mensagens do Realtime do mês (cada aviso chega a cada pessoa com a
// conversa aberta); 5 s ainda parece "ao vivo"
export const INTERVALO_ENVIO_MS = 5000
export const VALIDADE_MS = 8000

// o estado de cada conversa aberta: quem está digitando, para a lista e o cabeçalho
const estado = new Map<number, QuemEsta[]>()
const ouvintes = new Set<() => void>()
const vazios: QuemEsta[] = []
function avisarTodos() {
  for (const o of ouvintes) o()
}

/** Quem está digitando/gravando nesta conversa (só da conversa aberta). */
export function useQuemDigita(conversaId: number | null): QuemEsta[] {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o)
      return () => ouvintes.delete(o)
    },
    () => (conversaId === null ? vazios : (estado.get(conversaId) ?? vazios)),
  )
}

/** O texto curto: "Ana está digitando…", "Ana gravando áudio…", "3 pessoas digitando…". */
export function textoDeQuemDigita(lista: QuemEsta[], particular: boolean): string | null {
  if (lista.length === 0) return null
  const gravando = lista.some((q) => q.evento === 'gravando_audio')
  if (particular) return gravando ? 'gravando áudio…' : 'digitando…'
  if (lista.length === 1) {
    const nome = lista[0].nome.split(' ')[0]
    return gravando ? `${nome} gravando áudio…` : `${nome} digitando…`
  }
  return `${lista.length} pessoas ${gravando ? 'gravando áudio' : 'digitando'}…`
}

/**
 * Liga os efêmeros da conversa aberta: ouve os dos outros e devolve `avisar`
 * (para o compositor) — com o freio de 3 s e o "parou" ao enviar/apagar.
 */
export function useEfemeros(conversaId: number, eu: string, meuNome: string, ligado = true) {
  const ultimoEnvio = useRef<{ evento: EventoEfemero | 'parou'; em: number }>({ evento: 'parou', em: 0 })
  // SESSAO-67 (auditoria): o freio vale para QUALQUER aviso (alternar
  // digitando → parou → digitando mandava tudo)
  const ultimoAviso = useRef(0)

  useEffect(() => {
    // SESSAO-71: o grupo vazio do super admin não tem ninguém digitando (e ele não ouve o tópico)
    if (!ligado) return
    const prazos = new Map<string, ReturnType<typeof setTimeout>>()
    const tirar = (usuarioId: string) => {
      const lista = (estado.get(conversaId) ?? []).filter((q) => q.usuarioId !== usuarioId)
      if (lista.length === 0) estado.delete(conversaId)
      else estado.set(conversaId, lista)
      const prazo = prazos.get(usuarioId)
      if (prazo) clearTimeout(prazo)
      prazos.delete(usuarioId)
      avisarTodos()
    }
    const parar = ouvirCanal(topicoDosEfemeros(conversaId), (evento, dados) => {
      const usuarioId = String(dados.usuario_id ?? '')
      if (!usuarioId || usuarioId === eu) return
      if (evento === 'parou') {
        tirar(usuarioId)
        return
      }
      if (evento !== 'digitando' && evento !== 'gravando_audio') return
      const nome = String(dados.nome ?? '').slice(0, 80) || 'Alguém'
      const lista = (estado.get(conversaId) ?? []).filter((q) => q.usuarioId !== usuarioId)
      estado.set(conversaId, [...lista, { usuarioId, nome, evento }])
      const prazo = prazos.get(usuarioId)
      if (prazo) clearTimeout(prazo)
      prazos.set(usuarioId, setTimeout(() => tirar(usuarioId), VALIDADE_MS))
      avisarTodos()
    })
    return () => {
      parar()
      for (const p of prazos.values()) clearTimeout(p)
      estado.delete(conversaId)
      avisarTodos()
    }
  }, [conversaId, eu, ligado])

  const avisar = useCallback(
    (evento: EventoEfemero | 'parou') => {
      const agora = Date.now()
      const anterior = ultimoEnvio.current
      if (evento === 'parou') {
        if (anterior.evento === 'parou') return
      } else if (agora - ultimoAviso.current < INTERVALO_ENVIO_MS && (anterior.evento === evento || anterior.evento === 'parou')) {
        return
      }
      if (!ligado) return
      if (evento !== 'parou') ultimoAviso.current = agora
      ultimoEnvio.current = { evento, em: agora }
      transmitir(topicoDosEfemeros(conversaId), evento, { usuario_id: eu, nome: meuNome })
    },
    [conversaId, eu, meuNome, ligado],
  )

  return avisar
}
