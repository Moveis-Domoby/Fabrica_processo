import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { CircleCheck, Pencil, Reply, SendHorizontal, X } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { aparelhoDeToque } from '../aparelho'
import { useMencoes } from '../grupos/Mencoes'
import { previaDadosDe, previaDoTipo } from '../mensagem/previa'
import type { MensagemChat, TipoConversa } from '../tipos'
import type { EnvioDoEncaixe, PropsEncaixe } from './contrato'
import { EncaixeAnexo } from './EncaixeAnexo'
import { AUDIO_LIGADO, EncaixeAudio } from './EncaixeAudio'
import { EncaixeEmoji } from './EncaixeEmoji'
import { guardarRascunho, lerRascunho } from './rascunho'

/**
 * O compositor da conversa (SESSAO-60): o texto que cresce até 128 px, os
 * encaixes das frentes (emoji, anexo, áudio — vazios até elas ligarem), a
 * citação que está sendo respondida e a edição da minha mensagem.
 *
 * Teclado (como no WhatsApp Web e no Slack): Enter envia, Shift+Enter quebra
 * a linha (no aparelho de toque o Enter quebra a linha — SESSAO-67), ↑ com o campo vazio edita a minha última mensagem, Esc cancela a
 * resposta ou a edição. O rascunho fica guardado no aparelho, por conversa.
 */
export function Compositor({
  conversaId,
  eu,
  resposta,
  aoCancelarResposta,
  editando,
  aoEditar,
  aoCancelarEdicao,
  aoPedirEdicaoDaUltima,
  enviarTexto,
  enviarDoEncaixe,
  avisar,
  focoPedido,
  tipoConversa = 'particular',
  podeMencionarTodos = false,
  podePedirCiencia = false,
}: {
  conversaId: number
  eu: string
  resposta: MensagemChat | null
  aoCancelarResposta: () => void
  editando: MensagemChat | null
  aoEditar: (mensagem: MensagemChat, texto: string) => Promise<void>
  aoCancelarEdicao: () => void
  /** ↑ com o campo vazio: devolve se havia uma mensagem minha para editar. */
  aoPedirEdicaoDaUltima: () => boolean
  /** SESSAO-65: + os dados do texto (menções, @todos, pedir ciência). */
  enviarTexto: (texto: string, dados?: Record<string, unknown> | null) => void
  enviarDoEncaixe: (envio: EnvioDoEncaixe) => Promise<void>
  avisar: (evento: 'digitando' | 'gravando_audio' | 'parou') => void
  /** Muda quando a tela pede o foco (escolheu responder, editar…). */
  focoPedido: number
  /** SESSAO-65: grupo e canal de avisos têm "@" (menções) e enquete. */
  tipoConversa?: TipoConversa
  podeMencionarTodos?: boolean
  /** SESSAO-65: canal de avisos, para quem publica: "Pedir ciência". */
  podePedirCiencia?: boolean
}) {
  // editando: o texto da mensagem; senão, o rascunho guardado (a tela remonta o
  // compositor ao entrar e sair da edição — o rascunho já está no aparelho)
  const [texto, setTexto] = useState(() => (editando ? (editando.texto ?? '') : lerRascunho(eu, conversaId)))
  const [salvando, setSalvando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const [pedirCiencia, setPedirCiencia] = useState(false)
  const [toque] = useState(aparelhoDeToque)
  const emGrupo = tipoConversa !== 'particular'
  const mencoes = useMencoes({
    conversaId,
    eu,
    ligado: emGrupo && !editando,
    podeTodos: podeMencionarTodos,
    texto,
    setTexto: (t) => {
      setTexto(t)
      guardarRascunho(eu, conversaId, t)
    },
    campo,
  })

  // SESSAO-68 (portão, teclado de ponta a ponta): no computador, abrir a conversa
  // já põe o cursor no campo (antes eram ~90 Tabs passando pela lista e pelas
  // mensagens). No toque, não (o teclado do celular cobriria a conversa).
  useEffect(() => {
    if (toque) return
    campo.current?.focus({ preventScroll: true })
  }, [toque])

  // a tela pediu o foco (responder, editar): o cursor vai para o fim
  useEffect(() => {
    if (focoPedido === 0) return
    const c = campo.current
    if (!c) return
    c.focus()
    c.setSelectionRange(c.value.length, c.value.length)
  }, [focoPedido])

  // o campo acompanha a altura do texto (até 128 px)
  useEffect(() => {
    const c = campo.current
    if (!c) return
    c.style.height = 'auto'
    c.style.height = `${Math.min(c.scrollHeight, 128)}px`
  }, [texto])

  async function enviar(evento?: FormEvent) {
    evento?.preventDefault()
    const conteudo = texto.trim()
    if (!conteudo) return
    if (editando) {
      if (conteudo === (editando.texto ?? '').trim()) {
        aoCancelarEdicao()
        return
      }
      setSalvando(true)
      try {
        await aoEditar(editando, conteudo)
      } finally {
        setSalvando(false)
      }
      return
    }
    const dados = {
      ...(mencoes.dadosDoEnvio(conteudo) ?? {}),
      ...(pedirCiencia && podePedirCiencia ? { pedir_ciencia: true } : {}),
    }
    enviarTexto(conteudo, Object.keys(dados).length > 0 ? dados : null)
    mencoes.limpar()
    setPedirCiencia(false)
    avisar('parou')
    setTexto('')
    guardarRascunho(eu, conversaId, '')
  }

  function aoTeclar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.nativeEvent.isComposing) return
    if (mencoes.aoTeclar(evento)) {
      evento.preventDefault()
      return
    }
    // SESSAO-67 (auditoria): no aparelho de toque o Enter quebra a linha (como no
    // WhatsApp do celular) e o envio é pelo botão; no computador, Enter envia.
    if (evento.key === 'Enter' && !evento.shiftKey && !toque) {
      evento.preventDefault()
      void enviar()
    } else if (evento.key === 'Escape' && (editando || resposta)) {
      evento.preventDefault()
      if (editando) aoCancelarEdicao()
      else aoCancelarResposta()
    } else if (evento.key === 'ArrowUp' && texto === '' && !editando) {
      if (aoPedirEdicaoDaUltima()) evento.preventDefault()
    }
  }

  function inserirTexto(pedaco: string) {
    const c = campo.current
    const ini = c?.selectionStart ?? texto.length
    const fim = c?.selectionEnd ?? texto.length
    const novo = texto.slice(0, ini) + pedaco + texto.slice(fim)
    setTexto(novo.slice(0, 2000))
    if (!editando) guardarRascunho(eu, conversaId, novo.slice(0, 2000))
    requestAnimationFrame(() => {
      c?.focus()
      c?.setSelectionRange(ini + pedaco.length, ini + pedaco.length)
    })
  }

  // SESSAO-62: o emoji e o atalho  trocam o texto e põem o cursor no lugar
  function trocarTexto(novo: string, cursor: number, focar: boolean) {
    const c = campo.current
    const limpo = novo.slice(0, 2000)
    setTexto(limpo)
    if (!editando) guardarRascunho(eu, conversaId, limpo)
    requestAnimationFrame(() => {
      if (!c) return
      if (focar) c.focus()
      const p = Math.min(cursor, limpo.length)
      c.setSelectionRange(p, p)
    })
  }

  const propsEncaixe: PropsEncaixe = {
    conversaId,
    desabilitado: Boolean(editando),
    textoVazio: texto.trim() === '',
    inserirTexto,
    campo,
    texto,
    trocarTexto,
    enviar: enviarDoEncaixe,
    avisar: (e) => avisar(e),
  }
  const mostrarAudio = AUDIO_LIGADO && !editando && texto.trim() === ''

  return (
    <div className="relative border-t border-borda">
      {mencoes.lista}
      {podePedirCiencia && !editando && (
        <div className="flex items-center gap-2 border-b border-borda px-3 py-1">
          <button
            type="button"
            aria-pressed={pedirCiencia}
            onClick={() => setPedirCiencia((v) => !v)}
            className={cn(
              'inline-flex min-h-toque-md items-center gap-1.5 rounded-full border px-3 text-xs font-semibold',
              pedirCiencia ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-borda-forte text-texto-suave',
            )}
          >
            <CircleCheck aria-hidden className="size-4" />
            Pedir ciência
          </button>
          <span className="text-xs text-texto-suave">
            {pedirCiencia ? 'Cada pessoa vai tocar em “Li e estou ciente”.' : 'Para regras e avisos importantes.'}
          </span>
        </div>
      )}
      {(resposta || editando) && (
        <div className="flex items-start gap-2 border-b border-borda bg-superficie-sutil px-3 py-1.5">
          {editando ? (
            <Pencil aria-hidden className="mt-0.5 size-4 shrink-0 text-texto-suave" />
          ) : (
            <Reply aria-hidden className="mt-0.5 size-4 shrink-0 text-texto-suave" />
          )}
          <div className="min-w-0 flex-1 border-l-4 border-acao-ativa pl-2">
            <p className="text-xs font-semibold text-texto">
              {editando ? 'Editando a mensagem' : `Respondendo a ${resposta?.autor_id === eu ? 'você' : resposta?.autor_nome}`}
            </p>
            <p className="truncate text-xs text-texto-suave">
              {editando
                ? toque
                  ? 'Toque no botão para salvar'
                  : 'Enter salva · Esc cancela'
                : previaDoTipo({
                    tipo: resposta?.tipo,
                    texto: resposta?.texto ?? null,
                    previaDados: resposta ? previaDadosDe(resposta) : null,
                    apagada: Boolean(resposta?.apagada_em),
                  })}
            </p>
          </div>
          <button
            type="button"
            onClick={editando ? aoCancelarEdicao : aoCancelarResposta}
            aria-label={editando ? 'Cancelar a edição' : 'Cancelar a resposta'}
            className="toque-seguro inline-flex size-8 shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
      <form onSubmit={enviar} className="relative flex items-end gap-1.5 p-2">
        <EncaixeEmoji {...propsEncaixe} />
        {/* SESSAO-66: a enquete (grupos e canais) é um item do clipe */}
        <EncaixeAnexo {...propsEncaixe} comEnquete={emGrupo && !editando} eu={eu} />
        <label htmlFor={`chat-texto-${conversaId}`} className="sr-only">
          {editando ? 'Editar a mensagem' : 'Mensagem'}
        </label>
        <textarea
          id={`chat-texto-${conversaId}`}
          ref={campo}
          rows={1}
          maxLength={2000}
          value={texto}
          placeholder={editando ? 'Edite a mensagem' : 'Escreva uma mensagem'}
          onChange={(e) => {
            setTexto(e.target.value)
            mencoes.aoMudar(e.target.value, e.target.selectionStart ?? e.target.value.length)
            if (!editando) {
              guardarRascunho(eu, conversaId, e.target.value)
              avisar(e.target.value.trim() ? 'digitando' : 'parou')
            }
          }}
          onKeyDown={aoTeclar}
          enterKeyHint={toque ? 'enter' : 'send'}
          className="min-h-toque-md min-w-0 flex-1 resize-none rounded-dm border border-borda-forte bg-superficie px-3 py-2.5 text-base text-texto placeholder:text-texto-suave"
        />
        {mostrarAudio ? (
          <EncaixeAudio {...propsEncaixe} />
        ) : (
          <Botao
            type="submit"
            aria-label={editando ? 'Salvar a edição' : 'Enviar mensagem'}
            icone={<SendHorizontal />}
            carregando={salvando}
            disabled={!texto.trim()}
            className="h-toque-md w-toque-md shrink-0 px-0"
          />
        )}
      </form>
    </div>
  )
}
