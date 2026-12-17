import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { RoomEvent, Track } from 'livekit-client'
import type { Participant, RemoteParticipant, Room } from 'livekit-client'
import { avisoSonoro, soltarAvisosSonoros } from '../som'
import {
  REACAO_VIDA_MS,
  RABISCO_VIDA_MS,
  TOPICO_RECURSOS,
  codificarRecado,
  lerRecado,
  novoLimiteReacoes,
  novoLimiteTracos,
} from './protocolo'
import type { Limite, Recado } from './protocolo'
import { preferencias } from './preferencias'

/**
 * SESSAO-72 — os recursos PASSAGEIROS da chamada, todos pelo canal de dados da
 * sala do LiveKit (nada no banco, nada no tempo real da Supabase):
 *   · reações que sobem na tela (limite por pessoa dos dois lados);
 *   · a mão levantada, em ordem; quem administra abaixa todas; abaixa sozinha
 *     quando a pessoa fala uns segundos (preferência, ligada por padrão);
 *   · os rabiscos sobre a tela compartilhada: quem apresenta libera; o traço
 *     some sozinho em ~6 s; só quem apresenta apaga tudo;
 *   · quem entra depois recebe o estado de cada um (mão, rabiscos liberados)
 *     — sem mexer na permissão da credencial (cada um reenvia o SEU estado);
 *   · os sons discretos (entrou, saiu, mão) e o aviso da moderação.
 */
export interface Reacao {
  id: number
  emoji: string
  nome: string
  /** 0–1: onde ela sobe na largura da tela. */
  x: number
}

export interface Mao {
  identidade: string
  nome: string
  em: number
}

export interface Traco {
  id: string
  /** De quem é a TELA (quem apresenta). */
  de: string
  /** Quem desenhou. */
  autor: string
  c: number
  /** x,y normalizados (0–1), na ordem. */
  p: number[]
  /** Quando chegou o último pedaço (o traço some RABISCO_VIDA_MS depois). */
  ultimo: number
}

// ---------------------------------------------------------------------------
// O quadro dos rabiscos: fora do React (o canvas redesenha a cada quadro só
// enquanto há traço vivo — relógio da TELA, não busca dado nenhum).
// ---------------------------------------------------------------------------
export class QuadroRabiscos {
  private tracos = new Map<string, Traco>()
  private ouvintes = new Set<() => void>()
  versao = 0
  private agora: () => number
  constructor(agora: () => number = () => performance.now()) {
    this.agora = agora
  }
  assinar = (o: () => void) => {
    this.ouvintes.add(o)
    return () => {
      this.ouvintes.delete(o)
    }
  }
  private mudou() {
    this.versao += 1
    for (const o of this.ouvintes) o()
  }
  acrescentar(autor: string, de: string, id: string, c: number, p: number[]) {
    const chave = `${autor}:${id}`
    const t = this.tracos.get(chave)
    if (t) {
      t.p.push(...p)
      t.ultimo = this.agora()
    } else {
      this.tracos.set(chave, { id, de, autor, c, p: [...p], ultimo: this.agora() })
    }
    this.mudou()
  }
  limpar(de: string) {
    let algum = false
    for (const [k, t] of this.tracos) {
      if (t.de === de) {
        this.tracos.delete(k)
        algum = true
      }
    }
    if (algum) this.mudou()
  }
  /** Os traços vivos sobre a tela de `de` (e tira os que já sumiram). */
  vivos(de: string): Traco[] {
    const t0 = this.agora()
    const lista: Traco[] = []
    for (const [k, t] of this.tracos) {
      if (t0 - t.ultimo > RABISCO_VIDA_MS) {
        this.tracos.delete(k)
        continue
      }
      if (t.de === de) lista.push(t)
    }
    return lista
  }
  temAlgum(de: string) {
    return this.vivos(de).length > 0
  }
  /** 1 → 0 nos últimos 1,5 s de vida. */
  opacidade(t: Traco) {
    const resta = RABISCO_VIDA_MS - (this.agora() - t.ultimo)
    return Math.max(0, Math.min(1, resta / 1500))
  }
}

const nomeDe = (p: Participant | undefined) => p?.name || 'Alguém'

export interface OpcoesRecursos {
  eu: string
  avisar: (titulo: string) => void
  /**
   * SESSAO-72b: quem administra me silenciou — o microfone fica no mudo (e deixa
   * de ser "quero", para a permissão que chegar depois não o reabrir). Devolve se
   * a pessoa deve ser avisada (só quem estava com o microfone ligado ou ia ligar).
   */
  aoSerSilenciado?: () => boolean
}

export function useRecursos(sala: Room, o: OpcoesRecursos) {
  const [reacoes, setReacoes] = useState<Reacao[]>([])
  const [maos, setMaos] = useState<ReadonlyMap<string, number>>(() => new Map())
  const [liberados, setLiberados] = useState<ReadonlySet<string>>(() => new Set())
  const [quadro] = useState(() => new QuadroRabiscos())
  const contador = useRef(0)
  const avisar = useRef(o.avisar)
  const silenciado = useRef(o.aoSerSilenciado)
  useEffect(() => {
    avisar.current = o.avisar
    silenciado.current = o.aoSerSilenciado
  }, [o.avisar, o.aoSerSilenciado])
  const meuLimiteReacoes = useRef(novoLimiteReacoes())
  const limitesDeQuem = useRef(new Map<string, { reacoes: Limite; tracos: Limite }>())
  const estadoMeu = useRef<{ mao: number | null; rabiscos: boolean }>({ mao: null, rabiscos: false })

  const mandar = useCallback(
    (r: Recado, para?: string[]) =>
      void sala.localParticipant
        .publishData(codificarRecado(r), {
          reliable: true,
          topic: TOPICO_RECURSOS,
          ...(para ? { destinationIdentities: para } : {}),
        })
        .catch(() => undefined),
    [sala],
  )

  const mostrarReacao = useCallback((emoji: string, nome: string) => {
    const id = ++contador.current
    setReacoes((l) => [...l.slice(-24), { id, emoji, nome, x: 0.08 + Math.random() * 0.84 }])
    setTimeout(() => setReacoes((l) => l.filter((r) => r.id !== id)), REACAO_VIDA_MS) // relógio da TELA
  }, [])

  const definirMao = useCallback((identidade: string, em: number | null) => {
    setMaos((m) => {
      if (em === null ? !m.has(identidade) : m.get(identidade) === em) return m
      const novo = new Map(m)
      if (em === null) novo.delete(identidade)
      else novo.set(identidade, em)
      return novo
    })
  }, [])

  const definirLiberado = useCallback((identidade: string, on: boolean) => {
    setLiberados((s) => {
      if (s.has(identidade) === on) return s
      const novo = new Set(s)
      if (on) novo.add(identidade)
      else novo.delete(identidade)
      return novo
    })
  }, [])

  // ---- o que chega da sala
  const liberadosRef = useRef(liberados)
  useEffect(() => {
    liberadosRef.current = liberados
  }, [liberados])
  useEffect(() => {
    const limites = (id: string) => {
      let l = limitesDeQuem.current.get(id)
      if (!l) {
        l = { reacoes: novoLimiteReacoes(), tracos: novoLimiteTracos() }
        limitesDeQuem.current.set(id, l)
      }
      return l
    }
    const aoDado = (dados: Uint8Array, p?: RemoteParticipant, _k?: unknown, topico?: string) => {
      if (topico !== TOPICO_RECURSOS || !p) return
      const r = lerRecado(dados)
      if (!r) return
      const quem = p.identity
      switch (r.t) {
        case 'reacao':
          if (limites(quem).reacoes.tentar()) mostrarReacao(r.e, nomeDe(p))
          return
        case 'mao':
          definirMao(quem, r.on ? r.em : null)
          if (r.on) {
            avisar.current(`${nomeDe(p)} levantou a mão.`)
            if (preferencias().sons) avisoSonoro('mao')
          }
          return
        case 'abaixar_todas':
          setMaos(new Map())
          if (estadoMeu.current.mao !== null) {
            estadoMeu.current.mao = null
            avisar.current(`${nomeDe(p)} abaixou todas as mãos.`)
          }
          return
        case 'rabiscos':
          definirLiberado(quem, r.on)
          if (!r.on) quadro.limpar(quem)
          return
        case 'traco':
          // só sobre a tela de quem liberou (ou quem apresenta rabiscando a própria)
          if (r.de !== quem && !liberadosRef.current.has(r.de)) return
          if (!limites(quem).tracos.tentar()) return
          quadro.acrescentar(quem, r.de, r.id, r.c, r.p)
          return
        case 'limpar':
          quadro.limpar(quem) // só quem apresenta apaga a PRÓPRIA tela
          return
        case 'estado':
          definirMao(quem, r.mao)
          definirLiberado(quem, r.rabiscos)
          return
        case 'moderacao':
          if (r.acao !== 'silenciou') return
          // SESSAO-72b: continua no mudo mesmo que o microfone ainda nem tenha subido
          // (a pergunta do navegador aberta) — o "liberou, ligou" não o reabre. O aviso
          // só para quem estava com o microfone ligado (ou ia ligar ao permitir).
          if (silenciado.current?.() ?? true)
            avisar.current(`${r.por} silenciou o seu microfone. Ligue de novo quando quiser falar.`)
          return
      }
    }
    // quem entra depois recebe o MEU estado (1 s depois: o canal dele precisa abrir)
    const relogios = new Set<ReturnType<typeof setTimeout>>()
    const entrou = (p: RemoteParticipant) => {
      if (preferencias().sons) avisoSonoro('entrou')
      const { mao, rabiscos } = estadoMeu.current
      if (mao === null && !rabiscos) return
      const r = setTimeout(() => {
        relogios.delete(r)
        mandar({ t: 'estado', mao: estadoMeu.current.mao, rabiscos: estadoMeu.current.rabiscos }, [p.identity])
      }, 1000)
      relogios.add(r)
    }
    const saiu = (p: RemoteParticipant) => {
      if (preferencias().sons) avisoSonoro('saiu')
      definirMao(p.identity, null)
      definirLiberado(p.identity, false)
      quadro.limpar(p.identity)
      limitesDeQuem.current.delete(p.identity)
    }
    // revisão r1: parou de apresentar por QUALQUER caminho (a barra, o quadradinho,
    // o "Parar" do navegador, a chamada em espera) → os rabiscos fecham; a próxima
    // apresentação começa com eles desligados
    const pareiDeApresentar = (pub: { source?: Track.Source }) => {
      if (pub.source !== Track.Source.ScreenShare) return
      const eu = sala.localParticipant.identity || o.eu
      quadro.limpar(eu)
      definirLiberado(eu, false)
      if (!estadoMeu.current.rabiscos) return
      estadoMeu.current.rabiscos = false
      mandar({ t: 'rabiscos', on: false })
    }
    // e do lado de quem assiste, mesmo que o recado se perca
    const parouDeApresentar = (pub: { source?: Track.Source }, p: RemoteParticipant) => {
      if (pub.source !== Track.Source.ScreenShare) return
      quadro.limpar(p.identity)
      definirLiberado(p.identity, false)
    }
    sala.on(RoomEvent.LocalTrackUnpublished, pareiDeApresentar)
    sala.on(RoomEvent.TrackUnpublished, parouDeApresentar)
    sala.on(RoomEvent.DataReceived, aoDado)
    sala.on(RoomEvent.ParticipantConnected, entrou)
    sala.on(RoomEvent.ParticipantDisconnected, saiu)
    return () => {
      sala.off(RoomEvent.LocalTrackUnpublished, pareiDeApresentar)
      sala.off(RoomEvent.TrackUnpublished, parouDeApresentar)
      sala.off(RoomEvent.DataReceived, aoDado)
      sala.off(RoomEvent.ParticipantConnected, entrou)
      sala.off(RoomEvent.ParticipantDisconnected, saiu)
      for (const r of relogios) clearTimeout(r)
      soltarAvisosSonoros()
    }
  }, [sala, mandar, mostrarReacao, definirMao, definirLiberado, quadro, o.eu])

  // ---- as minhas ações
  const reagir = useCallback(
    (emoji: string) => {
      if (!meuLimiteReacoes.current.tentar()) return false
      mostrarReacao(emoji, 'Você')
      mandar({ t: 'reacao', e: emoji })
      return true
    },
    [mandar, mostrarReacao],
  )

  const levantarMao = useCallback(
    (sim: boolean) => {
      const em = sim ? Date.now() : null
      estadoMeu.current.mao = em
      definirMao(o.eu, em)
      mandar({ t: 'mao', on: sim, em: em ?? 0 })
    },
    [mandar, definirMao, o.eu],
  )

  const abaixarTodas = useCallback(() => {
    estadoMeu.current.mao = null
    setMaos(new Map())
    mandar({ t: 'abaixar_todas' })
  }, [mandar])

  const liberarRabiscos = useCallback(
    (sim: boolean) => {
      estadoMeu.current.rabiscos = sim
      definirLiberado(o.eu, sim)
      if (!sim) quadro.limpar(o.eu)
      mandar({ t: 'rabiscos', on: sim })
    },
    [mandar, definirLiberado, quadro, o.eu],
  )

  const limparRabiscos = useCallback(() => {
    quadro.limpar(o.eu)
    mandar({ t: 'limpar' })
  }, [mandar, quadro, o.eu])

  // o traço local: aparece na hora para mim; vai pela sala em lotes (≤ 20 por segundo)
  const meuLimiteTracos = useRef(novoLimiteTracos())
  const pendente = useRef(new Map<string, { de: string; c: number; p: number[]; fim: boolean }>())
  const relogioLote = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mandarRef = useRef(mandar)
  useEffect(() => {
    mandarRef.current = mandar
  }, [mandar])
  const [despachar] = useState(() => {
    const f = () => {
      relogioLote.current = null
      for (const [id, l] of pendente.current) {
        if (l.p.length === 0 && !l.fim) continue
        if (!meuLimiteTracos.current.tentar()) {
          relogioLote.current = setTimeout(f, 60)
          return
        }
        // no máximo 60 pontos por recado (o resto vai no próximo)
        const pedaco = l.p.splice(0, 120)
        const fim = l.fim && l.p.length === 0
        if (pedaco.length >= 2) mandarRef.current({ t: 'traco', de: l.de, id, c: l.c, p: pedaco, ...(fim ? { fim: true } : {}) })
        if (l.p.length === 0 && l.fim) pendente.current.delete(id)
        if (l.p.length > 0) {
          relogioLote.current = setTimeout(f, 50)
          return
        }
      }
    }
    return f
  })
  const desenhar = useCallback(
    (de: string, id: string, c: number, pontos: number[], fim = false) => {
      if (pontos.length >= 2) quadro.acrescentar(o.eu, de, id, c, pontos)
      const l = pendente.current.get(id) ?? { de, c, p: [], fim: false }
      l.p.push(...pontos)
      l.fim = l.fim || fim
      pendente.current.set(id, l)
      relogioLote.current ??= setTimeout(despachar, 50) // lote a cada 50 ms
    },
    [quadro, despachar, o.eu],
  )
  useEffect(
    () => () => {
      if (relogioLote.current) clearTimeout(relogioLote.current)
    },
    [],
  )

  // ---- a mão abaixa sozinha quando eu falo ~3 s (preferência, ligada por padrão)
  const minhaMao = maos.has(o.eu)
  useEffect(() => {
    if (!minhaMao) return
    let relogio: ReturnType<typeof setTimeout> | null = null
    const aoFalar = (falando: Participant[]) => {
      const eu = falando.some((p) => p.identity === sala.localParticipant.identity)
      if (eu && !relogio && preferencias().abaixarAoFalar) {
        relogio = setTimeout(() => {
          relogio = null
          if (!sala.localParticipant.isSpeaking) return
          levantarMao(false)
          avisar.current('Sua mão abaixou porque você começou a falar.')
        }, 3000)
      } else if (!eu && relogio) {
        clearTimeout(relogio)
        relogio = null
      }
    }
    sala.on(RoomEvent.ActiveSpeakersChanged, aoFalar)
    return () => {
      sala.off(RoomEvent.ActiveSpeakersChanged, aoFalar)
      if (relogio) clearTimeout(relogio)
    }
  }, [minhaMao, sala, levantarMao])

  // as mãos na ordem de quem levantou primeiro
  const ordemDasMaos = useMemo<Mao[]>(() => {
    const nomes = new Map<string, string>([[sala.localParticipant.identity, 'Você']])
    for (const p of sala.remoteParticipants.values()) nomes.set(p.identity, nomeDe(p))
    return [...maos]
      .filter(([id]) => nomes.has(id) || id === o.eu)
      .map(([identidade, em]) => ({ identidade, em, nome: nomes.get(identidade) ?? 'Você' }))
      .sort((a, b) => a.em - b.em)
  }, [maos, sala, o.eu])

  return {
    reacoes,
    reagir,
    maos: ordemDasMaos,
    minhaMao,
    levantarMao,
    abaixarTodas,
    /** Quem apresenta e liberou os rabiscos (identidades). */
    liberados,
    liberarRabiscos,
    limparRabiscos,
    quadro,
    desenhar,
    mandar,
  }
}

export type RecursosVivos = ReturnType<typeof useRecursos>

/** O canvas assina o quadro e redesenha quando algo muda. */
export function useVersaoDoQuadro(quadro: QuadroRabiscos) {
  return useSyncExternalStore(quadro.assinar, () => quadro.versao)
}
