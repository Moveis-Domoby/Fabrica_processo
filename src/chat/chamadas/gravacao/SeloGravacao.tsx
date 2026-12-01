import { useCallback } from 'react'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useChamadas } from '../contexto'
import type { PropsSeloGravacao } from '../encaixeGravacao'
import { useGravacaoDaChamada, useMeuGravador, useOuvirGravacoes } from './estado'
import type { GravacaoAtiva } from './estado'
import { cronometroGravacao, tamanhoLegivel } from './regras'
import { useRelogioDaTela } from './useRelogioDaTela'

/**
 * O selo vermelho "● Gravando · Fulano" (SESSAO-64) — no alto da chamada,
 * para TODOS (quem entra depois também vê). Quem grava vê o cronômetro e o
 * andamento do envio ("enviado 120 MB"); depois de parar, "Terminando de
 * enviar…". Também é quem LIGA os ouvidos (canal pessoal + sala) e dá o aviso
 * de começou/parou para os outros — um selo montado por vez (tela cheia OU
 * janelinha), então o aviso sai uma vez só.
 */
export function SeloGravacao({ sala, chamadaId, compacto = false }: PropsSeloGravacao) {
  const ch = useChamadas()
  const eu = ch?.eu ?? ''
  const notificar = useNotificacao()
  const meu = useMeuGravador()
  const ativa = useGravacaoDaChamada(chamadaId)

  const aoMudar = useCallback(
    (mudou: 'comecou' | 'parou', g: GravacaoAtiva) => {
      if (g.por === eu) return // quem grava recebe os avisos do próprio gravador
      notificar({
        titulo:
          mudou === 'comecou'
            ? `${g.porNome} começou a gravar a chamada.`
            : `${g.porNome} parou de gravar a chamada.`,
        tom: 'informativo',
      })
    },
    [eu, notificar],
  )
  useOuvirGravacoes(sala, chamadaId, eu, aoMudar)

  const souEu = meu.chamadaId === chamadaId && meu.fase !== 'ocioso'
  const agora = useRelogioDaTela(souEu && meu.fase === 'gravando')

  let texto: string | null = null
  let detalhe: string | null = null
  if (souEu && meu.fase === 'abrindo') texto = 'Iniciando a gravação…'
  else if (souEu && meu.fase === 'gravando') {
    texto = 'Gravando · você'
    detalhe = `${meu.inicio ? cronometroGravacao(agora - meu.inicio) : ''} · ${tamanhoLegivel(meu.gravado)} · enviado ${tamanhoLegivel(meu.enviado)}`
  } else if (souEu && meu.fase === 'terminando') {
    texto = 'Terminando de enviar…'
    detalhe = `${tamanhoLegivel(meu.enviado)} de ${tamanhoLegivel(meu.gravado)}`
  } else if (ativa) texto = `Gravando · ${ativa.por === eu ? 'você' : ativa.porNome}`
  if (!texto) return null
  // na janelinha só cabe o essencial (quem grava aparece na tela cheia)
  if (compacto)
    texto =
      souEu && meu.fase === 'terminando'
        ? 'Enviando…'
        : souEu && meu.fase === 'abrindo'
          ? 'Iniciando…'
          : 'Gravando'

  const vermelho = !(souEu && meu.fase !== 'gravando')
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full font-semibold',
        compacto ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        vermelho ? 'bg-danificado-forte text-white' : 'bg-grafite-800 text-grafite-100',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'shrink-0 rounded-full bg-white',
          compacto ? 'size-2' : 'size-2.5',
          vermelho && 'animate-pulse',
        )}
      />
      <span className="truncate">{texto}</span>
      {detalhe && !compacto && (
        <span className="shrink-0 font-normal tabular-nums opacity-90">{detalhe}</span>
      )}
    </p>
  )
}
