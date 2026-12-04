import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useNotificacao } from '@/componentes/ui'
import { ContextoChamadas, ContextoTela } from './contexto'
import type { EstadoChamadas, NaChamada, Recebendo } from './contexto'
import { APARELHO, TEMPO_JANELA_RECEBENDO_MS, TEMPO_TOCANDO_MS } from './regras'
import { servicoReal } from './servico'
import type { ServicoChamadas } from './servico'
import type { ConversaParaLigar, SinalChamada } from './tipos'

/**
 * SESSAO-68 — o MOTOR das chamadas (o estado, o ouvido no canal pessoal, a
 * espera, as telas). Pedaço próprio: só baixa com a chave "Chamadas" ligada
 * (o provedor de ProvedorChamadas.tsx fica no pacote inicial e é só a casca).
 * A história e as regras: o comentário de ProvedorChamadas.tsx.
 */
const JanelaRecebendo = lazy(() => import('./JanelaRecebendo'))
const TelaChamada = lazy(() => import('./TelaChamada'))
const preCarregarTela = () => void import('./TelaChamada').catch(() => undefined)

const TERMINOU = new Set(['encerrada', 'perdida', 'recusada', 'cancelada'])

type BaseChamada = Omit<NaChamada, 'conexao' | 'chamadaId' | 'situacao' | 'atendidaEm' | 'minimizada'>

export default function ProvedorLigado({
  eu,
  souTablet,
  servico = servicoReal,
  Tela = TelaChamada,
  aoValor,
}: {
  eu: string
  souTablet: boolean
  servico?: ServicoChamadas
  Tela?: ComponentType
  /** O estado sobe para o provedor (que segura o contexto acima das telas do app). */
  aoValor: (v: EstadoChamadas | null) => void
}) {
  const notificar = useNotificacao()
  const [chamada, setChamada] = useState<NaChamada | null>(null)
  const [recebendo, setRecebendo] = useState<Recebendo | null>(null)
  const [espera, setEspera] = useState<NaChamada | null>(null)
  const [vivas, setVivas] = useState<Map<number, { chamadaId: number; video: boolean }>>(() => new Map())
  // espelhos para o ouvinte do canal (que não se reassina a cada mudança)
  const chamadaRef = useRef<NaChamada | null>(null)
  const recebendoRef = useRef<Recebendo | null>(null)
  const esperaRef = useRef<NaChamada | null>(null)
  useEffect(() => {
    chamadaRef.current = chamada
    recebendoRef.current = recebendo
    esperaRef.current = espera
  }, [chamada, recebendo, espera])

  const aviso = useCallback(
    (titulo: string, tom: 'informativo' | 'atencao' | 'danificado' = 'informativo') => notificar({ titulo, tom }),
    [notificar],
  )

  // ---- o canal pessoal: o banco empurra tocar / atendida / recusou / saiu / encerrar
  useEffect(() => {
    const aoSinal = (s: SinalChamada) => {
      setVivas((m) => {
        const novo = new Map(m)
        if (s.acao === 'encerrar' || TERMINOU.has(s.situacao)) {
          if (novo.get(s.conversa_id)?.chamadaId === s.chamada_id) novo.delete(s.conversa_id)
        } else {
          novo.set(s.conversa_id, { chamadaId: s.chamada_id, video: s.video })
        }
        return novo
      })

      const atual = chamadaRef.current
      const tocandoAgora = recebendoRef.current
      const naEspera = esperaRef.current

      if (s.acao === 'tocar') {
        // SESSAO-68: o tablet do setor não recebe ligação particular (o banco já
        // não deixa; aqui é a garantia de que ele nunca toca por isso)
        if (souTablet && s.tipo_conversa === 'particular') return
        if (atual?.chamadaId === s.chamada_id || naEspera?.chamadaId === s.chamada_id || tocandoAgora) return // a segunda espera a primeira
        preCarregarTela()
        setRecebendo({ sinal: s })
        return
      }

      if (tocandoAgora?.sinal.chamada_id === s.chamada_id) {
        if (s.acao === 'atendida' && s.por === eu && s.aparelho !== APARELHO) {
          setRecebendo(null)
          aviso('Chamada atendida em outro aparelho.')
        } else if (s.acao === 'recusou' && s.por === eu) {
          setRecebendo(null)
        } else if (s.acao === 'encerrar') {
          setRecebendo(null)
          if (s.situacao !== 'recusada') aviso(`Chamada perdida de ${tocandoAgora.sinal.de_nome ?? 'alguém'}.`, 'atencao')
        }
      }

      // SESSAO-68: a chamada em espera também ouve o fim (e a entrada por outra aba)
      if (naEspera && naEspera.chamadaId === s.chamada_id) {
        if (s.acao === 'encerrar') {
          setEspera(null)
          aviso('A chamada em espera terminou.')
        } else if (s.acao === 'atendida' && s.por === eu && s.aparelho !== APARELHO) {
          setEspera(null)
          aviso('A chamada em espera continuou em outro aparelho.')
        }
      }

      if (atual && atual.chamadaId === s.chamada_id) {
        if (s.acao === 'atendida' && s.por !== eu) {
          setChamada((f) => (f ? { ...f, situacao: 'em_andamento', atendidaEm: f.atendidaEm ?? Date.now() } : f))
        } else if (s.acao === 'atendida' && s.por === eu && s.aparelho !== APARELHO) {
          // eu mesmo entrei por outra aba: a sala aceita a pessoa uma vez só
          setChamada(null)
          aviso('A chamada continuou em outro aparelho.')
        } else if (s.acao === 'encerrar') {
          setChamada(null)
          const motivo: Record<string, string> = {
            recusada: atual.tipoConversa === 'particular' ? `${atual.titulo} recusou a chamada.` : 'Ninguém atendeu.',
            perdida: atual.souQuemLigou ? 'Ninguém atendeu.' : 'A chamada terminou.',
            cancelada: 'A chamada foi cancelada.',
            encerrada: 'Chamada encerrada.',
          }
          aviso(motivo[s.situacao] ?? 'Chamada encerrada.')
        }
      }
    }
    return servico.ouvir(eu, aoSinal)
  }, [eu, souTablet, servico, aviso])

  // ---- 45 s tocando sem ninguém atender → "perdida" (o fato nasce daqui)
  const tocandoId = chamada?.souQuemLigou && chamada.situacao === 'tocando' ? chamada.chamadaId : null
  useEffect(() => {
    if (tocandoId === null) return
    const relogio = setTimeout(() => {
      void servico.pedir({ acao: 'encerrar', chamada_id: tocandoId, motivo: 'sem_resposta' }).catch(() => undefined)
      setChamada((f) => (f?.chamadaId === tocandoId ? null : f))
      aviso('Ninguém atendeu.')
    }, TEMPO_TOCANDO_MS)
    return () => clearTimeout(relogio)
  }, [tocandoId, servico, aviso])

  // ---- quem recebe: a janela some sozinha se o fim nunca chegar (rede caiu)
  const recebendoId = recebendo?.sinal.chamada_id ?? null
  useEffect(() => {
    if (recebendoId === null) return
    const relogio = setTimeout(() => setRecebendo(null), TEMPO_JANELA_RECEBENDO_MS)
    return () => clearTimeout(relogio)
  }, [recebendoId])

  // ---- as ações
  const conectar = useCallback(
    async (
      base: BaseChamada,
      pedido: { acao: 'iniciar'; conversa_id: number; video: boolean } | { acao: 'entrar'; chamada_id: number },
    ) => {
      setChamada({ ...base, chamadaId: null, situacao: 'iniciando', atendidaEm: null, conexao: null, minimizada: false })
      preCarregarTela()
      try {
        const r = await servico.pedir({ ...pedido, aparelho: APARELHO })
        const c = r.chamada
        setChamada((f) =>
          f && f.conversaId === base.conversaId && f.chamadaId === null
            ? {
                ...f,
                chamadaId: c.chamada_id,
                video: c.video,
                situacao: c.situacao,
                souQuemLigou: c.iniciada_por === eu,
                atendidaEm:
                  c.situacao === 'em_andamento' ? (c.atendida_em ? Date.parse(c.atendida_em) : Date.now()) : null,
                conexao: { servidor: r.servidor, credencial: r.credencial },
              }
            : f,
        )
      } catch (e) {
        setChamada((f) => (f && f.chamadaId === null ? null : f))
        aviso(e instanceof Error ? e.message : 'Não deu para completar a chamada.', 'danificado')
      }
    },
    [servico, eu, aviso],
  )

  const sairDaAtual = useCallback(() => {
    const atual = chamadaRef.current
    if (!atual || atual.chamadaId === null) return
    const motivo = atual.souQuemLigou && atual.situacao === 'tocando' ? 'cancelar' : 'sair'
    void servico.pedir({ acao: 'encerrar', chamada_id: atual.chamadaId, motivo }).catch(() => undefined)
  }, [servico])

  const atender = useCallback(
    (comCamera: boolean) => {
      const r = recebendoRef.current
      if (!r) return
      const atual = chamadaRef.current
      // SESSAO-68 (o dono, 02/12): a chamada em curso vai para a ESPERA (não
      // encerra) — no máximo uma em espera. A que ainda nem conectou (eu
      // ligando, ninguém atendeu) é cancelada, como antes.
      const emCurso = atual !== null && atual.chamadaId !== null && atual.conexao !== null && atual.situacao === 'em_andamento'
      if (emCurso && esperaRef.current) {
        aviso('Você já tem uma chamada em espera. Encerre uma delas para atender esta.', 'atencao')
        return
      }
      setRecebendo(null)
      if (atual) {
        if (emCurso) {
          const indo = { ...atual, minimizada: true }
          esperaRef.current = indo
          setEspera(indo)
        } else {
          sairDaAtual()
        }
        chamadaRef.current = null
      }
      const s = r.sinal
      const particular = s.tipo_conversa === 'particular'
      void conectar(
        {
          conversaId: s.conversa_id,
          tipoConversa: s.tipo_conversa ?? 'particular',
          titulo: (particular ? s.de_nome : s.nome_conversa) ?? s.de_nome ?? 'Chamada',
          foto: particular ? (s.de_foto ?? null) : null,
          video: s.video,
          souQuemLigou: false,
          comCamera,
        },
        { acao: 'entrar', chamada_id: s.chamada_id },
      )
    },
    [conectar, sairDaAtual, aviso],
  )

  const ligar = useCallback(
    (conversa: ConversaParaLigar, video: boolean) => {
      // está tocando para mim nesta conversa: ligar = atender (nada de segundo pedido)
      if (recebendoRef.current?.sinal.conversa_id === conversa.conversa_id) {
        atender(video)
        return
      }
      if (chamadaRef.current) {
        aviso('Você já está numa chamada. Saia dela para ligar de novo.', 'atencao')
        return
      }
      void conectar(
        {
          conversaId: conversa.conversa_id,
          tipoConversa: conversa.tipo,
          titulo: conversa.titulo,
          foto: conversa.foto_caminho,
          video,
          souQuemLigou: true,
          comCamera: video,
        },
        { acao: 'iniciar', conversa_id: conversa.conversa_id, video },
      )
    },
    [conectar, aviso, atender],
  )

  const recusar = useCallback(() => {
    const r = recebendoRef.current
    if (!r) return
    setRecebendo(null)
    void servico.pedir({ acao: 'recusar', chamada_id: r.sinal.chamada_id }).catch(() => undefined)
  }, [servico])

  const encerrar = useCallback(() => {
    sairDaAtual()
    setChamada(null)
  }, [sairDaAtual])

  const entrarNaViva = useCallback(
    (conversa: ConversaParaLigar) => {
      const viva = vivas.get(conversa.conversa_id)
      if (!viva || chamadaRef.current) return
      // a janela "chamada entrando" desta chamada está aberta: entrar = atender
      // (fecha a janela e para o toque; um pedido só)
      if (recebendoRef.current?.sinal.chamada_id === viva.chamadaId) {
        atender(viva.video)
        return
      }
      void conectar(
        {
          conversaId: conversa.conversa_id,
          tipoConversa: conversa.tipo,
          titulo: conversa.titulo,
          foto: conversa.foto_caminho,
          video: viva.video,
          souQuemLigou: false,
          comCamera: viva.video,
        },
        { acao: 'entrar', chamada_id: viva.chamadaId },
      )
    },
    [vivas, conectar, atender],
  )

  // SESSAO-66: pela mensagem da linha do tempo ou pela notificação do sistema
  const entrarPorId = useCallback(
    (conversa: ConversaParaLigar, chamadaId: number, video: boolean) => {
      if (recebendoRef.current?.sinal.chamada_id === chamadaId) {
        atender(video)
        return
      }
      if (chamadaRef.current) {
        if (chamadaRef.current.chamadaId !== chamadaId) {
          aviso('Você já está numa chamada. Saia dela para entrar nesta.', 'atencao')
        }
        return
      }
      void conectar(
        {
          conversaId: conversa.conversa_id,
          tipoConversa: conversa.tipo,
          titulo: conversa.titulo,
          foto: conversa.foto_caminho,
          video,
          souQuemLigou: false,
          comCamera: video,
        },
        { acao: 'entrar', chamada_id: chamadaId },
      )
    },
    [conectar, aviso, atender],
  )

  const recusarPorId = useCallback(
    (chamadaId: number) => {
      if (recebendoRef.current?.sinal.chamada_id === chamadaId) setRecebendo(null)
      void servico.pedir({ acao: 'recusar', chamada_id: chamadaId }).catch(() => undefined)
    },
    [servico],
  )

  // SESSAO-66: o app foi aberto pela notificação da chamada (sistema fechado):
  // "?chamada=31&acao=atender|recusar" — age uma vez e limpa o endereço.
  const local = useLocation()
  const navegar = useNavigate()
  useEffect(() => {
    const q = new URLSearchParams(local.search)
    const id = Number(q.get('chamada'))
    const acao = q.get('acao')
    if (!id || (acao !== 'atender' && acao !== 'recusar')) return
    // revisão r1: TUDO é lido antes de limpar o endereço (o tipo da conversa
    // era lido depois do delete e a chamada de grupo entrava como particular)
    const conversa = {
      conversa_id: Number(q.get('c')),
      tipo: q.get('tc') || 'particular',
      titulo: q.get('nome') || 'Chamada',
      foto_caminho: null,
    }
    const video = q.get('video') === '1'
    for (const k of ['acao', 'chamada', 'video', 'tc', 'nome']) q.delete(k)
    navegar({ pathname: local.pathname, search: q.toString() ? `?${q}` : '' }, { replace: true })
    if (acao === 'recusar') recusarPorId(id)
    else entrarPorId(conversa, id, video)
  }, [local.search, local.pathname, navegar, entrarPorId, recusarPorId])

  // SESSAO-66: o clique num aviso do sistema com a aba já aberta — o service
  // worker manda a tela (sem recarregar a página)
  useEffect(() => {
    const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined
    if (!sw) return
    const aoMensagem = (e: MessageEvent) => {
      const d = e.data as { tipo?: string; url?: string } | null
      if (d?.tipo === 'domoby-abrir' && typeof d.url === 'string' && d.url.startsWith('/')) navegar(d.url)
    }
    sw.addEventListener('message', aoMensagem)
    return () => sw.removeEventListener('message', aoMensagem)
  }, [navegar])

  const minimizar = useCallback((sim: boolean) => setChamada((f) => (f ? { ...f, minimizada: sim } : f)), [])

  // ---- SESSAO-68: a chamada em espera
  const alternar = useCallback(() => {
    const ativa = chamadaRef.current
    const esp = esperaRef.current
    if (!esp) return
    if (ativa && (ativa.chamadaId === null || ativa.conexao === null)) {
      aviso('Espere esta chamada conectar para trocar.', 'atencao')
      return
    }
    const volta = { ...esp, minimizada: false }
    const vai = ativa ? { ...ativa, minimizada: true } : null
    chamadaRef.current = volta
    esperaRef.current = vai
    setChamada(volta)
    setEspera(vai)
  }, [aviso])

  const encerrarEspera = useCallback(() => {
    const esp = esperaRef.current
    if (!esp) return
    if (esp.chamadaId !== null) {
      void servico.pedir({ acao: 'encerrar', chamada_id: esp.chamadaId, motivo: 'sair' }).catch(() => undefined)
    }
    esperaRef.current = null
    setEspera(null)
  }, [servico])

  const falhouEspera = useCallback(
    (mensagem: string) => {
      encerrarEspera()
      aviso(mensagem, 'danificado')
    },
    [encerrarEspera, aviso],
  )

  const falhou = useCallback(
    (mensagem: string) => {
      sairDaAtual()
      setChamada(null)
      aviso(mensagem, 'danificado')
    },
    [sairDaAtual, aviso],
  )

  // SESSAO-72: moderar a chamada ativa (o banco confere quem administra)
  const moderar = useCallback(
    async (acao: 'silenciar' | 'remover' | 'silenciar_todos', alvo?: string) => {
      const id = chamadaRef.current?.chamadaId
      if (!id) return
      if (acao === 'silenciar_todos') await servico.pedir({ acao, chamada_id: id })
      else if (alvo) await servico.pedir({ acao, chamada_id: id, alvo })
    },
    [servico],
  )

  const valor = useMemo<EstadoChamadas>(
    () => ({
      eu,
      chamada,
      emEspera: espera,
      souTablet,
      recebendo,
      vivas,
      ligar,
      atender,
      recusar,
      encerrar,
      entrarNaViva,
      entrarPorId,
      recusarPorId,
      minimizar,
      falhou,
      alternar,
      encerrarEspera,
      falhouEspera,
      moderar,
    }),
    [eu, chamada, espera, souTablet, recebendo, vivas, ligar, atender, recusar, encerrar, entrarNaViva, entrarPorId, recusarPorId, minimizar, falhou, alternar, encerrarEspera, falhouEspera, moderar],
  )

  // o provedor de fora mostra o mesmo estado às telas do app (um quadro depois)
  useEffect(() => {
    aoValor(valor)
  }, [valor, aoValor])
  useEffect(() => () => aoValor(null), [aoValor])

  return (
    <ContextoChamadas.Provider value={valor}>
      <Suspense fallback={null}>
        {/* SESSAO-68: a ativa e a em espera ficam MONTADAS (a sala da que espera
            continua conectada, muda); a chave é a conversa — trocar uma pela
            outra não derruba nenhuma das duas */}
        {[chamada && { c: chamada, esperando: false }, espera && { c: espera, esperando: true }].map((t) =>
          t ? (
            <ContextoTela.Provider key={t.c.conversaId} value={{ chamada: t.c, emEspera: t.esperando }}>
              <Tela />
            </ContextoTela.Provider>
          ) : null,
        )}
        {recebendo && <JanelaRecebendo />}
      </Suspense>
    </ContextoChamadas.Provider>
  )
}
