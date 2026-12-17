import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, UIEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, BellOff, EllipsisVertical, Images, Search, Users, WifiOff } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import {
  apagarMensagem,
  buscarMensagens,
  editarMensagem,
  enviarMensagem,
  favoritar,
  fixarMensagem,
  marcarLida,
  MAX_PAGINAS_ATE_CITADA,
  novoIdDeEnvio,
  reagir,
} from '../api'
import type { Envio } from '../api'
import { acharConversa, aplicarLida, aplicarMensagemNova, estaSilenciada } from '../cache'
import type { CacheConversas } from '../cache'
import {
  aplicarReacao,
  emOrdem,
  tirarLocal,
  juntarMensagem,
  juntarTrecho,
  marcarLocal,
  mensagemLocal,
  minhaReacao,
  trocarMensagem,
} from '../cacheMensagens'
import type { CacheMensagens } from '../cacheMensagens'
import { Compositor } from '../compositor/Compositor'
import type { EnvioDoEncaixe } from '../compositor/contrato'
import { chaveConversa, chaveConversas, chaveMensagens, mexerNasListas, useMensagens, useResumoConversa } from '../consultas'
import { useChat } from '../contexto'
import { BuscaNaConversa } from '../conversa/BuscaNaConversa'
import { FaixaFixadas } from '../conversa/FaixaFixadas'
import { textoDeQuemDigita, useEfemeros, useQuemDigita } from '../efemeros'
import { chaveDoDia, rotuloDoDia } from '../formato'
import { Bolha } from '../mensagem/Bolha'
import { previaDadosDe, previaDoTipo } from '../mensagem/previa'
import { rolagemSuave } from '../aparelho'
import type { AcoesDaBolha } from '../mensagem/Bolha'
import { textoPresenca, usePresencaDe } from '../presenca'
import { BolinhaPresenca } from '../BolinhaPresenca'
import { useSemRede } from '../rede'
import type { ConversaResumo, MensagemChat } from '../tipos'
import { useAcoesDaConversa } from './acoesDaConversa'
import { AvatarChat } from './AvatarChat'
import { MenuDeAcoes } from './MenuDeAcoes'
import { ModalApagar, ModalDadosMensagem, ModalEncaminhar, ModalQuemReagiu } from './ModaisDaMensagem'
import { ContextoMidia } from '../midia/contexto'
import type { AcoesDaMidia } from '../midia/contexto'

// SESSAO-61: "Mídia, links e documentos" — pedaço próprio, só no clique
const ModalMidiaDaConversa = lazy(() => import('../midia/ModalMidiaDaConversa'))
import { confirmarCiencia as confirmarCienciaApi, encerrarEnquete, votar } from '../grupos/api'
import { aplicarCiencia, trocarEnquete, votoOtimista } from '../grupos/cacheGrupos'
import { ContextoConversaGrupo } from '../grupos/contextoConversa'
import type { ContextoDaConversa } from '../grupos/contextoConversa'
import { DadosDaConversaSobDemanda as DadosDaConversa, DadosGrupoVazioSobDemanda as DadosGrupoVazio, ModalCienciasSobDemanda as ModalCiencias, ModalVotosSobDemanda as ModalVotos } from '../grupos/sobDemanda'
import { PainelGrupoExcluido } from '../grupos/PainelGrupoExcluido'
import { quandoExcluiu } from '../grupos/exclusao'
import { marcarSoLeitura } from '../soLeitura'
import { BotoesChamada } from '../chamadas/BotoesChamada'
import { ChamadasDesligadasAdmin } from '../chamadas/ChamadasDesligadas'
import { podeLigarNaConversa } from '../chamadas/regras'
import { useRecursosChat } from '../recursos'
import { useFolgaDoChat } from '@/lib/folgaDoChat'
import { estadoAtual as estadoDoReprodutor, fechar as fecharReprodutor } from '../midia/reprodutor'
import { pode } from '@/permissoes/motor'

/** SESSAO-68: o áudio apagado para de tocar (o arquivo some do armário). */
function pararAudioApagado(mensagemId: number) {
  if (estadoDoReprodutor().faixa?.mensagemId === mensagemId) fecharReprodutor()
}

/**
 * Uma conversa aberta (SESSAO-26 → Chat 2.0). Abrir = UMA assinatura de
 * websocket (o canal da conversa; + o dos efêmeros) + UMA página de 30
 * mensagens; rolar ao topo traz a de antes; fechar desinscreve e joga o
 * cache fora. O que chega pelo websocket muda o cache no lugar.
 * Quem usa monta com `key={conversaId}` (cada conversa nasce limpa).
 * `irParaInicial`: abrir já rolando até uma mensagem (favoritas, busca).
 */
interface PropsPainel {
  conversaId: number
  aoVoltar?: () => void
  compacto?: boolean
  irParaInicial?: number | null
  /** SESSAO-65: abrir outra conversa (o "Mandar mensagem" dos membros). */
  aoAbrirConversa?: (conversaId: number) => void
}

/**
 * A conversa aberta. ↩️ SESSAO-71 (o dono, 03/12): o grupo EXCLUÍDO (na lista
 * de quem estava) abre só o aviso "Este grupo foi excluído…" e o "Apagar da
 * minha lista" — nada de mensagens, mídia nem membros; o grupo VAZIO aberto
 * pelo super admin abre só para leitura (as portas dele, sem nada ao vivo).
 * Enquanto o resumo ainda não chegou (aberto por link), espera — para não
 * pedir mensagens que o banco vai recusar.
 */
export function PainelConversa(props: PropsPainel) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const { pronto } = useChat()
  const { resumo, carregando, ausente } = useResumoConversa(eu, props.conversaId, pronto)
  if (!resumo && carregando) {
    return <p className="flex h-full items-center justify-center p-6 text-sm text-texto-suave">Abrindo a conversa…</p>
  }
  // revisão r1: conversa que não é mais minha (apaguei da lista pelo menu com ela aberta,
  // ou um link velho) — nunca o painel normal com a caixa de escrever
  if (!resumo && ausente) {
    return (
      <div role="status" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-texto-suave">Esta conversa não está mais na sua lista.</p>
        {props.aoVoltar && (
          <Botao variante="secundaria" icone={<ArrowLeft />} onClick={props.aoVoltar}>
            Voltar às conversas
          </Botao>
        )}
      </div>
    )
  }
  if (resumo?.excluida_em && !resumo.so_leitura) {
    return <PainelGrupoExcluido conversa={resumo} eu={eu} aoVoltar={props.aoVoltar} compacto={props.compacto} />
  }
  if (resumo?.so_leitura) {
    // as leituras desta conversa vão pelas portas do super admin (registro idempotente)
    marcarSoLeitura(props.conversaId)
    return <PainelConversaAberta {...props} soLeitura />
  }
  return <PainelConversaAberta {...props} />
}

function PainelConversaAberta({
  conversaId,
  aoVoltar,
  compacto = false,
  irParaInicial = null,
  aoAbrirConversa,
  soLeitura = false,
}: PropsPainel & { soLeitura?: boolean }) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const podeConfigurarChat = pode(perfil, 'configuracoes.chat.gerir')
  const veHistorico = pode(perfil, 'chat.mensagem.historico')
  // SESSAO-76: os gestos do chat perguntam ao catálogo (o banco confere de novo)
  const fixaMensagem = pode(perfil, 'chat.mensagem.fixar')
  const mencionaTodos = pode(perfil, 'chat.mencionar_todos')
  // SESSAO-69: com a chave "Chamadas" desligada, só o administrador vê o telefone apagado
  const chamadasLigadas = useRecursosChat().chamadas
  const folgaDoChat = useFolgaDoChat()
  const { pronto, definirConversaVisivel } = useChat()
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const chave = chaveMensagens(eu, conversaId)

  const { resumo, carregando, erro } = useResumoConversa(eu, conversaId, pronto)
  const mensagens = useMensagens(eu, conversaId, !soLeitura)
  const cache = mensagens.data
  const ordenadas = useMemo(() => emOrdem(cache), [cache])
  // SESSAO-68: apagada por quem escreveu (ao vivo) — o áudio dela para aqui também
  useEffect(() => {
    const f = estadoDoReprodutor().faixa
    if (f && f.conversaId === conversaId && ordenadas.some((m) => m.id === f.mensagemId && m.apagada_em)) fecharReprodutor()
  }, [ordenadas, conversaId])
  const primeira = cache?.pages[0]
  const minLida = primeira?.min_lida ?? 0
  const fixadas = primeira?.fixadas ?? []
  const reais = ordenadas.filter((m) => !m.local)
  const ultima = ordenadas[ordenadas.length - 1]
  const ultimaRealId = reais[reais.length - 1]?.id ?? null

  const avisar = useEfemeros(conversaId, eu, perfil?.nome ?? '', !soLeitura)
  const quemDigita = useQuemDigita(conversaId)
  // SESSAO-68 (o dono, 02/12): online / ausente pelo mesmo tempo da plataforma
  const outroPresenca = usePresencaDe(resumo?.tipo === 'particular' ? resumo.outro_id : null)
  const acoesConversa = useAcoesDaConversa(eu)
  const semRede = useSemRede()

  const [resposta, setResposta] = useState<MensagemChat | null>(null)
  const [editando, setEditando] = useState<MensagemChat | null>(null)
  const [encaminhar, setEncaminhar] = useState<MensagemChat | null>(null)
  const [dados, setDados] = useState<MensagemChat | null>(null)
  const [reacoesDe, setReacoesDe] = useState<MensagemChat | null>(null)
  const [apagar, setApagar] = useState<MensagemChat | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [midiaAberta, setMidiaAberta] = useState(false)
  // SESSAO-65: o painel "Dados do grupo" e os da enquete/ciência
  const [dadosAberto, setDadosAberto] = useState(false)
  const [votosDe, setVotosDe] = useState<MensagemChat | null>(null)
  const [cienciasDe, setCienciasDe] = useState<MensagemChat | null>(null)
  const [menuConversa, setMenuConversa] = useState<{ x: number; y: number } | null>(null)
  const [destacada, setDestacada] = useState<number | null>(null)
  const [focoPedido, setFocoPedido] = useState(0)
  const [noFim, setNoFim] = useState(true)
  // até onde a pessoa viu (o fim da conversa na última vez em que esteve lá)
  const [vistoAte, setVistoAte] = useState<number | null>(null)
  const [abaVisivel, setAbaVisivel] = useState(() => document.visibilityState === 'visible')
  const [alvo, setAlvo] = useState<number | null>(irParaInicial)

  const rolagem = useRef<HTMLDivElement>(null)
  const posicionou = useRef(false)
  const pertoDoFim = useRef(true)
  const antesDeCarregar = useRef<{ altura: number; topo: number } | null>(null)
  const idProvisorio = useRef(-1)
  // SESSAO-61: o "preparar" de cada envio de arquivo/áudio (o reenvio chama de novo)
  const preparos = useRef(new Map<string, (clienteId: string) => Promise<Record<string, unknown>>>())
  const ultimaVista = useRef<number | null>(null)
  const tempoDestaque = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // SESSAO-67 (auditoria): o aviso falado da mensagem nova (região escondida,
  // escrita direto — não redesenha a conversa)
  const regiaoAnuncio = useRef<HTMLParagraphElement>(null)

  useEffect(() => () => clearTimeout(tempoDestaque.current), [])

  // o meu ponteiro quando a 1ª página foi lida (os eventos não mexem nele):
  // a divisória "N mensagens não lidas"
  const ponteiroAoAbrir = primeira?.ponteiro ?? null
  const divisoria = useMemo(() => {
    const p = ponteiroAoAbrir
    if (p === null) return null
    const naoLidas = ordenadas.filter((m) => !m.local && m.id > p && m.autor_id !== eu)
    return naoLidas.length > 0 ? { id: naoLidas[0].id, qtd: naoLidas.length } : null
  }, [ordenadas, eu, ponteiroAoAbrir])

  // Esta conversa está à vista: mensagem nova nela não vira "não lida".
  useEffect(() => {
    definirConversaVisivel(conversaId)
    return () => definirConversaVisivel(null)
  }, [conversaId, definirConversaVisivel])

  // Lida (POST) quando há algo novo (ou a conversa estava "marcada como não
  // lida") e a aba está à vista. O badge cai na hora.
  // SESSAO-67 (auditoria): no máximo uma marcação a cada 2 s (antes era uma por
  // mensagem, com 400 ms) — a que está esperando leva sempre a última mensagem
  // e vai na hora se a aba some ou a conversa fecha/troca (nada se perde).
  const ultimaLida = resumo?.ultima_lida_id ?? 0
  const marcada = Boolean(resumo?.marcada_nao_lida)
  const lidaPendente = useRef<{ id: number; espera: ReturnType<typeof setTimeout> } | null>(null)
  const enviarLidaPendente = useCallback(() => {
    const pendente = lidaPendente.current
    if (!pendente) return
    clearTimeout(pendente.espera)
    lidaPendente.current = null
    const id = pendente.id
    mexerNasListas(clienteQuery, eu, (c) => aplicarLida(c, conversaId, id))
    clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) =>
      r ? { ...r, ultima_lida_id: Math.max(r.ultima_lida_id, id), nao_lidas: 0, marcada_nao_lida: false } : r,
    )
    void marcarLida(conversaId, id).catch(() => {
      // falhou: o ponteiro fica onde estava e a próxima leitura corrige
    })
  }, [clienteQuery, eu, conversaId])

  useEffect(() => {
    // SESSAO-71: no grupo vazio do super admin não há "lida" (ele não participa)
    if (soLeitura || ultimaRealId === null || !abaVisivel || (ultimaRealId <= ultimaLida && !marcada)) return
    const pendente = lidaPendente.current
    if (pendente) {
      pendente.id = Math.max(pendente.id, ultimaRealId)
      return
    }
    lidaPendente.current = { id: ultimaRealId, espera: setTimeout(enviarLidaPendente, 2000) }
  }, [ultimaRealId, ultimaLida, marcada, abaVisivel, enviarLidaPendente, soLeitura])

  useEffect(() => {
    const aoMudar = () => {
      // a aba sumiu: a marcação que esperava vai agora (antes de a aba congelar)
      if (document.visibilityState !== 'visible') enviarLidaPendente()
      setAbaVisivel(document.visibilityState === 'visible')
    }
    document.addEventListener('visibilitychange', aoMudar)
    return () => {
      document.removeEventListener('visibilitychange', aoMudar)
      // fechou ou trocou de conversa: o que esperava vai na hora
      enviarLidaPendente()
    }
  }, [enviarLidaPendente])

  // Rolagem: abre na divisória das não lidas (ou no fim); página antiga
  // carregada não mexe no que se lê; mensagem nova desce sozinha se a pessoa
  // já estava no fim (ou é dela) — senão o "↓" conta as novas.
  useLayoutEffect(() => {
    const caixa = rolagem.current
    if (!caixa || ordenadas.length === 0) return
    if (!posicionou.current) {
      const marco = divisoria && caixa.querySelector<HTMLElement>('[data-divisoria]')
      if (marco) caixa.scrollTop = Math.max(0, marco.offsetTop - 48)
      else caixa.scrollTop = caixa.scrollHeight
      posicionou.current = true
      ultimaVista.current = ultima?.id ?? null
      return
    }
    const antes = antesDeCarregar.current
    if (antes) {
      caixa.scrollTop = caixa.scrollHeight - antes.altura + antes.topo
      antesDeCarregar.current = null
    }
  }, [ordenadas.length, divisoria, ultima?.id])

  useLayoutEffect(() => {
    const caixa = rolagem.current
    if (!caixa || !posicionou.current || !ultima) return
    if (ultimaVista.current === ultima.id) return
    ultimaVista.current = ultima.id
    if (pertoDoFim.current || ultima.autor_id === eu) caixa.scrollTop = caixa.scrollHeight
    // SESSAO-67 (auditoria): o leitor de tela ouve só a mensagem de outra pessoa
    // que chegou agora (não as da abertura nem as antigas carregadas em cima)
    if (!ultima.local && ultima.autor_id !== eu && ultima.tipo !== 'sistema') {
      const previa = previaDoTipo({
        tipo: ultima.tipo,
        texto: ultima.texto ?? null,
        previaDados: previaDadosDe(ultima),
        apagada: Boolean(ultima.apagada_em),
      })
      const curta = previa.length > 120 ? `${previa.slice(0, 120)}…` : previa
      if (regiaoAnuncio.current) regiaoAnuncio.current.textContent = `Nova mensagem de ${ultima.autor_nome || 'alguém'}: ${curta}`
    }
  }, [ultima, eu])

  // ir até uma mensagem: se ela já está carregada, rola e destaca; senão, o
  // trecho que falta vem de 10 em 10 (até 100 — o banco avisa se passar)
  const irPara = useCallback(
    async (id: number) => {
      const caixa = rolagem.current
      const el = caixa?.querySelector<HTMLElement>(`[data-mensagem="${id}"]`)
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: rolagemSuave() })
        setDestacada(id)
        // SESSAO-67 (auditoria): o tempo do destaque é limpo ao sair da conversa
        clearTimeout(tempoDestaque.current)
        tempoDestaque.current = setTimeout(() => setDestacada((d) => (d === id ? null : d)), 1800)
        return
      }
      const atual = clienteQuery.getQueryData<CacheMensagens>(chave)
      const maisAntiga = emOrdem(atual).find((m) => !m.local)?.id ?? null
      if (maisAntiga !== null && id > maisAntiga) return // já devia estar à vista
      try {
        // ↩️ SESSAO-68 (o dono, 02/12): o banco devolve no máximo 10 por vez —
        // as páginas seguem uma a uma até a citada (a 1ª confere que ela está
        // a até 100 mensagens; no máximo 10 idas)
        let cursor = maisAntiga
        for (let i = 0; i < MAX_PAGINAS_ATE_CITADA; i += 1) {
          const trecho = await buscarMensagens(conversaId, cursor, i === 0 ? id : null)
          const antes = cursor
          clienteQuery.setQueryData<CacheMensagens>(chave, (c) => juntarTrecho(c, trecho, antes))
          const reais = trecho.mensagens.filter((m) => !m.local)
          if (reais.length === 0 || reais.some((m) => m.id <= id)) break
          cursor = reais[reais.length - 1].id
        }
        setAlvo(id)
      } catch (e) {
        notificar({
          titulo: 'Não deu para ir até a mensagem',
          descricao: e instanceof Error ? e.message : undefined,
          tom: 'atencao',
        })
      }
    },
    [clienteQuery, chave, conversaId, notificar],
  )

  // o alvo pedido (abrir pelas favoritas/busca, ou depois de trazer o trecho)
  useEffect(() => {
    if (alvo === null || ordenadas.length === 0 || !posicionou.current) return
    const id = alvo
    setAlvo(null)
    void irPara(id)
  }, [alvo, ordenadas.length, irPara])

  function carregarAnteriores() {
    const caixa = rolagem.current
    if (!caixa || !mensagens.hasNextPage || mensagens.isFetchingNextPage) return
    antesDeCarregar.current = { altura: caixa.scrollHeight, topo: caixa.scrollTop }
    void mensagens.fetchNextPage()
  }

  function aoRolar(evento: UIEvent<HTMLDivElement>) {
    const caixa = evento.currentTarget
    const perto = caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < 120
    pertoDoFim.current = perto
    if (perto !== noFim) setNoFim(perto)
    if (perto) setVistoAte(ultimaRealId)
    else setVistoAte((v) => v ?? ultimaRealId)
    if (posicionou.current && caixa.scrollTop < 80) carregarAnteriores()
  }

  function descerAoFim() {
    const caixa = rolagem.current
    if (caixa) caixa.scrollTo({ top: caixa.scrollHeight, behavior: rolagemSuave() })
    setVistoAte(ultimaRealId)
  }

  // --- enviar: a bolha aparece na hora; a gravada troca a local; caiu a rede →
  // "Não enviada — tocar para reenviar" com o MESMO id (o banco não duplica)
  const mexer = (mudar: (c: CacheMensagens | undefined) => CacheMensagens | undefined) =>
    clienteQuery.setQueryData<CacheMensagens>(chave, mudar)

  async function mandar(envio: Envio) {
    try {
      // SESSAO-61: arquivo/áudio sobe ao armário antes (a bolha mostra o andamento)
      const preparar = preparos.current.get(envio.clienteId)
      const gravada = await enviarMensagem(
        conversaId,
        preparar ? { ...envio, dados: await preparar(envio.clienteId) } : envio,
      )
      preparos.current.delete(envio.clienteId)
      mexer((c) => juntarMensagem(c, gravada))
      const lista = clienteQuery.getQueryData<CacheConversas>(chaveConversas(eu))
      if (lista && acharConversa(lista, conversaId)) {
        clienteQuery.setQueryData(
          chaveConversas(eu),
          aplicarMensagemNova(
            lista,
            {
              conversa_id: conversaId,
              tipo_conversa: resumo?.tipo ?? 'particular',
              nome_conversa: resumo?.titulo ?? null,
              mensagem_id: gravada.id,
              autor_id: eu,
              autor_nome: gravada.autor_nome,
              autor_foto: gravada.autor_foto,
              previa: (gravada.texto ?? '').slice(0, 80),
              criada_em: gravada.criada_em,
              tipo: gravada.tipo,
              previa_dados: previaDadosDe(gravada),
            },
            { eu, visivel: true },
          ).cache,
        )
      }
    } catch (e) {
      // SESSAO-61: envio de arquivo cancelado na bolha — ela some, sem aviso
      if ((e as { cancelado?: boolean } | null)?.cancelado) {
        preparos.current.delete(envio.clienteId)
        mexer((c) => tirarLocal(c, envio.clienteId))
        return
      }
      mexer((c) => marcarLocal(c, envio.clienteId, 'falhou'))
      // revisão r1: o botão "Não enviada — tocar para reenviar" nasce embaixo da
      // bolha; a conversa desce até ele (no celular ele ficava atrás do compositor)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const caixa = rolagem.current
          const botao = caixa?.querySelector<HTMLElement>(`[data-reenviar="${envio.clienteId}"]`)
          if (botao) botao.scrollIntoView({ block: 'end' })
          else if (caixa) caixa.scrollTop = caixa.scrollHeight
        }),
      )
      notificar({
        titulo: 'Mensagem não enviada',
        descricao: e instanceof Error ? `${e.message} Toque em “Não enviada” para tentar de novo.` : undefined,
        tom: 'danificado',
      })
      throw e
    }
  }

  function enviarAgora(
    envio: Omit<Envio, 'clienteId'> & { preparar?: (clienteId: string) => Promise<Record<string, unknown>> },
  ) {
    const clienteId = novoIdDeEnvio()
    if (envio.preparar) preparos.current.set(clienteId, envio.preparar)
    const citada = resposta
    const local = mensagemLocal({
      conversaId,
      eu,
      nome: perfil?.nome ?? '',
      foto: perfil?.foto_caminho ?? null,
      texto: envio.texto,
      tipo: envio.tipo,
      dados: envio.dados,
      clienteId,
      idProvisorio: idProvisorio.current--,
      resposta: citada
        ? {
            id: citada.id,
            autor_id: citada.autor_id,
            autor_nome: citada.autor_nome,
            tipo: citada.tipo,
            texto: citada.texto,
            previa_dados: null,
            apagada: false,
          }
        : null,
    })
    mexer((c) =>
      c && c.pages.length > 0
        ? { ...c, pages: [{ ...c.pages[0], mensagens: [local, ...c.pages[0].mensagens] }, ...c.pages.slice(1)] }
        : c,
    )
    setResposta(null)
    pertoDoFim.current = true
    return mandar({ ...envio, respostaA: citada?.id ?? null, clienteId })
  }

  const editar = useMutation({
    mutationFn: ({ m, texto }: { m: MensagemChat; texto: string }) => editarMensagem(m.id, texto),
    onSuccess: (_v, { m, texto }) => {
      mexer((c) =>
        trocarMensagem(c, {
          id: m.id,
          texto,
          editada_em: new Date().toISOString(),
          editada_vezes: (m.editada_vezes ?? 0) + 1,
        }),
      )
      setEditando(null)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para editar', descricao: e.message, tom: 'danificado' }),
  })

  const apagarMut = useMutation({
    mutationFn: (m: MensagemChat) => apagarMensagem(m.id),
    onSuccess: (_v, m) => {
      // SESSAO-68: apagar é apagar de verdade — some tudo, para todos (nem o admin guarda o texto)
      mexer((c) => trocarMensagem(c, { id: m.id, apagada_em: new Date().toISOString() }))
      pararAudioApagado(m.id)
      setApagar(null)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para apagar', descricao: e.message, tom: 'danificado' }),
  })

  const acoes: AcoesDaBolha = {
    responder: (m) => {
      setEditando(null)
      setResposta(m)
      setFocoPedido((n) => n + 1)
    },
    reagir: (m, emoji) => {
      const anterior = minhaReacao(m)
      const novo = anterior === emoji ? null : emoji
      mexer((c) => aplicarReacao(c, { mensagem_id: m.id, emoji: novo, anterior, minha: true }))
      reagir(m.id, novo).catch((e: Error) => {
        mexer((c) => aplicarReacao(c, { mensagem_id: m.id, emoji: anterior, anterior: novo, minha: true }))
        notificar({ titulo: 'Não deu para reagir', descricao: e.message, tom: 'danificado' })
      })
    },
    encaminhar: setEncaminhar,
    favoritar: (m) => {
      const nova = !m.favorita
      mexer((c) => trocarMensagem(c, { id: m.id, favorita: nova }))
      favoritar(m.id, nova).catch((e: Error) => {
        mexer((c) => trocarMensagem(c, { id: m.id, favorita: !nova }))
        notificar({ titulo: 'Não deu para favoritar', descricao: e.message, tom: 'danificado' })
      })
    },
    fixar: (m, fixar) => {
      fixarMensagem(m.id, fixar)
        .then(() =>
          notificar({ titulo: fixar ? 'Mensagem fixada no topo da conversa' : 'Mensagem desafixada', tom: 'perfeito' }),
        )
        .catch((e: Error) =>
          notificar({ titulo: fixar ? 'Não deu para fixar' : 'Não deu para desafixar', descricao: e.message, tom: 'atencao' }),
        )
    },
    dados: setDados,
    editar: (m) => {
      setResposta(null)
      setEditando(m)
      setFocoPedido((n) => n + 1)
    },
    apagar: setApagar,
    reenviar: (m) => {
      if (!m.cliente_id) return
      mexer((c) => marcarLocal(c, m.cliente_id!, 'enviando'))
      void mandar({
        tipo: m.tipo,
        texto: m.texto ?? '',
        dados: m.dados ?? null,
        respostaA: m.resposta?.id ?? null,
        clienteId: m.cliente_id,
      }).catch(() => undefined)
    },
    irPara: (id) => void irPara(id),
    quemReagiu: setReacoesDe,
    copiar: (m) => {
      if (!navigator.clipboard) {
        notificar({ titulo: 'Este navegador não deixa copiar daqui', descricao: 'Selecione o texto e copie pelo menu do aparelho.', tom: 'atencao' })
        return
      }
      navigator.clipboard
        .writeText(m.texto ?? '')
        .then(() => notificar({ titulo: 'Texto copiado', tom: 'perfeito' }))
        .catch(() =>
          notificar({
            titulo: 'O navegador não deixou copiar',
            descricao: 'Libere a área de transferência para este site nas permissões do navegador, ou selecione o texto e copie.',
            tom: 'atencao',
          }),
        )
    },
  }

  // SESSAO-71: no grupo vazio do super admin nada se mexe
  const avisarSoLeitura = () =>
    notificar({ titulo: 'Este grupo é só para leitura', descricao: 'Ninguém mais participa dele.', tom: 'informativo' })
  // SESSAO-61: o visualizador de fotos encaminha e vai até a mensagem pelos mesmos caminhos
  const acoesDaMidia: AcoesDaMidia = { irPara: (id) => void irPara(id), encaminhar: setEncaminhar }
  // SESSAO-65: o que os desenhos da enquete e do aviso com ciência usam
  const contextoGrupo: ContextoDaConversa = {
    eu,
    conversaId,
    tipo: resumo?.tipo ?? 'particular',
    podePublicar: resumo?.tipo === 'avisos' && Boolean(resumo?.pode_escrever),
    votar: (m, opcoes) => {
      if (soLeitura) return avisarSoLeitura()
      const antes = m.enquete ?? { contagem: [], votantes: 0, minhas: [] }
      mexer((c) => trocarEnquete(c, m.id, votoOtimista(m, opcoes)))
      votar(m.id, opcoes)
        .then((res) => mexer((c) => trocarEnquete(c, m.id, res)))
        .catch((e: Error) => {
          mexer((c) => trocarEnquete(c, m.id, antes))
          notificar({ titulo: 'Não deu para votar', descricao: e.message, tom: 'atencao' })
        })
    },
    encerrarEnquete: (m) => {
      if (soLeitura) return avisarSoLeitura()
      encerrarEnquete(m.id)
        .then(() => {
          mexer((c) => trocarMensagem(c, { id: m.id, dados: { ...(m.dados ?? {}), encerrada: true } }))
          notificar({ titulo: 'Enquete encerrada', tom: 'perfeito' })
        })
        .catch((e: Error) => notificar({ titulo: 'Não deu para encerrar', descricao: e.message, tom: 'atencao' }))
    },
    verVotos: setVotosDe,
    confirmarCiencia: (m) => {
      if (soLeitura) return avisarSoLeitura()
      mexer((c) => aplicarCiencia(c, { mensagem_id: m.id, qtd: (m.ciencia?.qtd ?? 0) + 1, usuario_id: eu }, eu))
      confirmarCienciaApi(m.id)
        .then((r) => mexer((c) => aplicarCiencia(c, { mensagem_id: m.id, qtd: r.qtd, usuario_id: eu }, eu)))
        .catch((e: Error) => {
          mexer((c) => trocarMensagem(c, { id: m.id, ciencia: m.ciencia ?? { qtd: 0, minha: false } }))
          notificar({ titulo: 'Não deu para confirmar', descricao: e.message, tom: 'danificado' })
        })
    },
    verCiencias: setCienciasDe,
    trocarEnquete: (id, enquete) => mexer((c) => trocarEnquete(c, id, enquete)),
    titulo: resumo?.titulo ?? 'Chamada',
    foto: resumo?.foto_caminho ?? null,
    // SESSAO-70: o cartão do evento (editar, cancelar) e o do contato (Conversar)
    administra: Boolean(resumo?.administra),
    trocarMensagem: (parcial) => mexer((c) => trocarMensagem(c, parcial)),
    abrirConversa: aoAbrirConversa,
  }

  function editarUltimaMinha(): boolean {
    const minha = [...reais].reverse().find((m) => m.autor_id === eu && m.tipo === 'texto' && !m.apagada_em)
    if (!minha) return false
    acoes.editar(minha)
    return true
  }

  if (erro && !resumo) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-texto-suave">Esta conversa não está mais disponível para você.</p>
        {aoVoltar && (
          <Botao variante="secundaria" icone={<ArrowLeft />} onClick={aoVoltar}>
            Voltar às conversas
          </Botao>
        )}
      </div>
    )
  }

  const titulo = resumo?.titulo ?? (carregando ? 'Carregando…' : 'Conta excluída')
  const digitando = textoDeQuemDigita(quemDigita, resumo?.tipo === 'particular')
  const subtitulo = !resumo
    ? ''
    : soLeitura
      ? resumo.excluida_em
        ? `Grupo excluído por ${resumo.excluida_por_nome ?? 'alguém'} em ${quandoExcluiu(resumo.excluida_em)} · só leitura`
        : 'Todos saíram deste grupo · só leitura'
    : digitando
      ? digitando
      : resumo.tipo === 'canal'
        ? `${resumo.membros} pessoa${resumo.membros === 1 ? '' : 's'} no grupo`
        : resumo.tipo === 'avisos'
          ? resumo.pode_escrever
            ? 'Canal de avisos · você publica'
            : 'Canal de avisos · só quem publica escreve'
          : resumo.outro_ativo === false
            ? 'Esta pessoa não está mais ativa'
            : outroPresenca
              ? textoPresenca(outroPresenca)
              : 'Conversa particular — só vocês dois leem'
  // SESSAO-65: grupo e canal de avisos têm o painel "Dados do grupo/canal"
  const mostraPessoas = resumo && (resumo.tipo === 'canal' || resumo.tipo === 'avisos')
  const rotuloDados = resumo?.tipo === 'avisos' ? 'Dados do canal' : 'Dados do grupo'
  const podeFixar = !resumo || !fixaMensagem
    ? false
    : resumo.tipo === 'particular'
      ? true
      : resumo.tipo === 'avisos'
        ? resumo.pode_escrever
        : resumo.administra
  // as novas que chegaram enquanto a pessoa lia lá em cima (o contador do ↓)
  const novasAbaixo = noFim || vistoAte === null ? 0 : reais.filter((m) => m.id > vistoAte && m.autor_id !== eu).length
  const idsFixadas = new Set(fixadas.map((f) => f.mensagem_id))
  const botaoIcone =
    'toque-seguro inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil'

  return (
    <ContextoConversaGrupo.Provider value={contextoGrupo}>
    <section aria-label={`Conversa: ${titulo}`} className="relative flex h-full min-h-0 flex-col">
      <header className={cn('flex items-center gap-1.5 border-b border-borda', compacto ? 'px-1.5 py-1' : 'px-2 py-1.5')}>
        {aoVoltar && (
          <button type="button" onClick={aoVoltar} aria-label="Voltar às conversas" className={botaoIcone}>
            <ArrowLeft aria-hidden className="size-5" />
          </button>
        )}
        <span className="relative shrink-0">
          <AvatarChat tipo={resumo?.tipo ?? 'particular'} nome={titulo} foto={resumo?.foto_caminho} />
          {resumo?.tipo === 'particular' && <BolinhaPresenca usuarioId={resumo.outro_id} />}
        </span>
        <div
          className={cn('min-w-0 flex-1 rounded-dm pl-1', mostraPessoas && 'cursor-pointer hover:bg-superficie-sutil')}
          {...(mostraPessoas
            ? {
                role: 'button',
                tabIndex: 0,
                // SESSAO-68 (portão, acessibilidade): o nome começa pelo que se vê (o título e a linha de baixo)
                'aria-label': `${titulo}${typeof subtitulo === 'string' && subtitulo ? `, ${subtitulo}` : ''}. ${rotuloDados}`,
                onClick: () => setDadosAberto(true),
                onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setDadosAberto(true)
                  }
                },
              }
            : {})}
        >
          <p className="flex items-center gap-1 truncate text-sm font-semibold text-texto">
            <span className="truncate">{titulo}</span>
            {resumo && estaSilenciada(resumo) && <BellOff aria-label="Silenciada" className="size-3.5 shrink-0 text-texto-suave" />}
          </p>
          {subtitulo && (
            <p className={cn('truncate text-xs', digitando ? 'font-medium text-perfeito-texto' : 'text-texto-suave')}>
              {subtitulo}
            </p>
          )}
          {/* SESSAO-67 (auditoria): o leitor de tela ouve só quando começa o "digitando"
              (o "online"/"visto há…" que muda sozinho não é anunciado) */}
          <span className="sr-only" aria-live="polite">
            {digitando || ''}
          </span>
        </div>
        {!soLeitura && podeConfigurarChat && !chamadasLigadas && podeLigarNaConversa(resumo?.tipo) && !perfil?.conta_tablet && (
          <ChamadasDesligadasAdmin compacto={compacto} />
        )}
        {!soLeitura && <BotoesChamada
          compacto={compacto}
          // ↩️ SESSAO-68 (o dono, 02/12): quem começa chamada é a regra do banco
          // (a chave da empresa, a configuração "Chamadas" do grupo, o tablet) —
          // pode_ligar e chamadas vão na conversa; o sinal de permissão os troca ao vivo
          conversa={
            resumo
              ? {
                  conversa_id: conversaId,
                  tipo: resumo.tipo,
                  titulo,
                  foto_caminho: resumo.foto_caminho,
                  pode_ligar: resumo.pode_ligar,
                  chamadas: resumo.chamadas,
                }
              : null
          }
        />}
        {/* SESSAO-67 (auditoria): no celular e no balão a lupa mora no menu (o nome
            da conversa precisa do espaço) */}
        <button
          type="button"
          onClick={() => setBuscando((b) => !b)}
          aria-label="Buscar nesta conversa"
          aria-pressed={buscando}
          className={cn(botaoIcone, compacto || soLeitura ? 'hidden' : 'hidden sm:inline-flex')}
        >
          <Search aria-hidden className="size-5" />
        </button>
        {mostraPessoas && (
          <button
            type="button"
            onClick={() => setDadosAberto(true)}
            aria-label={rotuloDados}
            className={cn(botaoIcone, compacto ? 'hidden' : 'hidden sm:inline-flex')}
          >
            <Users aria-hidden className="size-5" />
          </button>
        )}
        {resumo && (
          <button
            type="button"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              setMenuConversa({ x: r.right - 240, y: r.bottom + 4 })
            }}
            aria-label="Opções da conversa"
            aria-haspopup="menu"
            className={botaoIcone}
          >
            <EllipsisVertical aria-hidden className="size-5" />
          </button>
        )}
      </header>

      {semRede && (
        <p role="status" className="flex items-center gap-2 border-b border-atencao-borda bg-atencao-fundo px-3 py-1.5 text-xs font-medium text-atencao-texto">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          Sem internet — o que você enviar fica marcado para reenviar; as mensagens novas chegam quando a conexão voltar.
        </p>
      )}
      {buscando && (
        <BuscaNaConversa conversaId={conversaId} aoIrPara={(id) => void irPara(id)} aoFechar={() => setBuscando(false)} />
      )}
      <FaixaFixadas fixadas={fixadas} aoIrPara={(id) => void irPara(id)} />

      {/* SESSAO-69: o papel de parede fica no envoltório (não rola junto) */}
      <div className="chat-papel flex min-h-0 flex-1 flex-col">
      <div
        ref={rolagem}
        onScroll={aoRolar}
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-2 py-3 sm:px-3"
        // SESSAO-69: na tela cheia do chat, a última mensagem rola para cima das bolinhas flutuantes
        style={folgaDoChat ? { paddingBottom: folgaDoChat - 16 } : undefined}
        role="log"
        aria-label="Mensagens"
      >
        {mensagens.hasNextPage && (
          <div className="flex justify-center pb-2">
            <Botao variante="fantasma" tamanho="md" carregando={mensagens.isFetchingNextPage} onClick={carregarAnteriores}>
              Ver mensagens anteriores
            </Botao>
          </div>
        )}
        {mensagens.isPending && (
          <p className="my-auto text-center text-sm text-texto-suave">
            {mensagens.fetchStatus === 'paused'
              ? 'Sem internet: as mensagens aparecem quando a conexão voltar.'
              : 'Abrindo a conversa…'}
          </p>
        )}
        {mensagens.isError && (
          <div className="my-auto flex flex-col items-center gap-2 text-center">
            <p className="text-sm text-danificado-texto">{mensagens.error.message}</p>
            <Botao variante="secundaria" onClick={() => void mensagens.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {!mensagens.isPending && ordenadas.length === 0 && !mensagens.isError && (
          <p className="my-auto text-center text-sm text-texto-suave">Nenhuma mensagem ainda. Diga um oi!</p>
        )}
        <ContextoMidia.Provider value={acoesDaMidia}>
        {ordenadas.map((m, indice) => {
          const anterior = ordenadas[indice - 1]
          const novoDia = !anterior || chaveDoDia(anterior.criada_em) !== chaveDoDia(m.criada_em)
          const emSequencia =
            !novoDia &&
            divisoria?.id !== m.id &&
            anterior?.autor_id === m.autor_id &&
            anterior?.tipo !== 'sistema' &&
            m.tipo !== 'sistema'
          return (
            <div key={m.local ? `l${m.cliente_id}` : m.id} className="flex flex-col">
              {novoDia && (
                <p className="my-2 self-center rounded-full bg-superficie-sutil px-3 py-0.5 text-xs text-texto-suave first-letter:uppercase">
                  {rotuloDoDia(m.criada_em)}
                </p>
              )}
              {divisoria?.id === m.id && (
                <p data-divisoria className="my-2 self-stretch rounded bg-info-fundo py-1 text-center text-xs font-semibold text-info-texto">
                  {divisoria.qtd === 1 ? '1 mensagem não lida' : `${divisoria.qtd} mensagens não lidas`}
                </p>
              )}
              <Bolha
                mensagem={m}
                eu={eu}
                minha={m.autor_id === eu}
                mostrarAutor={!emSequencia && resumo?.tipo !== 'particular'}
                mostrarAvatar={!emSequencia}
                souAdmin={veHistorico}
                minLida={minLida}
                podeFixar={podeFixar}
                fixada={idsFixadas.has(m.id)}
                podeResponder={Boolean(resumo?.pode_escrever)}
                destacada={destacada === m.id}
                acoes={acoes}
                somenteLeitura={soLeitura}
              />
            </div>
          )
        })}
        </ContextoMidia.Provider>
      </div>
      </div>

      {/* SESSAO-67 (auditoria): a lista não fala sozinha — só a mensagem nova de outra pessoa */}
      <p ref={regiaoAnuncio} className="sr-only" aria-live="polite" aria-atomic="true" />

      {!noFim && ordenadas.length > 0 && (
        <button
          type="button"
          onClick={descerAoFim}
          aria-label={novasAbaixo > 0 ? `Ir para o fim — ${novasAbaixo} mensagens novas` : 'Ir para o fim da conversa'}
          className="absolute right-3 bottom-20 z-10 inline-flex size-11 items-center justify-center rounded-full border border-borda bg-superficie text-texto shadow-lg"
        >
          <ArrowDown aria-hidden className="size-5" />
          {novasAbaixo > 0 && (
            <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-info-forte px-1 text-xs font-semibold text-white tabular-nums">
              {novasAbaixo > 99 ? '99+' : novasAbaixo}
            </span>
          )}
        </button>
      )}

      {resumo && !resumo.pode_escrever ? (
        <p role="status" className="flex min-h-toque-md items-center justify-center border-t border-borda px-3 py-2 text-center text-sm text-texto-suave">
          {soLeitura
            ? 'Ninguém mais participa deste grupo — você vê só para leitura.'
            : resumo.tipo === 'avisos'
              ? 'Só quem publica pode escrever aqui. Você pode reagir aos avisos.'
              : resumo.tipo === 'particular'
                ? 'Esta pessoa não está mais ativa — a conversa fica só para leitura.'
                : resumo.so_admins_enviam
                  ? 'Só administradores podem enviar mensagens.'
                  : 'Neste grupo você só lê as mensagens.'}
        </p>
      ) : (
        <Compositor
          key={editando ? `e${editando.id}` : `n${conversaId}`}
          conversaId={conversaId}
          eu={eu}
          resposta={resposta}
          aoCancelarResposta={() => setResposta(null)}
          editando={editando}
          aoEditar={async (m, texto) => {
            await editar.mutateAsync({ m, texto })
          }}
          aoCancelarEdicao={() => setEditando(null)}
          aoPedirEdicaoDaUltima={editarUltimaMinha}
          enviarTexto={(texto, dadosTexto) =>
            void enviarAgora({ tipo: 'texto', texto, dados: dadosTexto ?? null }).catch(() => undefined)
          }
          tipoConversa={resumo?.tipo}
          podeMencionarTodos={
            mencionaTodos &&
            (resumo?.tipo === 'avisos'
              ? Boolean(resumo.pode_escrever)
              : resumo?.tipo === 'canal' && (resumo.membros <= 10 || resumo.administra))
          }
          podePedirCiencia={resumo?.tipo === 'avisos' && Boolean(resumo.pode_escrever)}
          enviarDoEncaixe={(envio: EnvioDoEncaixe) =>
            enviarAgora({ tipo: envio.tipo, texto: envio.texto, dados: envio.dados ?? null, preparar: envio.preparar })
          }
          avisar={avisar}
          focoPedido={focoPedido}
        />
      )}

      <ModalEncaminhar eu={eu} mensagem={encaminhar} aoFechar={() => setEncaminhar(null)} aoEncaminhar={() => undefined} />
      <ModalDadosMensagem mensagem={dados} aoFechar={() => setDados(null)} />
      <ModalQuemReagiu mensagem={reacoesDe} aoFechar={() => setReacoesDe(null)} />
      <ModalApagar
        mensagem={apagar}
        carregando={apagarMut.isPending}
        aoConfirmar={() => apagar && apagarMut.mutate(apagar)}
        aoFechar={() => setApagar(null)}
      />
      {resumo && (
        <MenuDeAcoes
          aberto={menuConversa !== null}
          ancora={menuConversa}
          rotulo="Opções da conversa"
          itens={[
            // no celular o botão das pessoas mora aqui (o título precisa do espaço)
            ...(mostraPessoas
              ? [{
                  rotulo: rotuloDados,
                  icone: <Users />,
                  aoEscolher: () => setDadosAberto(true),
                }]
              : []),
            // SESSAO-67 (auditoria): no celular e no balão a busca só existe aqui
            ...(soLeitura ? [] : [{ rotulo: 'Buscar nesta conversa', icone: <Search />, aoEscolher: () => setBuscando(true) }]),
            // SESSAO-61: as fotos, os documentos e os links da conversa
            { rotulo: 'Mídia, links e documentos', icone: <Images />, aoEscolher: () => setMidiaAberta(true) },
            ...acoesConversa.itensDoMenu(resumo),
          ]}
          aoFechar={() => setMenuConversa(null)}
        />
      )}
      {acoesConversa.modais}
      {midiaAberta && (
        <Suspense fallback={null}>
          <ModalMidiaDaConversa
            conversaId={conversaId}
            titulo={titulo}
            aoFechar={() => setMidiaAberta(false)}
            aoIrPara={(id) => void irPara(id)}
          />
        </Suspense>
      )}
      <ModalVotos mensagem={votosDe} aoFechar={() => setVotosDe(null)} />
      <ModalCiencias mensagem={cienciasDe} aoFechar={() => setCienciasDe(null)} />
      {dadosAberto && resumo && mostraPessoas && soLeitura && (
        <DadosGrupoVazio
          conversaId={conversaId}
          aoFechar={() => setDadosAberto(false)}
          aoIrPara={(id) => {
            setDadosAberto(false)
            void irPara(id)
          }}
        />
      )}
      {dadosAberto && resumo && mostraPessoas && !soLeitura && (
        <DadosDaConversa
          conversaId={conversaId}
          eu={eu}
          aoFechar={() => setDadosAberto(false)}
          aoIrPara={(id) => {
            setDadosAberto(false)
            void irPara(id)
          }}
          aoAbrirConversa={aoAbrirConversa}
          aoSilenciar={() => acoesConversa.silenciarConversa(resumo)}
          aoSair={() => {
            setDadosAberto(false)
            aoVoltar?.()
          }}
        />
      )}
    </section>
    </ContextoConversaGrupo.Provider>
  )
}
