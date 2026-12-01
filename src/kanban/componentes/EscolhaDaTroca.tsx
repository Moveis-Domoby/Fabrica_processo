import { CheckCircle2, Circle, User } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { EscolhaDoTiny } from '@/logistica/api'
import { EXPLICACAO_TINY_DESLIGADO, NOME_DA_SITUACAO, ROTULO_VOLTAR } from '@/logistica/voltaPcp'
import { kn, resumoDaTroca } from '../troca'
import type { PecaDaTroca } from '../troca'

/**
 * SESSAO-59: as peças do outro pedido que podem trocar (uma por linha: k/n,
 * setor · etapa, quem está nela), o resumo de quem fica com qual e — quando o
 * pedido que fica com a peça não pronta está adiantado no Tiny — as mesmas três
 * saídas da janela de liberar peça. Usada pela janela da troca e pela de
 * liberar peça (a oferta no lugar do erro).
 */
export function EscolhaDaTroca({
  origem,
  candidatas,
  escolhida,
  aoEscolher,
  entregaDestino,
  escolhaTiny,
  aoEscolherTiny,
  tinyLigado = true,
}: {
  origem: PecaDaTroca
  candidatas: PecaDaTroca[]
  escolhida: number | null
  aoEscolher: (pecaId: number) => void
  entregaDestino?: string | null
  escolhaTiny: EscolhaDoTiny | null
  aoEscolherTiny: (e: EscolhaDoTiny) => void
  tinyLigado?: boolean
}) {
  const peca = candidatas.find((c) => c.peca_id === escolhida) ?? null
  const tiny = peca?.tiny ?? []
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-texto">
          {candidatas.length === 1
            ? 'A peça do outro pedido'
            : `Com qual delas? (${candidatas.length} peças desse móvel)`}
        </legend>
        <ul className="flex flex-col gap-2">
          {candidatas.map((c) => {
            const marcada = c.peca_id === escolhida
            return (
              <li key={c.peca_id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  onClick={() => aoEscolher(c.peca_id)}
                  className={cn(
                    'flex min-h-toque-lg w-full items-start gap-3 rounded-dm-lg border px-3 py-2 text-left text-sm transition-colors',
                    marcada
                      ? 'border-acao-ativa bg-superficie-sutil ring-2 ring-acao-ativa'
                      : 'border-borda bg-superficie hover:bg-superficie-sutil',
                  )}
                >
                  {marcada ? (
                    <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-perfeito-forte" />
                  ) : (
                    <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-texto-fraco" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-texto">
                      <span className="font-semibold tabular-nums">{kn(c)}</span>
                      {' · '}
                      {c.onde || 'Produção'}
                      {c.pronta ? ' (pronta)' : ''}
                    </span>
                    {c.executor && (
                      <span className="inline-flex items-center gap-1 text-xs text-texto-suave">
                        <User aria-hidden className="size-3.5 shrink-0" />
                        {c.pausado ? `${c.executor} (pausado)` : `${c.executor} está nela`}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </fieldset>

      {peca && (
        <div className="flex flex-col gap-1 rounded-dm border border-info-borda bg-info-fundo px-3 py-2 text-sm text-info-texto">
          {resumoDaTroca(origem, peca, entregaDestino).map((linha) => (
            <p key={linha}>{linha}</p>
          ))}
          <p className="text-xs">Nada mais muda: cada peça continua onde está, com quem está nela.</p>
        </div>
      )}

      {peca && tiny.length > 0 && (
        <fieldset className="flex flex-col gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-3">
          <legend className="px-1 text-sm font-medium text-atencao-texto">
            {tiny
              .map((t) => `No Tiny, o pedido ${t.numero} está como ${t.situacao ?? 'adiantado'}`)
              .join(' · ')}
          </legend>
          <p className="text-xs text-atencao-texto">
            {tiny.length === 1 ? `O ${tiny[0].numero}` : 'Eles'} fica
            {tiny.length === 1 ? '' : 'm'} com uma peça que ainda não está pronta. O que fazer com a
            situação no Tiny?
          </p>
          <div className="flex flex-col gap-2">
            {(['aberto', 'preparando_envio', 'deixar'] as const).map((opcao) => {
              const desligada = opcao !== 'deixar' && !tinyLigado
              return (
                <button
                  key={opcao}
                  type="button"
                  aria-pressed={escolhaTiny === opcao}
                  disabled={desligada}
                  onClick={() => aoEscolherTiny(opcao)}
                  className={cn(
                    'min-h-toque-lg rounded-dm-lg border px-3 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                    escolhaTiny === opcao
                      ? 'border-acao-ativa bg-acao text-acao-texto ring-2 ring-acao-ativa'
                      : 'border-borda bg-superficie text-texto hover:bg-superficie-sutil',
                  )}
                >
                  {opcao === 'deixar' ? 'Deixar como está' : ROTULO_VOLTAR[opcao]}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-atencao-texto">
            {escolhaTiny === 'deixar'
              ? 'A situação no Tiny fica como está — mude lá quando for a hora.'
              : escolhaTiny
                ? `A plataforma pede ao Tiny a situação ${NOME_DA_SITUACAO[escolhaTiny]}, no mesmo toque da troca.`
                : 'Escolha uma das três para trocar.'}
          </p>
          {!tinyLigado && <p className="text-xs text-atencao-texto">{EXPLICACAO_TINY_DESLIGADO}</p>}
        </fieldset>
      )}
    </div>
  )
}

