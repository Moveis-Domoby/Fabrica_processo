import { useState } from 'react'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, BarChart3, BellRing, Plus, Trash2 } from 'lucide-react'
import { Abas, Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { AvatarChat } from '../componentes/AvatarChat'
import type { EnvioDoEncaixe } from '../compositor/contrato'
import type { MensagemChat } from '../tipos'
import { lembrarQuemFalta, listaDeCiencia, POR_PAGINA_CIENCIA, POR_PAGINA_VOTOS, quemVotou } from './api'
import type { DadosEnquete } from './tipos'
import { textoCarregando } from './carregando'

const MAX_OPCOES = 12

/**
 * Nova enquete (SESSAO-65 · P13): a pergunta (até 300), de 2 a 12 opções (até
 * 100 cada — adicionar, tirar, subir e descer) e "aceitar mais de uma
 * resposta". Envia pela porta única (o encaixe cuida do id do aparelho).
 */
export function ModalNovaEnquete({
  aberto,
  aoFechar,
  enviar,
}: {
  aberto: boolean
  aoFechar: () => void
  enviar: (envio: EnvioDoEncaixe) => Promise<void>
}) {
  const [pergunta, setPergunta] = useState('')
  const [opcoes, setOpcoes] = useState<string[]>(['', ''])
  const [multipla, setMultipla] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  function limpar() {
    setPergunta('')
    setOpcoes(['', ''])
    setMultipla(false)
    setErro('')
  }

  function mover(i: number, passo: -1 | 1) {
    setOpcoes((lista) => {
      const j = i + passo
      if (j < 0 || j >= lista.length) return lista
      const nova = [...lista]
      ;[nova[i], nova[j]] = [nova[j], nova[i]]
      return nova
    })
  }

  async function criar() {
    setErro('')
    const p = pergunta.trim()
    const ops = opcoes.map((o) => o.trim()).filter(Boolean)
    if (!p) return setErro('Escreva a pergunta.')
    if (ops.length < 2) return setErro('Dê pelo menos 2 opções.')
    if (new Set(ops.map((o) => o.toLowerCase())).size !== ops.length) return setErro('Duas opções iguais — troque uma delas.')
    setEnviando(true)
    try {
      const dados: DadosEnquete = { opcoes: ops, multipla }
      // o envio cuida do "não enviada — tocar para reenviar" se a rede cair
      void enviar({ tipo: 'enquete', texto: p, dados: dados as unknown as Record<string, unknown> }).catch(() => undefined)
      limpar()
      aoFechar()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Nova enquete"
      descricao="Todos na conversa votam e veem quem votou em quê. Você pode encerrar quando quiser."
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={<BarChart3 />} carregando={enviando} onClick={() => void criar()}>
            Enviar enquete
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo
          rotulo="Pergunta"
          maxLength={300}
          value={pergunta}
          onChange={(e) => setPergunta(e.target.value)}
          erro={erro || undefined}
          autoFocus
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-texto">Opções</legend>
          {opcoes.map((op, i) => (
            <div key={i} className="flex items-end gap-1">
              <div className="min-w-0 flex-1">
                <Campo
                  rotulo={`Opção ${i + 1}`}
                  rotuloOculto
                  placeholder={`Opção ${i + 1}`}
                  maxLength={100}
                  value={op}
                  onChange={(e) => setOpcoes((l) => l.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
              <Botao
                variante="fantasma"
                tamanho="md"
                aria-label={`Subir a opção ${i + 1}`}
                icone={<ArrowUp />}
                disabled={i === 0}
                className="w-toque-md px-0"
                onClick={() => mover(i, -1)}
              />
              <Botao
                variante="fantasma"
                tamanho="md"
                aria-label={`Descer a opção ${i + 1}`}
                icone={<ArrowDown />}
                disabled={i === opcoes.length - 1}
                className="w-toque-md px-0"
                onClick={() => mover(i, 1)}
              />
              <Botao
                variante="fantasma"
                tamanho="md"
                aria-label={`Tirar a opção ${i + 1}`}
                icone={<Trash2 />}
                disabled={opcoes.length <= 2}
                className="w-toque-md px-0"
                onClick={() => setOpcoes((l) => l.filter((_, j) => j !== i))}
              />
            </div>
          ))}
          {opcoes.length < MAX_OPCOES && (
            <Botao
              variante="secundaria"
              tamanho="md"
              icone={<Plus />}
              className="self-start"
              onClick={() => setOpcoes((l) => [...l, ''])}
            >
              Adicionar opção
            </Botao>
          )}
        </fieldset>
        <label className="flex min-h-toque-md items-center gap-3 text-sm text-texto">
          <input
            type="checkbox"
            checked={multipla}
            onChange={(e) => setMultipla(e.target.checked)}
            className="size-5 accent-[var(--dm-acao)]"
          />
          Aceitar mais de uma resposta
        </label>
      </div>
    </Modal>
  )
}

/** Quem votou em quê (P13: o voto é visível), por opção, 30 por vez. */
export function ModalVotos({ mensagem, aoFechar }: { mensagem: MensagemChat | null; aoFechar: () => void }) {
  const dados = (mensagem?.dados ?? { opcoes: [] }) as unknown as DadosEnquete
  const [opcao, setOpcao] = useState<number | null>(null)
  const votos = useInfiniteQuery({
    queryKey: ['chat-votos', mensagem?.id ?? 0, opcao],
    queryFn: ({ pageParam }) => quemVotou(mensagem!.id, opcao, pageParam),
    initialPageParam: null as { nome: string; id: string } | null,
    getNextPageParam: (ultima) =>
      ultima.length >= POR_PAGINA_VOTOS ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id } : undefined,
    enabled: mensagem !== null,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const lista = votos.data?.pages.flat() ?? []
  return (
    <Modal aberto={mensagem !== null} aoFechar={(v) => !v && aoFechar()} titulo="Votos da enquete" descricao={mensagem?.texto ?? undefined}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por opção">
          {[null, ...dados.opcoes.map((_, i) => i)].map((o) => (
            <button
              key={o ?? 'todas'}
              type="button"
              aria-pressed={opcao === o}
              onClick={() => setOpcao(o)}
              className={cn(
                'inline-flex min-h-toque-md max-w-full items-center rounded-full border px-3 text-sm',
                opcao === o ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-borda-forte text-texto',
              )}
            >
              <span className="truncate">{o === null ? 'Todas' : dados.opcoes[o]}</span>
            </button>
          ))}
        </div>
        <ul className="flex max-h-[min(22rem,50dvh)] flex-col overflow-y-auto rounded-dm border border-borda">
          {votos.isPending && <li className="px-3 py-4 text-sm text-texto-fraco">{textoCarregando(votos)}</li>}
          {votos.isError && <li className="px-3 py-4 text-sm text-danificado-texto">{votos.error.message}</li>}
          {!votos.isPending && !votos.isError && lista.length === 0 && (
            <li className="px-3 py-4 text-sm text-texto-fraco">Ninguém votou nesta opção ainda.</li>
          )}
          {lista.map((v) => (
            <li key={`${v.usuario_id}-${v.opcao}`} className="flex min-h-toque-md items-center gap-3 border-b border-borda px-3 py-2 last:border-b-0">
              <AvatarChat nome={v.nome} foto={v.foto_caminho} tamanho="sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-texto">{v.nome}</span>
              <span className="max-w-[40%] truncate text-xs text-texto-suave">{dados.opcoes[v.opcao]}</span>
            </li>
          ))}
          {votos.hasNextPage && (
            <li className="p-2">
              <Botao variante="fantasma" larguraTotal carregando={votos.isFetchingNextPage} onClick={() => void votos.fetchNextPage()}>
                Ver mais
              </Botao>
            </li>
          )}
        </ul>
      </div>
    </Modal>
  )
}

/**
 * "Confirmaram 12 · Faltam 6" (P11) — para quem publicou ou publica no canal:
 * as duas listas por nome, 30 por vez, e "Lembrar quem falta" (um sinal pelo
 * websocket para cada um; o aviso não se duplica; no máximo a cada 10 min).
 */
export function ModalCiencias({ mensagem, aoFechar }: { mensagem: MensagemChat | null; aoFechar: () => void }) {
  const notificar = useNotificacao()
  const [aba, setAba] = useState<'faltam' | 'confirmaram'>('faltam')
  const lista = useInfiniteQuery({
    queryKey: ['chat-ciencias', mensagem?.id ?? 0, aba],
    queryFn: ({ pageParam }) => listaDeCiencia(mensagem!.id, aba === 'confirmaram', pageParam),
    initialPageParam: null as { nome: string; id: string } | null,
    getNextPageParam: (ultima) =>
      ultima.length >= POR_PAGINA_CIENCIA ? { nome: ultima[ultima.length - 1].nome, id: ultima[ultima.length - 1].usuario_id } : undefined,
    enabled: mensagem !== null,
    gcTime: 0,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })
  const pessoas = lista.data?.pages.flat() ?? []
  const primeira = lista.data?.pages[0]?.[0]
  const lembrar = useMutation({
    mutationFn: () => lembrarQuemFalta(mensagem!.id),
    onSuccess: (n) =>
      notificar({
        titulo: n === 0 ? 'Todo mundo já confirmou' : n === 1 ? 'Lembrete enviado para 1 pessoa' : `Lembrete enviado para ${n} pessoas`,
        tom: 'perfeito',
      }),
    onError: (e: Error) => notificar({ titulo: 'Não deu para lembrar', descricao: e.message, tom: 'atencao' }),
  })
  const confirmaram = primeira?.confirmaram ?? mensagem?.ciencia?.qtd ?? 0
  const faltam = primeira?.faltam
  return (
    <Modal
      aberto={mensagem !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo="Quem confirmou a leitura"
      descricao={
        faltam === undefined ? `Confirmaram ${confirmaram}` : `Confirmaram ${confirmaram} · Faltam ${faltam}`
      }
      rodape={
        <Botao
          icone={<BellRing />}
          carregando={lembrar.isPending}
          disabled={faltam === 0}
          onClick={() => lembrar.mutate()}
        >
          Lembrar quem falta
        </Botao>
      }
    >
      <div className="flex flex-col gap-3">
        <Abas
          rotulo="Lista"
          idBase="chat-ciencia"
          valor={aba}
          aoMudar={setAba}
          abas={[
            { valor: 'faltam', rotulo: faltam === undefined ? 'Faltam' : `Faltam (${faltam})` },
            { valor: 'confirmaram', rotulo: `Confirmaram (${confirmaram})` },
          ]}
        />
        <ul id="chat-ciencia-painel" className="flex max-h-[min(22rem,50dvh)] flex-col overflow-y-auto rounded-dm border border-borda">
          {lista.isPending && <li className="px-3 py-4 text-sm text-texto-fraco">{textoCarregando(lista)}</li>}
          {lista.isError && <li className="px-3 py-4 text-sm text-danificado-texto">{lista.error.message}</li>}
          {!lista.isPending && !lista.isError && pessoas.length === 0 && (
            <li className="px-3 py-4 text-sm text-texto-fraco">
              {aba === 'faltam' ? 'Ninguém falta: todos confirmaram.' : 'Ninguém confirmou ainda.'}
            </li>
          )}
          {pessoas.map((p) => (
            <li key={p.usuario_id} className="flex min-h-toque-md items-center gap-3 border-b border-borda px-3 py-2 last:border-b-0">
              <AvatarChat nome={p.nome} foto={p.foto_caminho} tamanho="sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-texto">{p.nome}</span>
            </li>
          ))}
          {lista.hasNextPage && (
            <li className="p-2">
              <Botao variante="fantasma" larguraTotal carregando={lista.isFetchingNextPage} onClick={() => void lista.fetchNextPage()}>
                Ver mais
              </Botao>
            </li>
          )}
        </ul>
      </div>
    </Modal>
  )
}
