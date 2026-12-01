import { useNavigate } from 'react-router'
import { LocateFixed, Loader2, Pause, Play, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { AvatarChat } from '../componentes/AvatarChat'
import { duracaoCurta } from '../mensagem/previa'
import { bolhaNaTela, continuar, fechar, pausar, trocarVelocidade, useReprodutor } from './reprodutor'

/**
 * O MINI REPRODUTOR (SESSAO-61 — pedaço próprio): o áudio continua tocando
 * ao trocar de tela; esta faixa discreta aparece quando a bolha do áudio não
 * está mais à vista — pausar, velocidade, ir para a mensagem e fechar.
 */
export default function MiniReprodutor() {
  const r = useReprodutor()
  const navegar = useNavigate()
  const f = r.faixa
  if (!f || bolhaNaTela(f.mensagemId)) return null
  const progresso = Math.min(1, r.posicao / Math.max(0.1, f.duracao_s))
  const botao = 'toque-seguro inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-white/15'
  return (
    <div
      role="region"
      aria-label="Áudio tocando"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-2 z-[45] flex w-[min(24rem,calc(100vw-6rem))] flex-col overflow-hidden rounded-full bg-superficie-inversa text-texto-inverso shadow-xl"
    >
      <div className="flex items-center gap-1 py-1 pr-1 pl-1.5">
        <span className="hidden sm:inline-flex">
          <AvatarChat nome={f.autorNome} foto={f.autorFoto} tamanho="sm" />
        </span>
        <button
          type="button"
          className={botao}
          aria-label={r.tocando ? 'Pausar o áudio' : 'Continuar o áudio'}
          onClick={() => (r.tocando ? pausar() : continuar())}
        >
          {r.carregando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : r.tocando ? <Pause aria-hidden className="size-5 fill-current" /> : <Play aria-hidden className="size-5 fill-current" />}
        </button>
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-sm font-semibold">{f.autorNome}</p>
          <p className="text-xs whitespace-nowrap tabular-nums opacity-80">
            {duracaoCurta(r.posicao)} / {duracaoCurta(f.duracao_s)}
          </p>
        </div>
        <button
          type="button"
          className={cn(botao, 'w-11 text-sm font-semibold')}
          aria-label={`Velocidade ${String(r.velocidade).replace('.', ',')} vezes — tocar para trocar`}
          onClick={() => trocarVelocidade()}
        >
          {String(r.velocidade).replace('.', ',')}×
        </button>
        <button
          type="button"
          className={botao}
          aria-label="Ir para a mensagem do áudio"
          onClick={() => void navegar(`/inicio/chat?c=${f.conversaId}&m=${f.mensagemId}`)}
        >
          <LocateFixed aria-hidden className="size-5" />
        </button>
        <button type="button" className={botao} aria-label="Fechar o áudio" onClick={fechar}>
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <span aria-hidden className="h-0.5 bg-acao" style={{ width: `${progresso * 100}%` }} />
    </div>
  )
}
