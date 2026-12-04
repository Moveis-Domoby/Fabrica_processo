import { memo, Suspense, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Check,
  CheckCheck,
  Clock,
  Copy,
  CornerUpRight,
  EllipsisVertical,
  History,
  Info,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Reply,
  RotateCw,
  Star,
  StarOff,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { versoesDaMensagem } from '../api'
import { estadoDeLeitura, minhaReacao } from '../cacheMensagens'
import { AvatarChat } from '../componentes/AvatarChat'
import { MenuDeAcoes } from '../componentes/MenuDeAcoes'
import type { ItemMenu } from '../componentes/MenuDeAcoes'
import { SeletorDeReacao, TEM_SELETOR_DE_REACAO } from '../compositor/EncaixeEmoji'
import { horaDaMensagem } from '../formato'
import type { MensagemChat } from '../tipos'
import { MensagemApagada } from './corpos'
import { desenhoDe } from './porTipo'
import { previaDoTipo, REACOES_RAPIDAS } from './previa'

export interface AcoesDaBolha {
  responder: (m: MensagemChat) => void
  reagir: (m: MensagemChat, emoji: string) => void
  encaminhar: (m: MensagemChat) => void
  favoritar: (m: MensagemChat) => void
  fixar: (m: MensagemChat, fixar: boolean) => void
  dados: (m: MensagemChat) => void
  editar: (m: MensagemChat) => void
  apagar: (m: MensagemChat) => void
  reenviar: (m: MensagemChat) => void
  irPara: (id: number) => void
  quemReagiu: (m: MensagemChat) => void
  copiar: (m: MensagemChat) => void
}

const LIMIAR_DESLIZE = 56
/** SESSAO-68 (o dono, 02/12): o que o autor apaga de verdade (sistema, chamada e aniversário não se apagam). */
// SESSAO-70: + contato e evento (apagar o evento leva as respostas junto)
const TIPOS_QUE_SE_APAGAM = new Set(['texto', 'mencao', 'anexo', 'audio', 'figurinha', 'enquete', 'contato', 'evento'])
const TEMPO_SEGURAR_MS = 450

/**
 * Uma mensagem na conversa (SESSAO-60): o balão (meu à direita, escuro; dos
 * outros à esquerda, com o rosto e — no grupo — o nome), a citação (tocar
 * rola até a original), "Encaminhada", o corpo do tipo (registro porTipo), a
 * hora, "editada", a estrela, o ✓/✓✓ das minhas, as reações embaixo e o menu
 * (⋮ no computador, botão direito, ou segurar o dedo no celular). Deslizar
 * para a direita no celular responde.
 */
export const Bolha = memo(function Bolha({
  mensagem,
  eu,
  minha,
  mostrarAutor,
  mostrarAvatar,
  souAdmin,
  minLida,
  podeFixar,
  fixada,
  podeResponder,
  destacada,
  acoes,
  somenteLeitura = false,
}: {
  mensagem: MensagemChat
  eu: string
  minha: boolean
  mostrarAutor: boolean
  mostrarAvatar: boolean
  souAdmin: boolean
  minLida: number
  podeFixar: boolean
  fixada: boolean
  podeResponder: boolean
  destacada: boolean
  acoes: AcoesDaBolha
  /** SESSAO-71: o grupo vazio aberto pelo super admin — nenhuma ação, nenhum menu. */
  somenteLeitura?: boolean
}) {
  const desenho = desenhoDe(mensagem.tipo)
  const { Corpo, formato } = desenho
  // SESSAO-62: figurinha e "só emojis" aparecem sem o balão
  const solto = !mensagem.apagada_em && Boolean(desenho.semBalao?.(mensagem))
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [seletor, setSeletor] = useState(false)
  const [deslize, setDeslize] = useState(0)
  const [verVersoes, setVerVersoes] = useState(false)
  const gesto = useRef<{ x: number; y: number; id: number; segurar: ReturnType<typeof setTimeout> | null; moveu: boolean } | null>(null)
  const apagada = Boolean(mensagem.apagada_em)
  const local = Boolean(mensagem.local)

  const versoes = useQuery({
    queryKey: ['chat-versoes', mensagem.id],
    queryFn: () => versoesDaMensagem(mensagem.id),
    enabled: verVersoes,
  })

  if (formato === 'centro') {
    return (
      <div className={cn('flex flex-col', destacada && 'rounded-dm bg-info-fundo')} data-mensagem={mensagem.id}>
        <Corpo mensagem={mensagem} minha={minha} souAdmin={souAdmin} />
      </div>
    )
  }

  const reacoes = mensagem.reacoes ?? []
  const leitura = minha ? estadoDeLeitura(mensagem, minLida) : null
  const podeAgir = !apagada && !local && !somenteLeitura

  function abrirMenu(x: number, y: number) {
    if (local || somenteLeitura) return
    setMenu({ x, y })
  }

  // --- gestos do dedo: deslizar para a direita responde; segurar abre o menu
  function aoApertar(e: EventoPonteiro<HTMLDivElement>) {
    if (e.pointerType !== 'touch' || local) return
    const x = e.clientX
    const y = e.clientY
    gesto.current = {
      x,
      y,
      id: e.pointerId,
      moveu: false,
      segurar: setTimeout(() => {
        if (gesto.current && !gesto.current.moveu) abrirMenu(x, y)
        gesto.current = null
      }, TEMPO_SEGURAR_MS),
    }
  }
  function aoMover(e: EventoPonteiro<HTMLDivElement>) {
    const g = gesto.current
    if (!g || e.pointerId !== g.id) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.moveu && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      g.moveu = true
      if (g.segurar) clearTimeout(g.segurar)
    }
    if (podeAgir && podeResponder && dx > 0 && Math.abs(dy) < 30) setDeslize(Math.min(dx, 80))
  }
  function aoSoltar() {
    const g = gesto.current
    if (g?.segurar) clearTimeout(g.segurar)
    gesto.current = null
    if (deslize >= LIMIAR_DESLIZE) acoes.responder(mensagem)
    setDeslize(0)
  }

  const itens: ItemMenu[] = []
  if (podeAgir && podeResponder) itens.push({ rotulo: 'Responder', icone: <Reply />, aoEscolher: () => acoes.responder(mensagem) })
  // SESSAO-70: o contato se encaminha; o evento não (as respostas são da conversa de origem)
  if (podeAgir && ['texto', 'anexo', 'audio', 'figurinha', 'contato'].includes(mensagem.tipo))
    itens.push({ rotulo: 'Encaminhar', icone: <CornerUpRight />, aoEscolher: () => acoes.encaminhar(mensagem) })
  if (podeAgir && mensagem.texto && mensagem.tipo === 'texto')
    itens.push({ rotulo: 'Copiar o texto', icone: <Copy />, aoEscolher: () => acoes.copiar(mensagem) })
  if (!local && (podeAgir || mensagem.favorita))
    itens.push({
      rotulo: mensagem.favorita ? 'Tirar das favoritas' : 'Favoritar',
      icone: mensagem.favorita ? <StarOff /> : <Star />,
      aoEscolher: () => acoes.favoritar(mensagem),
    })
  if (podeFixar && (podeAgir || fixada))
    itens.push({
      rotulo: fixada ? 'Desafixar da conversa' : 'Fixar na conversa',
      icone: fixada ? <PinOff /> : <Pin />,
      aoEscolher: () => acoes.fixar(mensagem, !fixada),
    })
  if (minha && podeAgir) itens.push({ rotulo: 'Dados da mensagem', icone: <Info />, aoEscolher: () => acoes.dados(mensagem) })
  if (minha && podeAgir && mensagem.tipo === 'texto')
    itens.push({ rotulo: 'Editar', icone: <Pencil />, aoEscolher: () => acoes.editar(mensagem) })
  // SESSAO-68: o autor apaga de verdade texto, menção, arquivo, áudio, figurinha e enquete
  if (minha && podeAgir && TIPOS_QUE_SE_APAGAM.has(mensagem.tipo))
    itens.push({ rotulo: 'Apagar', icone: <Trash2 />, perigo: true, aoEscolher: () => acoes.apagar(mensagem) })

  const minhaAgora = minhaReacao(mensagem)
  const barraDeReacoes = podeAgir ? (
    <div className="flex items-center justify-between gap-1 border-b border-borda px-2 py-1.5" role="group" aria-label="Reagir">
      {REACOES_RAPIDAS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => {
            setMenu(null)
            acoes.reagir(mensagem, emoji)
          }}
          aria-label={minhaAgora === emoji ? `Tirar a reação ${emoji}` : `Reagir com ${emoji}`}
          aria-pressed={minhaAgora === emoji}
          className={cn(
            'inline-flex size-11 items-center justify-center rounded-full text-2xl leading-none hover:bg-superficie-sutil',
            minhaAgora === emoji && 'bg-info-fundo ring-2 ring-info-borda',
          )}
        >
          {emoji}
        </button>
      ))}
      {TEM_SELETOR_DE_REACAO && (
        <button
          type="button"
          onClick={() => {
            setMenu(null)
            setSeletor(true)
          }}
          aria-label="Mais emojis"
          className="inline-flex size-11 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-sutil"
        >
          <Plus aria-hidden className="size-5" />
        </button>
      )}
    </div>
  ) : null

  const citacao = mensagem.resposta ? (
    <button
      type="button"
      onClick={() => acoes.irPara(mensagem.resposta!.id)}
      className={cn(
        'mb-1 block w-full min-w-0 rounded border-l-4 px-2 py-1 text-left text-xs',
        minha ? 'border-acao bg-black/20' : 'border-acao-ativa bg-black/5',
      )}
      aria-label={`Ir para a mensagem citada de ${mensagem.resposta.autor_nome}`}
    >
      <span className="block font-semibold">
        {mensagem.resposta.autor_id === eu ? 'Você' : mensagem.resposta.autor_nome}
      </span>
      <span className="line-clamp-2 break-words opacity-90">
        {previaDoTipo({
          tipo: mensagem.resposta.tipo,
          texto: mensagem.resposta.texto,
          previaDados: mensagem.resposta.previa_dados,
          apagada: mensagem.resposta.apagada,
        })}
      </span>
    </button>
  ) : null

  const rodape = (
    <span
      className={cn(
        'mt-0.5 flex items-center justify-end gap-1 text-xs tabular-nums',
        solto ? 'self-end rounded-full bg-superficie-sutil px-1.5 text-texto-suave' : minha ? 'opacity-80' : 'text-texto-suave',
      )}
    >
      {mensagem.favorita && <Star aria-label="Favorita" className="size-3 fill-current" />}
      {fixada && <Pin aria-label="Fixada" className="size-3" />}
      {mensagem.editada_em && !apagada && <span>editada ·</span>}
      <span>{horaDaMensagem(mensagem.criada_em)}</span>
      {leitura === 'enviando' && <Clock aria-label="Enviando" className="size-3.5" />}
      {leitura === 'enviada' && <Check aria-label="Enviada" className="size-3.5" />}
      {leitura === 'lida' && <CheckCheck aria-label="Lida" className="size-3.5 text-info-borda" />}
    </span>
  )

  const versoesDaBolha = souAdmin && (mensagem.editada_vezes ?? 0) > 0 && (
    <span className="mt-1 flex flex-col gap-1">
      <button
        type="button"
        // SESSAO-67 (auditoria): toque-seguro = área de toque de 44 px
        className="toque-seguro inline-flex min-h-8 items-center gap-1 text-xs underline-offset-2 hover:underline"
        onClick={() => setVerVersoes((v) => !v)}
      >
        <History aria-hidden className="size-3.5" />
        {verVersoes ? 'Esconder versões' : 'Versões anteriores'}
      </button>
      {verVersoes &&
        versoes.data?.map((v, i) => (
          <span key={i} className="text-xs opacity-80">
            “{v.texto}”
          </span>
        ))}
    </span>
  )

  const chips = reacoes.length > 0 && (
    <span className={cn('-mt-1 flex flex-wrap gap-1', minha ? 'justify-end pr-1' : 'pl-1')}>
      {reacoes.map((r) => (
        <button
          key={r.emoji}
          type="button"
          disabled={somenteLeitura}
          onClick={() => !somenteLeitura && acoes.quemReagiu(mensagem)}
          aria-label={`${r.emoji} ${r.qtd} ${r.qtd === 1 ? 'pessoa reagiu' : 'pessoas reagiram'}${r.minha ? ', você também' : ''} — ver quem`}
          className={cn(
            // SESSAO-67 (auditoria): toque-seguro = área de toque de 44 px (o chip continua pequeno)
            'toque-seguro inline-flex min-h-7 items-center gap-1 rounded-full border bg-superficie px-2 text-sm shadow-sm',
            r.minha ? 'border-info-borda bg-info-fundo' : 'border-borda',
          )}
        >
          <span className="leading-none">{r.emoji}</span>
          {r.qtd > 1 && <span className="text-xs tabular-nums text-texto-suave">{r.qtd}</span>}
        </button>
      ))}
    </span>
  )

  const botaoMenu = !local && (itens.length > 0 || barraDeReacoes) && (
    <button
      type="button"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        abrirMenu(r.left, r.bottom + 4)
      }}
      aria-label="Ações da mensagem"
      aria-haspopup="menu"
      className="toque-seguro inline-flex size-8 shrink-0 items-center justify-center self-center rounded-full text-texto-suave opacity-100 hover:bg-superficie-sutil focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
    >
      <EllipsisVertical aria-hidden className="size-4" />
    </button>
  )

  return (
    <div
      data-mensagem={mensagem.id}
      className={cn('group relative flex flex-col', mostrarAvatar && 'mt-1.5', minha ? 'items-end' : 'items-start')}
      onContextMenu={(e) => {
        if (local) return
        e.preventDefault()
        abrirMenu(e.clientX, e.clientY)
      }}
    >
      {deslize > 0 && (
        <Reply
          aria-hidden
          className={cn('absolute top-1/2 left-1 size-5 -translate-y-1/2 text-texto-suave', deslize >= LIMIAR_DESLIZE && 'text-texto')}
        />
      )}
      <div
        className={cn('flex max-w-full items-end gap-1.5', minha && 'flex-row-reverse')}
        style={deslize ? { transform: `translateX(${deslize}px)` } : undefined}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
      >
        {!minha &&
          (mostrarAvatar ? (
            <AvatarChat nome={mensagem.autor_nome} foto={mensagem.autor_foto} tamanho="sm" />
          ) : (
            <span aria-hidden className="w-8 shrink-0" />
          ))}
        <div
          className={cn(
            'max-w-[min(80vw,34rem)] min-w-0 rounded-dm-lg transition-colors',
            solto
              ? 'flex flex-col px-0 py-0.5 text-texto'
              : minha
                ? 'rounded-br-sm bg-superficie-inversa px-3 py-2 text-texto-inverso'
                : 'rounded-bl-sm border border-borda bg-superficie-sutil px-3 py-2 text-texto',
            destacada && 'ring-4 ring-info-borda',
            mensagem.local === 'falhou' && 'opacity-70',
          )}
        >
          {mostrarAutor && !minha && <p className="text-xs font-semibold text-texto-suave">{mensagem.autor_nome}</p>}
          {mensagem.encaminhada && !apagada && (
            <p className="flex items-center gap-1 text-xs italic opacity-80">
              <CornerUpRight aria-hidden className="size-3" /> Encaminhada
            </p>
          )}
          {/* SESSAO-68: a apagada é só a marca — de qualquer tipo, sem citação nem conteúdo */}
          {apagada ? (
            <MensagemApagada />
          ) : (
            <>
              {citacao}
              {/* SESSAO-61: os corpos de arquivo e áudio chegam num pedaço próprio */}
              <Suspense fallback={<span aria-hidden className="block h-11 w-[min(66vw,17rem)] animate-pulse rounded bg-black/10" />}>
                <Corpo mensagem={mensagem} minha={minha} souAdmin={souAdmin} />
              </Suspense>
            </>
          )}
          {rodape}
          {versoesDaBolha}
        </div>
        {botaoMenu}
      </div>
      {!apagada && chips}
      {mensagem.local === 'falhou' && (
        <button
          type="button"
          onClick={() => acoes.reenviar(mensagem)}
          data-reenviar={mensagem.cliente_id ?? undefined}
          className="mt-0.5 inline-flex min-h-toque-md items-center gap-1 text-xs font-semibold text-danificado-texto"
        >
          <RotateCw aria-hidden className="size-3.5" /> Não enviada — tocar para reenviar
        </button>
      )}
      <MenuDeAcoes
        aberto={menu !== null}
        ancora={menu}
        rotulo="Ações da mensagem"
        itens={itens}
        topo={barraDeReacoes}
        aoFechar={() => setMenu(null)}
      />
      {seletor && (
        <SeletorDeReacao
          aoEscolher={(emoji) => {
            setSeletor(false)
            acoes.reagir(mensagem, emoji)
          }}
          aoFechar={() => setSeletor(false)}
        />
      )}
    </div>
  )
})

