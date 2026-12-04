import { Suspense, lazy, useState } from 'react'
import { Circle, Loader2, Square } from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useRecursosChat } from '../../recursos'
import { useChamadas } from '../contexto'
import type { PropsBotaoGravar } from '../encaixeGravacao'
import { algumaCameraLigada, useGravacaoDaChamada, useMeuGravador } from './estado'
import { cronometroGravacao, porqueNaoGrava } from './regras'
import { useRelogioDaTela } from './useRelogioDaTela'

/**
 * O botão "● Gravar" na barra da chamada (SESSAO-64). Leve: entra no pedaço
 * da tela da chamada; a janela "Gravar esta chamada?" e o gravador baixam só
 * no toque. Sem jeito de gravar aqui (navegador sem gravador, ninguém mais na
 * chamada, alguém já gravando), o botão aparece DESABILITADO e o toque explica
 * o porquê — nada de botão que não faz nada.
 */
const JanelaGravar = lazy(() => import('./JanelaGravar'))

export function BotaoGravar({ sala, chamadaId }: PropsBotaoGravar) {
  const ch = useChamadas()
  const notificar = useNotificacao()
  const meu = useMeuGravador()
  const outra = useGravacaoDaChamada(chamadaId)
  const [janela, setJanela] = useState(false)
  // SESSAO-72 (o dono, 04/12): grava VÍDEO se alguma câmera estiver ligada na
  // hora de gravar — mesmo numa chamada que começou de voz (a tela da chamada
  // redesenha este botão a cada câmera que liga ou desliga)
  const video = algumaCameraLigada(sala)
  const souEu = meu.chamadaId === chamadaId && meu.fase !== 'ocioso'
  const agora = useRelogioDaTela(souEu && meu.fase === 'gravando')
  // SESSAO-68 (o dono, 02/12): a chave "Gravação" de Configurações → Chat
  // desligada = nenhum botão (a gravação que já está em curso continua até parar)
  const recursos = useRecursosChat()

  const avisar = (titulo: string) => notificar({ titulo, tom: 'atencao' })

  let motivo: string | null = null
  if (!souEu) {
    motivo =
      porqueNaoGrava(video) ??
      (meu.fase !== 'ocioso' ? 'Você já está gravando outra chamada.' : null) ??
      (outra && outra.por !== ch?.eu ? `${outra.porNome} já está gravando esta chamada.` : null) ??
      (ch?.chamada?.situacao !== 'em_andamento'
        ? 'Espere alguém entrar na chamada para gravar.'
        : null)
  }

  const tocar = () => {
    if (motivo) return avisar(motivo)
    if (souEu) {
      if (meu.fase === 'gravando') void import('./gravador').then((g) => g.pararGravacao())
      return
    }
    setJanela(true)
  }

  if (!recursos.gravacao && !souEu) return null

  const gravando = souEu && meu.fase === 'gravando'
  const ocupado = souEu && (meu.fase === 'abrindo' || meu.fase === 'terminando')
  const rotulo = gravando
    ? 'Parar gravação'
    : meu.fase === 'abrindo' && souEu
      ? 'Iniciando a gravação'
      : meu.fase === 'terminando' && souEu
        ? 'Terminando de enviar a gravação'
        : motivo
          ? `Gravar (indisponível: ${motivo})`
          : 'Gravar esta chamada'
  const legenda =
    gravando && meu.inicio
      ? cronometroGravacao(agora - meu.inicio)
      : souEu && meu.fase === 'abrindo'
        ? 'Iniciando'
        : ocupado
          ? 'Enviando'
          : 'Gravar'

  return (
    <span className="flex w-16 flex-col items-center gap-1">
      <button
        type="button"
        aria-label={rotulo}
        title={rotulo}
        aria-disabled={!!motivo || ocupado || undefined}
        aria-pressed={gravando || undefined}
        onClick={tocar}
        className={cn(
          'inline-flex size-14 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
          gravando
            ? 'bg-danificado-forte text-white hover:brightness-110'
            : 'bg-grafite-800 text-white hover:bg-grafite-700',
          (motivo || ocupado) && 'opacity-50',
        )}
      >
        {ocupado ? (
          <Loader2 aria-hidden className="size-6 animate-spin" />
        ) : gravando ? (
          <Square aria-hidden className="size-5 fill-current" />
        ) : (
          <Circle aria-hidden className="size-6 fill-danificado-forte text-danificado-forte" />
        )}
      </button>
      <span aria-hidden className="text-center text-xs text-grafite-200 tabular-nums">
        {legenda}
      </span>
      {janela && (
        <Suspense fallback={null}>
          <JanelaGravar
            sala={sala}
            chamadaId={chamadaId}
            video={video}
            aoFechar={() => setJanela(false)}
          />
        </Suspense>
      )}
    </span>
  )
}
