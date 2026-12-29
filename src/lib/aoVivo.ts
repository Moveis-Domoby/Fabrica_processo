import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Query, QueryKey } from '@tanstack/react-query'
import {
  canalAberto,
  horaDoServidor,
  ouvirCanal,
  pedirReprise,
  topicoDaPessoa,
} from '@/chat/canais'

/**
 * As áreas que o banco avisa (SESSAO-30 — migration 61; SESSAO-31 — o quadro
 * de cada setor; SESSAO-32 — migration 78: o painel, os danificados e as
 * listas do Comercial).
 */
export type AreaAoVivo =
  | 'estoque'
  | 'aguardo'
  | 'pcp'
  | 'rotas'
  | 'painel'
  | 'danificados'
  /** SESSAO-36 (D-146): a dashboard de tempos por pessoa — o aviso não leva dado. */
  | 'tempos'
  /** SESSAO-46: o quadro das sugestões de melhoria (Tech) — política própria, todo logado ouve. */
  | 'sugestoes'
  /** SESSAO-82/83: o Painel do vendedor — "o dia X mudou" (programação, reservas, capacidade), sem dado. */
  | 'vagas'
  | `setor_${number}`
  | `lista_${string}`

export interface OpcoesAoVivo {
  ligado?: boolean
  /** Os eventos que fazem reler (padrão: 'mudou'). */
  eventos?: string[]
  /** Quanto esperar parado antes de reler (padrão 400 ms) — junta rajadas. */
  esperaMs?: number
  /**
   * SESSAO-32 (teste de carga): um aviso que muita gente ouve (o painel, o PCP)
   * fazia TODAS as telas abertas relerem no mesmo instante — a "manada". Cada
   * tela espera mais um sorteio de 0 a N ms: a mesma releitura, espalhada.
   */
  espalharMs?: number
  /**
   * SESSAO-100: o evento que espera MAIS e junta a rajada (ex.: { setores: 2000 } — a
   * bolinha do setor: em dia de trabalho a peça anda dezenas de vezes). O primeiro
   * aviso marca a releitura; os que chegam antes dela vão junto. Um aviso comum
   * ('mudou') no meio antecipa a releitura, como sempre.
   */
  esperaPorEvento?: Record<string, number>
  /**
   * SESSAO-100: decide na hora, a cada aviso, se ele relê (lido por referência: mudar
   * a regra não reassina o canal — reassinar na abertura custaria uma releitura).
   */
  aceitar?: (evento: string) => boolean
}

const ESPERA_MS = 400
/**
 * Até quanto tempo atrás o guardado da tela se confere por REPRISE (o servidor
 * guarda as mensagens dos avisos por uns 3 dias; o cache vive 5 min).
 */
const REPRISE_ATE_MS = 10 * 60_000

/**
 * Tela AO VIVO por websocket (Lei §4 — no lugar dos relógios de 20–30 s): o
 * banco empurra "mudou" no canal privado da área (só quem pode ver ouve) e a
 * tela relê só as consultas dela — as que estão na tela; as escondidas ficam
 * marcadas para quando aparecerem. Vários avisos seguidos viram uma releitura
 * só; ao voltar a conexão (rede caiu, aba dormiu), uma releitura de
 * recuperação.
 *
 * ↩️ Ajuste do dono (14/10 noite): o canal só é ouvido com a tela aberta —
 * ao VOLTAR a ela, a leitura guardada de antes (cache de até 30 s) pode não
 * ter o que mudou enquanto a pessoa estava noutra tela. Ao assinar, cada
 * consulta guardada antes de a tela abrir é relida uma vez.
 *
 * SESSAO-32 (Lei §2 — a abertura é 1 requisição): quando o guardado é recente
 * e o canal está entrando agora, em vez de reler "por via das dúvidas" o canal
 * entra pedindo ao servidor a REPRISE dos avisos desde a leitura mais antiga
 * da tela — só relê se algo mudou de fato (os dados que vieram na abertura não
 * são pedidos de novo). Guardado antigo, ou canal já aberto por outra tela:
 * relê como antes. A reprise também cobre o vão entre a 1ª leitura e o canal.
 */
export function useAoVivo(
  areas: AreaAoVivo | AreaAoVivo[],
  chaves: QueryKey[],
  opcoes: boolean | OpcoesAoVivo = true,
) {
  const {
    ligado = true,
    eventos = ['mudou'],
    esperaMs = ESPERA_MS,
    espalharMs = 0,
    esperaPorEvento,
    aceitar,
  } = typeof opcoes === 'boolean' ? { ligado: opcoes } : opcoes
  const clienteQuery = useQueryClient()
  const chavesRef = useRef(chaves)
  const aceitarRef = useRef(aceitar)
  useEffect(() => {
    chavesRef.current = chaves
    aceitarRef.current = aceitar
  })
  const lista = (Array.isArray(areas) ? areas : [areas]).join(',')
  const listaEventos = eventos.join(',')
  const esperas = esperaPorEvento ? JSON.stringify(esperaPorEvento) : ''

  useEffect(() => {
    if (!ligado) return
    const abertaEm = Date.now()
    let espera: ReturnType<typeof setTimeout> | null = null
    let jaConectou = false
    let caiu = false
    const topicos = lista.split(',').map((area) => `plt-aviso:${area}`)
    let maisAntiga = abertaEm
    for (const queryKey of chavesRef.current) {
      for (const consulta of clienteQuery.getQueryCache().findAll({ queryKey })) {
        const estado = consulta.state
        if (estado.data !== undefined && estado.dataUpdatedAt < maisAntiga)
          maisAntiga = estado.dataUpdatedAt
      }
    }
    // Sem a hora do banco (abertura pelo caminho de reserva) não há como pedir
    // "desde quando" com segurança: relê como antes.
    const desde = horaDoServidor(maisAntiga)
    const comReprise =
      desde !== null &&
      abertaEm - maisAntiga <= REPRISE_ATE_MS &&
      topicos.every((topico) => !canalAberto(topico))
    if (comReprise) {
      // 3 s de folga: a leitura aconteceu no banco um pouco antes de chegar
      // (rede lenta do galpão); reprisar a mais só custa uma releitura.
      for (const topico of topicos) pedirReprise(topico, desde - 3_000)
    }
    // A primeira assinatura: o que estava guardado de antes desta tela abrir
    // (e não está sendo lido agora) é relido uma vez.
    const conferirGuardadas = () => {
      for (const queryKey of chavesRef.current) {
        for (const consulta of clienteQuery.getQueryCache().findAll({ queryKey })) {
          const estado = consulta.state
          if (
            estado.data !== undefined &&
            estado.fetchStatus !== 'fetching' &&
            estado.dataUpdatedAt < abertaEm
          ) {
            void clienteQuery.invalidateQueries({ queryKey: consulta.queryKey, exact: true })
          }
        }
      }
    }
    const reler = () => {
      if (espera) clearTimeout(espera)
      espera = setTimeout(
        () => {
          espera = null
          for (const queryKey of chavesRef.current)
            void clienteQuery.invalidateQueries({ queryKey })
        },
        esperaMs + Math.random() * espalharMs,
      )
    }
    const esperaDe: Record<string, number> = esperas ? (JSON.parse(esperas) as Record<string, number>) : {}
    // SESSAO-100: o evento de espera longa não adia a releitura já marcada — vai junto
    const relerJunto = (ms: number) => {
      if (espera) return
      espera = setTimeout(
        () => {
          espera = null
          for (const queryKey of chavesRef.current)
            void clienteQuery.invalidateQueries({ queryKey })
        },
        ms + Math.random() * espalharMs,
      )
    }
    const queremos = new Set(listaEventos.split(','))
    const aoStatus = (status: string) => {
      if (status === 'SUBSCRIBED') {
        if (jaConectou && caiu) reler() // recuperação: o que mudou enquanto estava fora
        if (!jaConectou && !comReprise) conferirGuardadas()
        jaConectou = true
        caiu = false
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        caiu = true
      }
    }
    const paradas = topicos.map((topico) =>
      ouvirCanal(
        topico,
        (evento) => {
          if (!queremos.has(evento)) return
          if (aceitarRef.current && !aceitarRef.current(evento)) return
          if (esperaDe[evento] !== undefined) relerJunto(esperaDe[evento])
          else reler()
        },
        aoStatus,
      ),
    )
    return () => {
      if (espera) clearTimeout(espera)
      for (const parar of paradas) parar()
    }
  }, [lista, listaEventos, esperas, esperaMs, espalharMs, ligado, clienteQuery])
}

/**
 * O trabalho DA PESSOA ao vivo (SESSAO-32 · migration 78): o banco avisa no
 * canal dela ('meu_trabalho') quando muda um card, uma execução ou uma tarefa
 * que é dela — a bolinha, o Meu Painel e Meus afazeres releem só o trabalho da
 * pessoa (uma leitura — SESSAO-55). Sem relógio; ao voltar a conexão, uma
 * releitura de recuperação.
 */
export function useMeuTrabalhoAoVivo(usuarioId: string | null | undefined) {
  const clienteQuery = useQueryClient()
  useEffect(() => {
    if (!usuarioId) return
    let espera: ReturnType<typeof setTimeout> | null = null
    let jaConectou = false
    let caiu = false
    // E-53: o gesto da própria pessoa já relê na tela — o sinal que volta dele
    // não relê de novo o que acabou de chegar (ou está chegando).
    const podeReler = (q: Query) =>
      q.state.fetchStatus !== 'fetching' && Date.now() - q.state.dataUpdatedAt > 1_500
    const reler = () => {
      if (espera) clearTimeout(espera)
      espera = setTimeout(() => {
        espera = null
        // SESSAO-55: o trabalho da pessoa mora numa chave só, sob ['afazeres']
        // (as tarefas, a bolinha e os cards delegados) — uma releitura.
        void clienteQuery.invalidateQueries({ queryKey: ['afazeres'], predicate: podeReler })
      }, ESPERA_MS)
    }
    const parar = ouvirCanal(
      topicoDaPessoa(usuarioId),
      (evento) => evento === 'meu_trabalho' && reler(),
      (status) => {
        if (status === 'SUBSCRIBED') {
          if (jaConectou && caiu) reler()
          jaConectou = true
          caiu = false
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          caiu = true
        }
      },
    )
    return () => {
      if (espera) clearTimeout(espera)
      parar()
    }
  }, [usuarioId, clienteQuery])
}
