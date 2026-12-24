import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { urlDaFoto } from '@/perfil/api'
import { useSessao } from '@/autenticacao/sessao-contexto'
import {
  acharConversa,
  ajustarArquivadas,
  contribuicao,
  entrarNaLista,
  estaSilenciada,
  aplicarLida,
  aplicarMensagemNova,
  aplicarPreferencias,
  aplicarUltimaMudou,
  atualizarConversa,
  removerConversa,
  temNaoLida,
  totalNaoLidas,
} from './cache'
import type { CacheConversas } from './cache'
import { buscarConversa } from './api'
import { trocarMensagem } from './cacheMensagens'
import type { CacheMensagens } from './cacheMensagens'
import { ouvirCanal, topicoDaPessoa } from './canais'
import {
  chaveConversa,
  chaveConversas,
  chaveFavoritas,
  chaveMensagens,
  mexerNasListas,
  useConversas,
} from './consultas'
import { ContextoChat, ponteChat } from './contexto'
import { aplicarExclusao } from './grupos/exclusao'
import type { EstadoChat } from './contexto'
import { usePresenca } from './presenca'
import { miniLigado, useMiniAtivo } from './midia/miniAtivo'
import { comoAvisar, mostrarAvisoNavegador, tituloComContador, tocarSom } from './notificacoes/avisosNoApp'

// SESSAO-61: o mini reprodutor de áudio só baixa depois que algum áudio tocou
const MiniReprodutor = lazy(() => import('./midia/MiniReprodutor'))
import type { ConversaResumo, PreviaDados, SinalMensagem } from './tipos'
import { pode } from '@/permissoes/motor'

/**
 * O chat de quem está logado (SESSAO-26 → Chat 2.0): UM canal de websocket
 * por pessoa — o dos sinais — mais a 1ª página da lista (é ela que acende o
 * badge; ela já vem na abertura do app). Nada de polling: o banco empurra, e
 * o sinal atualiza a lista e o badge no cache. Reconectou depois de cair
 * (pode ter perdido sinal) → relê só a 1ª página. Liga também a presença
 * ("online agora"), só com a aba à vista. Fica fora do /tablet.
 */
export function ProvedorChat({ eu, children }: { eu: string; children: ReactNode }) {
  const { perfil } = useSessao()
  const administraGrupos = pode(perfil, 'chat.grupos.administrar')
  const clienteQuery = useQueryClient()
  const visivel = useRef<number | null>(null)
  const navegar = useNavigate()
  const navegarRef = useRef(navegar)
  useEffect(() => {
    navegarRef.current = navegar
  }, [navegar])
  // Assina primeiro, lê depois: nenhuma mensagem escapa entre os dois.
  const [pronto, setPronto] = useState(false)

  const { data: lista } = useConversas(eu, pronto)
  // SESSAO-75: dentro de um teste do modo espião, ninguém vê a pessoa online
  usePresenca(eu, perfil?.conta_tablet !== true && !perfil?.espiao)

  useEffect(() => {
    const chaveLista = chaveConversas(eu)
    let caiu = false
    const desistir = setTimeout(() => setPronto(true), 4000)
    const relerLista = () => void clienteQuery.resetQueries({ queryKey: chaveLista, exact: true })
    const mexerNaLista = (mudar: (cache: CacheConversas) => CacheConversas) =>
      mexerNasListas(clienteQuery, eu, mudar)
    // SESSAO-67 (auditoria): UMA conversa lida por id entra na lista no lugar
    // (`conta` = o quanto o badge muda; null = conversa nova, soma o que ela tem).
    // Se a leitura falhar, aí sim relê a 1ª página (o caminho antigo).
    const trazerConversa = (conversaId: number, conta: number | null) => {
      if (!Number.isFinite(conversaId) || conversaId <= 0) return relerLista()
      buscarConversa(conversaId)
        .then((r) => {
          if (!r) return
          const atual = clienteQuery.getQueryData<CacheConversas>(chaveLista)
          if (!atual || acharConversa(atual, conversaId)) return
          clienteQuery.setQueryData(chaveLista, entrarNaLista(atual, r, conta ?? contribuicao(r)))
        })
        .catch(() => relerLista())
    }

    // SESSAO-68 (o dono, 02/12): arquivar é pessoal e FICA — a pasta
    // "Arquivadas" da lista principal diz quantas têm mensagem não lida.
    // A arquivada que já se sabe com não lida (sem reler a cada mensagem):
    const arqComNaoLida = new Set<number>()
    const arquivadaNoCache = (conversaId: number): ConversaResumo | undefined => {
      for (const [, c] of clienteQuery.getQueriesData<CacheConversas>({ queryKey: [...chaveLista, 'arquivadas'] })) {
        const achada = acharConversa(c, conversaId)
        if (achada) return achada
      }
      return undefined
    }
    const pastaGanhouNaoLida = (conversaId: number) => {
      if (arqComNaoLida.has(conversaId)) return
      arqComNaoLida.add(conversaId)
      mexerNaPrincipal((c) => ajustarArquivadas(c, 0, 1))
    }
    const mexerNaPrincipal = (mudar: (cache: CacheConversas) => CacheConversas) =>
      clienteQuery.setQueryData<CacheConversas>(chaveLista, (c) => (c ? mudar(c) : c))
    // uma mensagem chegou numa conversa ARQUIVADA: fica na pasta, quieta
    const chegouNaArquivada = (conversaId: number, sinal: SinalMensagem, aVista: boolean) => {
      if (sinal.autor_id === eu || aVista) return
      const naPasta = arquivadaNoCache(conversaId)
      if (naPasta) {
        if (!temNaoLida(naPasta)) pastaGanhouNaoLida(conversaId)
        else arqComNaoLida.add(conversaId)
        return
      }
      if (arqComNaoLida.has(conversaId)) return
      // fora das páginas carregadas: lê SÓ ela, uma vez (depois o conjunto lembra)
      arqComNaoLida.add(conversaId)
      buscarConversa(conversaId)
        .then((r) => {
          if (r?.arquivada && r.nao_lidas <= 1 && !r.marcada_nao_lida) mexerNaPrincipal((c) => ajustarArquivadas(c, 0, 1))
        })
        .catch(() => arqComNaoLida.delete(conversaId))
    }

    const parar = ouvirCanal(
      topicoDaPessoa(eu),
      (evento, dados) => {
        const conversaId = Number(dados.conversa_id)
        if (evento === 'mensagem') {
          const atual = clienteQuery.getQueryData<CacheConversas>(chaveLista)
          if (!atual) return
          const sinal: SinalMensagem = {
            ...(dados as unknown as SinalMensagem),
            conversa_id: conversaId,
            mensagem_id: Number(dados.mensagem_id),
          }
          const aVista = visivel.current === conversaId && document.visibilityState === 'visible'
          // SESSAO-66 (P18): som e aviso do navegador — só para sinal NOVO
          // (a reprise depois de reconectar não toca de novo)
          const conversa = acharConversa(atual, conversaId)
          // SESSAO-68: arquivada = não toca, não avisa, não soma (fica na pasta)
          const arquivada = sinal.arquivada === true || conversa?.arquivada === true
          if (arquivada) {
            chegouNaArquivada(conversaId, sinal, aVista)
          } else if (!conversa || conversa.ultima_id === null || sinal.mensagem_id > conversa.ultima_id) {
            const decisao = comoAvisar({
              sinal,
              eu,
              conversaAberta: visivel.current === conversaId,
              abaVisivel: document.visibilityState === 'visible',
              // SESSAO-67 (auditoria): fora das páginas carregadas, vale o carimbo do banco
              silenciada: conversa ? estaSilenciada(conversa) : sinal.silenciada === true,
            })
            if (decisao.som) tocarSom()
            if (decisao.navegador) {
              // SESSAO-90: o texto do aviso (a prévia pelo tipo) é pedaço próprio — só com aviso de fato
              void import('./notificacoes/avisoDaMensagem').then(({ avisoDaMensagem }) =>
                mostrarAvisoNavegador(avisoDaMensagem(sinal, urlDaFoto), (url) => navegarRef.current(url)),
              )
            }
          }
          const { cache, achada } = aplicarMensagemNova(atual, sinal, { eu, visivel: aVista })
          if (achada) clienteQuery.setQueryData(chaveLista, cache)
          else if (!arquivada) {
            // SESSAO-67 (auditoria): conversa fora das páginas carregadas: lê
            // SÓ ela e põe no topo — nada de reler a lista inteira a cada
            // mensagem. ↩️ SESSAO-68: a arquivada não volta (fica na pasta).
            const conta =
              sinal.autor_id !== eu && !aVista && (sinal.silenciada !== true || sinal.menciona === true) ? 1 : 0
            trazerConversa(conversaId, conta)
          }
          // as listas filtradas (pílulas) seguem a principal onde a conversa já está
          clienteQuery.setQueriesData<CacheConversas>(
            { queryKey: chaveLista, exact: false, predicate: (q) => q.queryKey.length > 3 },
            (c) => (c ? aplicarMensagemNova(c, sinal, { eu, visivel: aVista }).cache : c),
          )
        } else if (evento === 'mensagem_mudou') {
          mexerNaLista((c) =>
            aplicarUltimaMudou(c, conversaId, {
              mensagem_id: Number(dados.mensagem_id),
              apagada: dados.apagada === true,
              previa: (dados.previa as string | null) ?? null,
              previa_dados: (dados.previa_dados as PreviaDados | null) ?? null,
            }),
          )
        } else if (evento === 'lida') {
          // SESSAO-68: a arquivada lida sai da conta da pasta
          const naPasta = arquivadaNoCache(conversaId)
          const antes = naPasta ? temNaoLida(naPasta) : arqComNaoLida.has(conversaId)
          mexerNaLista((c) => aplicarLida(c, conversaId, Number(dados.ultima_lida_id)))
          const depois = arquivadaNoCache(conversaId)
          if (antes && (depois ? !temNaoLida(depois) : true)) {
            arqComNaoLida.delete(conversaId)
            mexerNaPrincipal((c) => ajustarArquivadas(c, 0, -1))
          }
        } else if (evento === 'conversa_alterada' && typeof dados.excluida_em === 'string') {
          // SESSAO-71 (o dono, 03/12): quem criou EXCLUIU o grupo — a linha fica
          // apagada ("Grupo excluído"), a conversa aberta troca na hora
          aplicarExclusao(clienteQuery, eu, conversaId, dados.excluida_em, (dados.excluida_por_nome as string | null) ?? null)
        } else if (evento === 'conversa_alterada') {
          const estado = {
            conversa_id: conversaId,
            fixada_em: (dados.fixada_em as string | null) ?? null,
            arquivada: dados.arquivada === true,
            silenciada_ate: (dados.silenciada_ate as string | null) ?? null,
            marcada_nao_lida: dados.marcada_nao_lida === true,
          }
          const atual = clienteQuery.getQueryData<CacheConversas>(chaveLista)
          if (atual) {
            const naPasta = arquivadaNoCache(conversaId)
            const { cache, achada } = aplicarPreferencias(atual, estado)
            if (achada) {
              clienteQuery.setQueryData(chaveLista, cache)
              if (estado.arquivada && cache !== atual) {
                const c = acharConversa(atual, conversaId)
                if (c && temNaoLida(c)) arqComNaoLida.add(conversaId)
              }
            } else if (!estado.arquivada && (naPasta || arqComNaoLida.has(conversaId))) {
              // desarquivada (aqui ou noutra aba): sai da pasta e volta à lista — só ela
              const tinha = naPasta ? temNaoLida(naPasta) : true
              arqComNaoLida.delete(conversaId)
              mexerNaPrincipal((c) => ajustarArquivadas(c, -1, tinha ? -1 : 0))
              trazerConversa(conversaId, null)
            } else if (!estado.arquivada) trazerConversa(conversaId, null)
          }
          // a lista "Arquivadas" (se aberta) também acompanha
          clienteQuery.setQueriesData<CacheConversas>(
            { queryKey: [...chaveLista, 'arquivadas'] },
            (c) => (c ? aplicarPreferencias(c, estado, 'arquivadas').cache : c),
          )
        } else if (evento === 'favorita') {
          // a estrela na conversa aberta (outra aba) e a tela das favoritas
          clienteQuery.setQueryData<CacheMensagens>(chaveMensagens(eu, conversaId), (c) =>
            trocarMensagem(c, { id: Number(dados.mensagem_id), favorita: dados.favorita === true }),
          )
          void clienteQuery.invalidateQueries({ queryKey: chaveFavoritas(eu), refetchType: 'none' })
        } else if (evento === 'entrou') {
          // SESSAO-67 (auditoria): entrou num grupo/canal — lê só aquela conversa
          trazerConversa(conversaId, null)
        } else if (evento === 'saiu') {
          mexerNaLista((c) => removerConversa(c, conversaId))
          clienteQuery.removeQueries({ queryKey: chaveConversa(eu, conversaId) })
        } else if (evento === 'renomeada') {
          const nome = String(dados.nome ?? '')
          // SESSAO-65: o sinal leva também a foto nova do grupo
          const mudanca: Partial<ConversaResumo> =
            'foto_caminho' in dados
              ? { titulo: nome, foto_caminho: (dados.foto_caminho as string | null) ?? null }
              : { titulo: nome }
          mexerNaLista((c) => atualizarConversa(c, conversaId, mudanca))
          clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) =>
            r ? { ...r, ...mudanca } : r,
          )
        } else if (evento === 'permissao') {
          // admin escreve sempre nos avisos — o "pode escrever" do sinal só vale para os demais
          const mudanca: Partial<ConversaResumo> = {}
          if (!administraGrupos) mudanca.pode_escrever = dados.pode_escrever === true
          // SESSAO-65: virou (ou deixou de ser) administrador do grupo
          if (typeof dados.administra === 'boolean') mudanca.administra = dados.administra
          // SESSAO-68: pode (ou não) começar chamada — a regra mora no banco
          if (typeof dados.pode_ligar === 'boolean') mudanca.pode_ligar = dados.pode_ligar
          mexerNaLista((c) => atualizarConversa(c, conversaId, mudanca))
          clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) =>
            r ? { ...r, ...mudanca } : r,
          )
        } else if (evento === 'ciencia_lembrete') {
          // SESSAO-65: quem publicou pede a confirmação de um aviso — a conversa
          // acende como "não lida" (o aviso não se duplica); a bolha mostra
          // "Confirme que leu este aviso"
          mexerNaLista((c) => atualizarConversa(c, conversaId, { marcada_nao_lida: true }))
        }
        // 'reacao' (a minha mensagem ganhou reação) é da frente de notificações.
      },
      (status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(desistir)
          setPronto(true)
          if (caiu) {
            caiu = false
            relerLista()
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          caiu = true
        }
      },
    )
    return () => {
      clearTimeout(desistir)
      parar()
    }
  }, [eu, administraGrupos, clienteQuery])

  // Saiu da conta: o cache do chat vai embora junto (nada fica para a próxima).
  useEffect(
    () => () => {
      clienteQuery.removeQueries({ queryKey: ['chat', eu] })
      // SESSAO-67 (auditoria): o áudio que tocava não continua depois de sair da conta
      // SESSAO-90: o reprodutor só existe se algum áudio tocou nesta aba (aí o pedaço já está baixado)
      if (miniLigado()) void import('./midia/reprodutor').then((m) => m.fechar())
    },
    [eu, clienteQuery],
  )

  const definirConversaVisivel = useCallback((conversaId: number | null) => {
    visivel.current = conversaId
  }, [])

  const valor = useMemo<EstadoChat>(
    () => ({ pronto, totalNaoLidas: totalNaoLidas(lista), definirConversaVisivel }),
    [pronto, lista, definirConversaVisivel],
  )
  // SESSAO-72: o chat dentro da chamada usa o mesmo estado
  useEffect(() => ponteChat.definir(valor), [valor])

  // SESSAO-66 (P18): "(3) Sistema Domoby" — o contador no título da aba
  const total = totalNaoLidas(lista)
  useEffect(() => {
    document.title = tituloComContador(document.title, total)
  }, [total])
  useEffect(() => () => void (document.title = tituloComContador(document.title, 0)), [])

  const miniAtivo = useMiniAtivo()
  return (
    <ContextoChat.Provider value={valor}>
      {children}
      {miniAtivo && (
        <Suspense fallback={null}>
          <MiniReprodutor />
        </Suspense>
      )}
    </ContextoChat.Provider>
  )
}
