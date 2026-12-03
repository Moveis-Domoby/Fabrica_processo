import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro } from 'react'
import { Mic } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import type { PropsEncaixe } from './contrato'

/**
 * ENCAIXE DO ÁUDIO — frente de arquivos (SESSAO-61). Com o texto vazio, o
 * botão de enviar vira o MICROFONE (como no WhatsApp):
 *
 *   computador — clique: começa a gravar (Pausar, Ouvir, Lixeira, Enviar);
 *   celular e tablet — SEGURAR grava e SOLTAR envia direto (sem ouvir);
 *     deslizar para a ESQUERDA cancela; deslizar para CIMA trava (🔒) e libera
 *     as mãos; um TOQUE simples também abre o modo travado (para quem não
 *     acerta o gesto).
 *
 * O gravador e o painel vêm num pedaço próprio (só baixa no 1º toque no
 * microfone). Sair da conversa solta o microfone.
 */
export const AUDIO_LIGADO = true

const carregarGravacao = () => import('../midia/gravacao')
const AvisoMicrofone = lazy(() => carregarGravacao().then((m) => ({ default: m.AvisoMicrofone })))

type Gravacao = import('../midia/gravacao').Gravador
type ModuloGravacao = typeof import('../midia/gravacao')
type Modo = 'inativo' | 'segurando' | 'travado'

const LIMIAR_CANCELAR = 110
const LIMIAR_TRAVAR = 80
const TOQUE_MS = 300

export function EncaixeAudio(props: PropsEncaixe) {
  const { perfil } = useSessao()
  const notificar = useNotificacao()
  const [modo, setModo] = useState<Modo>('inativo')
  const [deslize, setDeslize] = useState({ dx: 0, dy: 0 })
  const [gravador, setGravador] = useState<Gravacao | null>(null)
  // SESSAO-69: o painel vem do pedaço JÁ carregado (sem o "lazy" do React, que
  // segura a 1ª aparição por ~300 ms — o gravador começava antes de a tela mostrar)
  const [modulo, setModulo] = useState<ModuloGravacao | null>(null)
  const [erro, setErro] = useState<{ motivo: string; mensagem: string } | null>(null)
  const gesto = useRef<{ x: number; y: number; t: number; id: number; solto: boolean } | null>(null)
  const atual = useRef<Gravacao | null>(null)
  const modoRef = useRef<Modo>('inativo')
  useEffect(() => {
    modoRef.current = modo
  }, [modo])

  // sair da conversa (ou o compositor sumir) no meio da gravação: descarta e solta o microfone
  useEffect(
    () => () => {
      atual.current?.descartar()
      atual.current = null
    },
    [],
  )

  async function comecar(novoModo: Modo): Promise<Gravacao | null> {
    if (atual.current) return atual.current
    try {
      const mod = await carregarGravacao()
      setModulo(() => mod)
      mod.pararOutrosSons()
      const g = new mod.Gravador()
      atual.current = g
      // SESSAO-69: o painel aparece JÁ, dizendo "Preparando o microfone…"; o
      // "gravando" (ponto vermelho e cronômetro) só quando o som entra de verdade
      setGravador(g)
      setModo((m) => (m === 'inativo' ? novoModo : m))
      await g.iniciar()
      if (atual.current !== g) {
        g.descartar() // cancelado enquanto o microfone ligava
        return null
      }
      props.avisar('gravando_audio')
      return g
    } catch (e) {
      atual.current = null
      setGravador(null)
      const motivo = (e as { motivo?: string })?.motivo ?? 'outro'
      setErro({
        motivo,
        mensagem: e instanceof Error ? e.message : 'Não deu para ligar o microfone.',
      })
      setModo('inativo')
      return null
    }
  }

  function encerrar() {
    atual.current = null
    setGravador(null)
    setModo('inativo')
    setDeslize({ dx: 0, dy: 0 })
    props.avisar('parou')
  }

  function descartar() {
    atual.current?.descartar()
    encerrar()
  }

  async function enviarGravado(g: Gravacao) {
    const mod = await carregarGravacao()
    try {
      await mod.enviarGravacao(g, {
        conversaId: props.conversaId,
        eu: perfil?.id ?? '',
        enviar: props.enviar,
        aoCurto: () =>
          notificar({
            titulo: 'Áudio curto demais',
            descricao:
              'Segure o microfone para gravar (ou toque nele uma vez para gravar sem segurar).',
            tom: 'atencao',
          }),
      })
    } finally {
      encerrar()
    }
  }

  // --- gestos (dedo e caneta); o mouse usa o clique
  function aoApertar(e: EventoPonteiro<HTMLButtonElement>) {
    if (props.desabilitado || e.pointerType === 'mouse' || modo !== 'inativo') return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      /* ponteiro já solto */
    }
    gesto.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      id: e.pointerId,
      solto: false,
    }
    setDeslize({ dx: 0, dy: 0 })
    setModo('segurando')
    void comecar('segurando').then((g) => {
      // soltou antes de o microfone ligar: foi um toque — fica travado
      if (g && gesto.current?.solto) {
        gesto.current = null
        setModo('travado')
      }
    })
  }
  function aoMover(e: EventoPonteiro<HTMLButtonElement>) {
    const g = gesto.current
    if (!g || e.pointerId !== g.id || modoRef.current !== 'segurando') return
    const dx = Math.min(0, e.clientX - g.x)
    const dy = Math.min(0, e.clientY - g.y)
    setDeslize({ dx, dy })
    if (dx < -LIMIAR_CANCELAR) {
      gesto.current = null
      descartar()
    } else if (dy < -LIMIAR_TRAVAR) {
      gesto.current = null
      setDeslize({ dx: 0, dy: 0 })
      setModo('travado')
    }
  }
  function aoSoltar(e: EventoPonteiro<HTMLButtonElement>) {
    const g = gesto.current
    if (!g || e.pointerId !== g.id) return
    const toque =
      performance.now() - g.t < TOQUE_MS && Math.abs(deslize.dx) < 10 && Math.abs(deslize.dy) < 10
    if (
      !atual.current ||
      atual.current.estado === 'parado' ||
      atual.current.estado === 'preparando'
    ) {
      // o microfone ainda está ligando: decide quando ligar
      g.solto = true
      return
    }
    gesto.current = null
    setDeslize({ dx: 0, dy: 0 })
    if (toque) {
      setModo('travado')
      return
    }
    // soltou segurando: envia direto, sem ouvir (como o dono pediu)
    void enviarGravado(atual.current)
  }
  function aoCancelarPonteiro() {
    // o navegador tomou o gesto (rolagem): não perde nada — fica travado
    if (gesto.current && atual.current) {
      gesto.current = null
      setDeslize({ dx: 0, dy: 0 })
      setModo('travado')
    }
  }

  const gravando = modo !== 'inativo'
  return (
    <>
      <button
        type="button"
        disabled={props.desabilitado}
        aria-label={gravando ? 'Gravando áudio' : 'Gravar áudio'}
        title="Gravar áudio: clique (ou segure no celular)"
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelarPonteiro}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') void carregarGravacao()
        }}
        onFocus={() => void carregarGravacao()}
        onClick={(e) => {
          // o clique do mouse e o teclado (Enter/Espaço); o dedo já tratou no apertar
          if (gesto.current || modo !== 'inativo') return
          if (
            (e.nativeEvent as PointerEvent).pointerType &&
            (e.nativeEvent as PointerEvent).pointerType !== 'mouse'
          )
            return
          void comecar('travado')
        }}
        onContextMenu={(e) => e.preventDefault()}
        style={{ touchAction: 'none' }}
        className={cn(
          'relative z-20 inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm select-none',
          modo === 'segurando'
            ? 'scale-125 bg-danificado-forte text-white shadow-lg'
            : 'bg-superficie-inversa text-texto-inverso hover:opacity-90',
          gravando && modo === 'travado' && 'invisible',
        )}
      >
        <Mic aria-hidden className="size-5" />
      </button>
      {gravando && modulo && (
        <modulo.PainelGravacao
          gravador={gravador}
          modo={modo}
          deslize={deslize}
          avisar={props.avisar}
          aoDescartar={descartar}
          aoEnviar={() => atual.current && void enviarGravado(atual.current)}
        />
      )}
      {erro && (
        <Suspense fallback={null}>
          <AvisoMicrofone
            motivo={erro.motivo}
            mensagem={erro.mensagem}
            aoFechar={() => setErro(null)}
          />
        </Suspense>
      )}
    </>
  )
}
