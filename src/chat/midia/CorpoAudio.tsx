import { useEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent, PointerEvent as EventoPonteiro } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2, Mic, Pause, Play, X } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { emOrdem, trocarMensagem } from '../cacheMensagens'
import type { CacheMensagens } from '../cacheMensagens'
import { AvatarChat } from '../componentes/AvatarChat'
import { chaveMensagens } from '../consultas'
import { duracaoCurta } from '../mensagem/previa'
import type { PropsCorpo } from '../mensagem/porTipo'
import type { MensagemChat } from '../tipos'
import { marcarOuvido } from './api'
import { assinar } from './armario'
import { cancelarEnvio, soltarEnvio, useAndamento } from './envios'
import { linkPronto, useLink } from './links'
import { ondaDoTexto } from './onda'
import { useOuvidosAoVivo } from './ouvidos'
import { bolhaMontada, pular, pausar, tocar, trocarVelocidade, useReprodutor } from './reprodutor'
import type { Faixa, ProximaFaixa } from './reprodutor'

/**
 * A bolha de ÁUDIO (SESSAO-61): ▶/⏸, a onda (tocar ou arrastar pula), a
 * duração, a velocidade (1× · 1,5× · 2×, lembrada), o rosto de quem gravou com
 * o microfone — cinza → azul quando o outro ouviu (no meu); verde enquanto eu
 * não ouvi (no dos outros) — e o próximo áudio seguido toca sozinho.
 */
interface DadosAudio {
  caminho: string
  duracao_s: number
  onda: string
  local_url?: string
}

function faixaDe(m: MensagemChat, eu: string): Faixa | null {
  const d = m.dados as Partial<DadosAudio> | null
  if (!d?.caminho && !d?.local_url) return null
  return {
    mensagemId: m.id,
    conversaId: m.conversa_id,
    caminho: d.caminho || d.local_url || '',
    autorNome: m.autor_nome,
    autorFoto: m.autor_foto,
    duracao_s: Number(d.duracao_s) || 1,
    minha: m.autor_id === eu,
  }
}

export function CorpoAudio({ mensagem, minha }: PropsCorpo) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const cliente = useQueryClient()
  const notificar = useNotificacao()
  const r = useReprodutor()
  const d = (mensagem.dados ?? {}) as Partial<DadosAudio>
  const local = Boolean(mensagem.local)
  const andamento = useAndamento(local ? mensagem.cliente_id : null)
  const { url: assinado, falhou } = useLink(d.caminho, !local && !mensagem.apagada_em)
  const url = d.local_url || assinado
  const barras = useMemo(() => ondaDoTexto(d.onda), [d.onda])
  const duracao = Number(d.duracao_s) || 0
  const ativa = r.faixa?.mensagemId === mensagem.id
  const tocando = ativa && r.tocando
  const progresso = ativa ? Math.min(1, r.posicao / Math.max(0.1, duracao)) : 0
  const onda = useRef<HTMLDivElement>(null)
  const arrastando = useRef(false)

  useOuvidosAoVivo(mensagem.conversa_id, eu, cliente)
  useEffect(() => bolhaMontada(mensagem.id), [mensagem.id])
  // a bolha local sai da tela (gravou ou foi cancelada): solta o áudio do aparelho
  useEffect(() => {
    if (!local || !mensagem.cliente_id) return
    const id = mensagem.cliente_id
    return () => {
      queueMicrotask(() => {
        const ainda = document.querySelector(`[data-envio-local="${id}"]`)
        if (!ainda) soltarEnvio(id)
      })
    }
  }, [local, mensagem.cliente_id])

  if (mensagem.apagada_em) return <p className="text-sm italic opacity-75">Mensagem apagada</p>

  const chave = chaveMensagens(eu, mensagem.conversa_id)

  /** O próximo áudio logo depois deste na conversa (o "tocar em sequência"). */
  const seguinte = async (acabou: Faixa): Promise<ProximaFaixa | null> => {
    const id = acabou.mensagemId
    const lista = emOrdem(cliente.getQueryData<CacheMensagens>(chave)).filter((m) => !m.local && !m.apagada_em)
    const i = lista.findIndex((m) => m.id === id)
    const prox = i >= 0 ? lista[i + 1] : undefined
    if (!prox || prox.tipo !== 'audio') return null
    const f = faixaDe(prox, eu)
    if (!f) return null
    const u = linkPronto(f.caminho) ?? (await assinar([f.caminho])).get(f.caminho)
    return u ? { faixa: f, url: u } : null
  }

  const aoComecar = (f: Faixa) => {
    const m = emOrdem(cliente.getQueryData<CacheMensagens>(chave)).find((x) => x.id === f.mensagemId)
    if (!m || m.autor_id === eu || m.ouvido || m.local) return
    cliente.setQueryData<CacheMensagens>(chave, (c) => trocarMensagem(c, { id: m.id, ouvido: true }))
    marcarOuvido(m.id).catch(() => {
      cliente.setQueryData<CacheMensagens>(chave, (c) => trocarMensagem(c, { id: m.id, ouvido: false }))
    })
  }

  function tocarOuPausar(aPartirDe?: number) {
    if (tocando && aPartirDe === undefined) {
      pausar()
      return
    }
    const f = faixaDe(mensagem, eu)
    if (!f || !url) {
      if (falhou) notificar({ titulo: 'Não deu para abrir o áudio', descricao: 'Confira a internet e toque de novo.', tom: 'atencao' })
      return
    }
    if (ativa && aPartirDe !== undefined) {
      pular(aPartirDe)
      if (!r.tocando) tocar(f, url, { seguinte, aoComecar })
      return
    }
    tocar(f, url, { seguinte, aoComecar }, aPartirDe ?? (ativa ? r.posicao : undefined))
  }

  function pontoDaOnda(e: EventoPonteiro<HTMLDivElement>): number {
    const caixa = onda.current?.getBoundingClientRect()
    if (!caixa) return 0
    return Math.max(0, Math.min(1, (e.clientX - caixa.left) / caixa.width)) * duracao
  }

  function aoTeclarOnda(e: KeyboardEvent<HTMLDivElement>) {
    if (!ativa) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      pular(r.posicao + 5)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      pular(r.posicao - 5)
    }
  }

  const ouvido = Boolean(mensagem.ouvido)
  const corMic = minha ? (ouvido ? 'text-info-forte' : 'text-texto-fraco') : ouvido ? 'text-info-forte' : 'text-perfeito-forte'
  const corBarraTocada = minha ? 'bg-acao' : 'bg-info-forte'
  const corBarra = minha ? 'bg-white/45' : 'bg-texto-fraco/60'

  return (
    <div className="flex w-[min(66vw,17rem)] items-center gap-2 py-0.5" data-envio-local={local ? mensagem.cliente_id ?? undefined : undefined}>
      <button
        type="button"
        onClick={() => (local && andamento && andamento.fracao < 1 && mensagem.cliente_id ? cancelarEnvio(mensagem.cliente_id) : tocarOuPausar())}
        aria-label={
          local && andamento && andamento.fracao < 1
            ? 'Cancelar o envio do áudio'
            : tocando
              ? 'Pausar o áudio'
              : `Tocar o áudio de ${duracaoCurta(duracao)}`
        }
        className={cn(
          'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full',
          minha ? 'text-texto-inverso hover:bg-white/10' : 'text-texto hover:bg-black/5',
        )}
      >
        {local && andamento && andamento.fracao < 1 ? (
          <>
            <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0.5 -rotate-90">
              <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
              <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={`${andamento.fracao * 100.5} 100.5`} />
            </svg>
            <X aria-hidden className="size-4" />
          </>
        ) : ativa && r.carregando ? (
          <Loader2 aria-hidden className="size-5 animate-spin" />
        ) : tocando ? (
          <Pause aria-hidden className="size-6 fill-current" />
        ) : (
          <Play aria-hidden className="size-6 fill-current" />
        )}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div
          ref={onda}
          role="slider"
          tabIndex={0}
          aria-label="Posição do áudio"
          aria-valuemin={0}
          aria-valuemax={Math.round(duracao)}
          aria-valuenow={Math.round(ativa ? r.posicao : 0)}
          aria-valuetext={`${duracaoCurta(ativa ? r.posicao : 0)} de ${duracaoCurta(duracao)}`}
          onKeyDown={aoTeclarOnda}
          onPointerDown={(e) => {
            if (!url) return
            arrastando.current = true
            try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* ponteiro já solto */ }
            tocarOuPausar(pontoDaOnda(e))
          }}
          onPointerMove={(e) => {
            if (arrastando.current && ativa) pular(pontoDaOnda(e))
          }}
          onPointerUp={() => {
            arrastando.current = false
          }}
          onPointerCancel={() => {
            arrastando.current = false
          }}
          style={{ touchAction: 'none' }}
          className="flex h-8 cursor-pointer items-center gap-[2px]"
        >
          {barras.map((b, i) => (
            <span
              key={i}
              aria-hidden
              className={cn('min-w-0 flex-1 rounded-full', i / barras.length < progresso ? corBarraTocada : corBarra)}
              style={{ height: `${Math.max(10, Math.round(b * 100))}%` }}
            />
          ))}
        </div>
        <div className={cn('flex items-center justify-between text-xs tabular-nums', minha ? 'opacity-80' : 'text-texto-suave')}>
          <span>{ativa && (r.tocando || r.posicao > 0) ? duracaoCurta(r.posicao) : duracaoCurta(duracao)}</span>
          {ativa && (
            <button
              type="button"
              onClick={() => trocarVelocidade()}
              aria-label={`Velocidade ${String(r.velocidade).replace('.', ',')} vezes — tocar para trocar`}
              // SESSAO-67 (auditoria): toque-seguro = área de toque de 44 px
              className={cn('toque-seguro min-h-7 rounded-full px-2 font-semibold', minha ? 'bg-white/15' : 'bg-black/5')}
            >
              {String(r.velocidade).replace('.', ',')}×
            </button>
          )}
          {local && andamento && <span>{andamento.etapa === 'gravando' ? 'Gravando…' : `Enviando ${Math.round(andamento.fracao * 100)}%`}</span>}
        </div>
      </div>
      <span className="relative shrink-0">
        <AvatarChat nome={mensagem.autor_nome} foto={mensagem.autor_foto} tamanho="sm" />
        <Mic
          aria-label={minha ? (ouvido ? 'Ouvido' : 'Ainda não ouvido') : ouvido ? 'Você já ouviu' : 'Você ainda não ouviu'}
          className={cn('absolute -right-1 -bottom-1 size-4 rounded-full bg-superficie p-0.5', corMic)}
        />
      </span>
    </div>
  )
}
