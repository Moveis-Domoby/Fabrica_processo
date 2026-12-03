import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Bell, BellOff, CircleDot, MailOpen, Pin, PinOff, Trash2 } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { buscarConversa, marcarLida, preferir } from '../api'
import type { AcaoConversa, EstadoPreferencias } from '../api'
import { acharConversa, ajustarArquivadas, aplicarLida, aplicarPreferencias, contribuicao, entrarNaLista, estaSilenciada, temNaoLida } from '../cache'
import type { CacheConversas } from '../cache'
import { chaveConversa, chaveConversas, mexerNasListas } from '../consultas'
import type { ConversaResumo } from '../tipos'
import { apagarDaLista } from '../grupos/api'
import { tirarDaLista } from '../grupos/exclusao'
import type { ItemMenu } from './MenuDeAcoes'

/** Por quanto tempo silenciar (benchmark 2.1): 8 horas, 1 semana, sempre. */
const OPCOES_SILENCIO = [
  { rotulo: '8 horas', ms: 8 * 3600_000 },
  { rotulo: '1 semana', ms: 7 * 24 * 3600_000 },
  { rotulo: 'Sempre', ms: null },
] as const

/**
 * Os gestos da pessoa numa conversa (SESSAO-60): fixar (até 5), arquivar,
 * silenciar, marcar como não lida — o POST e o cache no lugar (a lista
 * principal e a "Arquivadas"); as outras abas recebem pelo websocket.
 * Devolve os itens do menu e o modal do "silenciar por quanto tempo".
 */
export function useAcoesDaConversa(
  eu: string,
  /** SESSAO-71 (revisão r1): apagou da lista — quem tem a conversa aberta fecha o painel */
  aoApagado?: (conversaId: number) => void,
) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [silenciar, setSilenciar] = useState<ConversaResumo | null>(null)
  // SESSAO-71: "Apagar da minha lista" (o grupo excluído) — confirma antes, sem volta
  const [apagar, setApagar] = useState<ConversaResumo | null>(null)
  const [apagando, setApagando] = useState(false)

  async function confirmarApagar() {
    const c = apagar
    if (!c) return
    setApagando(true)
    try {
      await apagarDaLista(c.conversa_id)
      setApagar(null)
      aoApagado?.(c.conversa_id)
      tirarDaLista(clienteQuery, eu, c.conversa_id)
      notificar({ titulo: 'Grupo apagado da sua lista', tom: 'perfeito' })
    } catch (e) {
      notificar({ titulo: 'Não deu para apagar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })
    } finally {
      setApagando(false)
    }
  }

  function aplicar(estado: EstadoPreferencias) {
    const principal = chaveConversas(eu)
    const atual = clienteQuery.getQueryData<CacheConversas>(principal)
    if (atual) {
      const { cache, achada } = aplicarPreferencias(atual, estado)
      if (achada) clienteQuery.setQueryData(principal, cache)
      else if (!estado.arquivada) {
        // SESSAO-67 (auditoria): desarquivou — a conversa já está na lista
        // "Arquivadas" (cache): entra na principal no lugar, sem reler a lista
        // inteira (o eco do websocket a acha e não relê de novo)
        const daArquivada = acharConversa(
          clienteQuery.getQueryData<CacheConversas>([...principal, 'arquivadas']),
          estado.conversa_id,
        )
        const entrar = (c: ConversaResumo) => {
          const agora = clienteQuery.getQueryData<CacheConversas>(principal)
          if (!agora || acharConversa(agora, c.conversa_id)) return
          clienteQuery.setQueryData(principal, entrarNaLista(agora, c, contribuicao(c)))
        }
        if (daArquivada) {
          // SESSAO-68: saiu da pasta — a contagem dela (e das não lidas) acompanha
          clienteQuery.setQueryData<CacheConversas>(principal, (c) =>
            c ? ajustarArquivadas(c, -1, temNaoLida(daArquivada) ? -1 : 0) : c,
          )
          entrar({ ...daArquivada, ...estado, arquivada: false })
        }
        else
          void buscarConversa(estado.conversa_id)
            .then((r) => r && entrar(r))
            .catch(() => clienteQuery.resetQueries({ queryKey: principal, exact: true }))
      }
    }
    clienteQuery.setQueriesData<CacheConversas>({ queryKey: [...principal, 'arquivadas'] }, (c) =>
      c ? aplicarPreferencias(c, estado, 'arquivadas').cache : c,
    )
    clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, estado.conversa_id), (r) =>
      r ? { ...r, ...estado } : r,
    )
  }

  async function executar(conversa: ConversaResumo, acao: AcaoConversa, ate: string | null = null, aviso?: string) {
    try {
      aplicar(await preferir(conversa.conversa_id, acao, ate))
      if (aviso) notificar({ titulo: aviso, tom: 'perfeito' })
    } catch (e) {
      notificar({
        titulo: 'Não deu para mudar a conversa',
        descricao: e instanceof Error ? e.message : undefined,
        tom: 'danificado',
      })
    }
  }

  /** Marcar como lida pela lista: o ponteiro vai até a última (e a bolinha cai). */
  async function lerTudo(c: ConversaResumo) {
    try {
      const ate = await marcarLida(c.conversa_id, c.ultima_id ?? 0)
      mexerNasListas(clienteQuery, eu, (cache) => aplicarLida(cache, c.conversa_id, ate))
    } catch (e) {
      notificar({ titulo: 'Não deu para marcar como lida', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })
    }
  }

  function itensDoMenu(c: ConversaResumo): ItemMenu[] {
    // SESSAO-71: o grupo vazio do super admin é só leitura (nada para mudar)
    if (c.so_leitura) return []
    // SESSAO-71: o grupo excluído só se apaga da lista (nada mais funciona nele)
    if (c.excluida_em) {
      return [{ rotulo: 'Apagar da minha lista', icone: <Trash2 />, perigo: true, aoEscolher: () => setApagar(c) }]
    }
    const itens: ItemMenu[] = []
    const silenciada = estaSilenciada(c)
    if (!c.arquivada) {
      itens.push(
        c.fixada_em
          ? { rotulo: 'Desafixar', icone: <PinOff />, aoEscolher: () => void executar(c, 'desafixar') }
          : { rotulo: 'Fixar no topo', icone: <Pin />, aoEscolher: () => void executar(c, 'fixar') },
      )
    }
    itens.push(
      c.nao_lidas > 0 || c.marcada_nao_lida
        ? { rotulo: 'Marcar como lida', icone: <MailOpen />, aoEscolher: () => void lerTudo(c) }
        : { rotulo: 'Marcar como não lida', icone: <CircleDot />, aoEscolher: () => void executar(c, 'nao_lida') },
    )
    itens.push(
      silenciada
        ? { rotulo: 'Reativar os avisos', icone: <Bell />, aoEscolher: () => void executar(c, 'dessilenciar') }
        : { rotulo: 'Silenciar', icone: <BellOff />, aoEscolher: () => setSilenciar(c) },
    )
    if (c.tipo !== 'avisos') {
      itens.push(
        c.arquivada
          ? {
              rotulo: 'Desarquivar',
              icone: <ArchiveRestore />,
              aoEscolher: () => void executar(c, 'desarquivar', null, 'Conversa de volta à lista'),
            }
          : {
              rotulo: 'Arquivar',
              icone: <Archive />,
              aoEscolher: () => void executar(c, 'arquivar', null, 'Conversa arquivada — ela fica na pasta Arquivadas, sem avisos'),
            },
      )
    }
    return itens
  }

  const modalSilenciar = (
    <Modal
      aberto={silenciar !== null}
      aoFechar={(v) => !v && setSilenciar(null)}
      titulo="Silenciar a conversa"
      descricao={
        silenciar?.obrigatorio
          ? 'Este canal é obrigatório: dá para silenciar por até 8 horas. Menção a você ainda avisa.'
          : 'As mensagens continuam chegando, mas não somam no contador. Menção a você ainda avisa.'
      }
    >
      <div className="flex flex-col gap-2">
        {/* SESSAO-65 (P11): no canal obrigatório, só as 8 horas */}
        {OPCOES_SILENCIO.filter((o) => !silenciar?.obrigatorio || o.ms === 8 * 3600_000).map((o) => (
          <Botao
            key={o.rotulo}
            variante="secundaria"
            larguraTotal
            onClick={() => {
              const c = silenciar
              setSilenciar(null)
              if (!c) return
              const ate = o.ms === null ? 'infinity' : new Date(Date.now() + o.ms).toISOString()
              void executar(c, 'silenciar', ate)
            }}
          >
            {o.rotulo}
          </Botao>
        ))}
      </div>
    </Modal>
  )

  const modalApagar = (
    <Modal
      aberto={apagar !== null}
      aoFechar={(v) => !v && setApagar(null)}
      titulo="Apagar da sua lista?"
      rodape={
        <>
          <Botao variante="secundaria" onClick={() => setApagar(null)}>
            Cancelar
          </Botao>
          <Botao variante="perigo" icone={<Trash2 />} carregando={apagando} onClick={() => void confirmarApagar()}>
            Apagar da minha lista
          </Botao>
        </>
      }
    >
      {/* revisão r1: o texto vai no corpo (sem a faixa vazia entre o título e os botões) */}
      <p className="text-sm text-texto">O grupo “{apagar?.titulo ?? ''}” some da sua lista. Não dá para trazer de volta.</p>
    </Modal>
  )

  return {
    itensDoMenu,
    // SESSAO-71: os dois modais da conversa (silenciar e apagar da lista)
    modais: (
      <>
        {modalSilenciar}
        {modalApagar}
      </>
    ),
    executar,
    silenciarConversa: setSilenciar,
    apagarDaLista: setApagar,
  }
}
