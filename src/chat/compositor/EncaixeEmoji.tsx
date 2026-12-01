import { lazy, Suspense, useEffect, useState } from 'react'
import { Smile } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { ligarBandeiras } from '../emojis/bandeiras'
import { atalhoAntesDoCursor, emojisJaBaixadosNoAparelho } from '../emojis/atalho'
import { usarEmoji, usarFigurinha } from '../emojis/preferencias'
import type { FigurinhaEscolhida } from '../figurinhas/AbaFigurinhas'
import type { PropsEncaixe } from './contrato'

// o painel (seletor + figurinhas) é um pedaço próprio: só baixa no clique
const PainelEmoji = lazy(() => import('../emojis/PainelEmoji'))
// os dados e a busca do atalho `:` também: só quando a pessoa digita um atalho
type MotorDoAtalho = typeof import('../emojis/motorDoAtalho')

/**
 * ENCAIXE DA FRENTE DE EMOJIS E FIGURINHAS (SESSAO-62):
 * - o 😊 abre o painel (Emojis | Figurinhas) — carregado só no clique;
 * - o emoji entra NO CURSOR (não no fim); no celular o campo não ganha o foco
 *   de volta (o teclado não pula por cima do painel);
 * - a figurinha sai na hora pela porta única (`enviar`, tipo figurinha);
 * - o atalho `:` + 2 letras sugere emojis (`:joi` → 👍), com setas, Enter/Tab
 *   e Esc — só com os dados que o aparelho já baixou (nada de download
 *   escondido).
 */
const ehCelular = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

export function EncaixeEmoji(props: PropsEncaixe) {
  const { campo, texto, trocarTexto, desabilitado, enviar } = props
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const notificar = useNotificacao()
  const [aberto, setAberto] = useState(false)
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  const [motor, setMotor] = useState<MotorDoAtalho | null>(null)
  const [ativa, setAtiva] = useState(0)
  const [dispensado, setDispensado] = useState<string | null>(null)
  // onde está o cursor e onde está o compositor (lidos nos eventos do campo,
  // nunca durante o desenho)
  const [cursor, setCursor] = useState(0)
  const [caixa, setCaixa] = useState<DOMRect | null>(null)
  useEffect(() => {
    const c = campo.current
    if (!c) return
    const atualizar = () => {
      setCursor(c.selectionStart ?? c.value.length)
      setCaixa(c.closest('form')?.getBoundingClientRect() ?? null)
    }
    const selecao = () => {
      if (document.activeElement === c) atualizar()
    }
    for (const ev of ['input', 'keyup', 'click', 'focus'] as const) c.addEventListener(ev, atualizar)
    document.addEventListener('selectionchange', selecao)
    return () => {
      for (const ev of ['input', 'keyup', 'click', 'focus'] as const) c.removeEventListener(ev, atualizar)
      document.removeEventListener('selectionchange', selecao)
    }
  }, [campo])

  // bandeiras no Windows: a conversa aberta pode ter bandeira recebida
  useEffect(() => {
    ligarBandeiras()
  }, [])

  // --- o atalho `:` ----------------------------------------------------------
  const atalho = atalhoAntesDoCursor(texto, Math.min(cursor, texto.length))
  const termo = atalho?.termo ?? null
  const dados = motor?.emojisNaMemoria() ?? null
  const sugestoes = atalho && motor && dados && termo !== dispensado ? motor.sugerirEmojis(dados, atalho.termo, motor.tomDePele(eu)) : []

  // o aparelho já baixou os emojis antes: o motor vem (pedaço pequeno) e os
  // dados saem do cache do navegador — sem isso, o atalho não sugere nada
  useEffect(() => {
    if (!termo || motor || !emojisJaBaixadosNoAparelho()) return
    let vivo = true
    import('../emojis/motorDoAtalho')
      .then((m) => m.carregarEmojis().then(() => vivo && setMotor(m)))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [termo, motor])

  function escolherSugestao(emoji: string) {
    if (!atalho) return
    const fim = atalho.inicio + atalho.termo.length + 1
    const novo = texto.slice(0, atalho.inicio) + emoji + texto.slice(fim)
    usarEmoji(eu, emoji)
    trocarTexto(novo, atalho.inicio + emoji.length, true)
  }

  // as teclas do atalho ANTES do compositor (senão o Enter enviaria)
  const qtd = sugestoes.length
  const indice = Math.min(ativa, Math.max(0, qtd - 1))
  useEffect(() => {
    const c = campo.current
    if (!c || qtd === 0) return
    function tecla(e: KeyboardEvent) {
      if (e.isComposing) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setAtiva((i) => (i + 1) % qtd)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setAtiva((i) => (i - 1 + qtd) % qtd)
      else if (e.key === 'Enter' || e.key === 'Tab') {
        const botao = document.querySelector<HTMLButtonElement>(`[data-sugestao-emoji="${indice}"]`)
        botao?.click()
      } else if (e.key === 'Escape') setDispensado(atalho?.termo ?? null)
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    c.addEventListener('keydown', tecla)
    return () => c.removeEventListener('keydown', tecla)
  }, [campo, qtd, indice, atalho?.termo])

  // --- o painel --------------------------------------------------------------
  function inserirEmoji(emoji: string) {
    const c = campo.current
    const ini = c?.selectionStart ?? texto.length
    const fim = c?.selectionEnd ?? texto.length
    trocarTexto(texto.slice(0, ini) + emoji + texto.slice(fim), ini + emoji.length, !ehCelular())
  }

  function enviarFigurinha(f: FigurinhaEscolhida) {
    usarFigurinha(eu, f)
    enviar({
      tipo: 'figurinha',
      texto: '',
      dados: { figurinha_id: f.id, ...(f.pacote_id ? { pacote_id: f.pacote_id } : {}) },
    }).catch((e: Error) => notificar({ titulo: 'Não deu para enviar a figurinha', descricao: e.message, tom: 'danificado' }))
  }

  const caixaSugestoes = qtd > 0 ? caixa : null

  return (
    <>
      <button
        type="button"
        data-botao-emoji
        onClick={(e) => {
          if (aberto) {
            setAberto(false)
            return
          }
          setAncora(e.currentTarget.closest('form'))
          // no celular o teclado sai da frente (o painel ocupa o lugar dele)
          if (ehCelular()) campo.current?.blur()
          setAberto(true)
        }}
        aria-label="Emojis e figurinhas"
        aria-expanded={aberto}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex h-toque-md w-11 shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil',
          aberto && 'bg-superficie-sutil text-texto',
        )}
      >
        <Smile aria-hidden className="size-6" />
      </button>

      {aberto && eu && (
        <Suspense fallback={null}>
          <PainelEmoji
            eu={eu}
            modo="compositor"
            ancora={ancora}
            aoEscolherEmoji={inserirEmoji}
            aoEnviarFigurinha={desabilitado ? undefined : enviarFigurinha}
            aoFechar={() => setAberto(false)}
          />
        </Suspense>
      )}

      {caixaSugestoes && (
        <div
          role="listbox"
          aria-label={`Emojis para “${atalho?.termo}” — setas escolhem, Enter põe`}
          className="fixed z-40 flex items-center gap-0.5 overflow-x-auto rounded-dm-lg border border-borda bg-superficie p-1 shadow-lg"
          style={{
            left: Math.max(4, caixaSugestoes.left + 4),
            bottom: window.innerHeight - caixaSugestoes.top + 4,
            maxWidth: Math.min(caixaSugestoes.width - 8, window.innerWidth - 8),
          }}
        >
          {sugestoes.map((emoji, i) => (
            <button
              key={emoji}
              type="button"
              role="option"
              aria-selected={i === indice}
              data-sugestao-emoji={i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => escolherSugestao(emoji)}
              className={cn(
                'emoji-nativo inline-flex size-11 shrink-0 items-center justify-center rounded-dm text-2xl leading-none hover:bg-superficie-sutil',
                i === indice && 'bg-info-fundo ring-2 ring-info-borda',
              )}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

/**
 * O "+" da barra de reações rápidas abre o seletor completo (modo compacto,
 * sem figurinhas). A reação grava pela porta da fundação (`aoEscolher`).
 */
export const TEM_SELETOR_DE_REACAO = true

export function SeletorDeReacao({ aoEscolher, aoFechar }: { aoEscolher: (emoji: string) => void; aoFechar: () => void }) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  if (!eu) return null
  return (
    <Suspense fallback={null}>
      <PainelEmoji eu={eu} modo="reacao" aoEscolherEmoji={aoEscolher} aoFechar={aoFechar} />
    </Suspense>
  )
}
