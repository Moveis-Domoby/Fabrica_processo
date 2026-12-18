import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarX2, Check, Gauge, RotateCcw } from 'lucide-react'
import { Botao, Campo, Interruptor, Selecao, useNotificacao } from '@/componentes/ui'
import { abrirCapacidade, fecharSaida, oQueFechou, reabrirSaida, salvarCapacidade, salvarValidadeDaReserva } from '@/admin/capacidade'
import type { CaminhaoCapacidade, TelaCapacidade } from '@/admin/capacidade'
import { usePermissao } from '@/permissoes/usePermissao'
import { diaCurto } from '@/comercial/vagas/api'

const CHAVE = ['caminhoes', 'capacidade'] as const

/**
 * SESSAO-82d · O quadro "Modo média ativo": enquanto nenhum caminhão está liberado para
 * os vendedores, o limite do dia no Painel do vendedor é a média de móveis que saiu por
 * dia nos últimos 60 dias (segunda a sexta e sábado à parte). Liberar um caminhão aqui
 * embaixo volta ao modo por caminhão.
 */
function QuadroModoMedia({ m }: { m: NonNullable<TelaCapacidade['media']> }) {
  const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`
  if (!m.ativo) {
    return (
      <p className="flex items-start gap-2 rounded-dm border border-borda bg-superficie p-3 text-sm text-texto-suave">
        <Gauge className="mt-0.5 size-4 shrink-0" aria-hidden />
        Modo por caminhão: o Painel do vendedor usa o limite e as saídas dos caminhões liberados. Desligando todos, volta o limite pela média de
        móveis (hoje: {m.semana} de segunda a sexta, {m.sabado} no sábado).
      </p>
    )
  }
  return (
    <section className="flex flex-col gap-2 rounded-dm border border-info-forte bg-info-fundo p-3 text-sm text-info-texto" aria-label="Modo média ativo">
      <h2 className="flex items-center gap-2 font-semibold">
        <Gauge className="size-4" aria-hidden />
        Modo média ativo
      </h2>
      <p>
        Nenhum caminhão está liberado para os vendedores. O limite do dia é a média de móveis que saíram por dia nos últimos 60 dias, de
        todos os caminhões:
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <li className="rounded-dm bg-superficie p-2 text-texto">
          <span className="block text-xs text-texto-suave">Segunda a sexta</span>
          <span className="text-lg font-semibold tabular-nums">{m.semana} móveis por dia</span>
          <span className="block text-xs text-texto-suave">média de {dias(m.dias_semana)} com entrega</span>
        </li>
        <li className="rounded-dm bg-superficie p-2 text-texto">
          <span className="block text-xs text-texto-suave">Sábado</span>
          <span className="text-lg font-semibold tabular-nums">{m.sabado} móveis por dia</span>
          <span className="block text-xs text-texto-suave">média de {dias(m.dias_sabado)} com entrega</span>
        </li>
      </ul>
      <p className="text-xs">Domingo não tem saída. Para tirar um dia inteiro (feriado), use "Fechar o dia inteiro" abaixo.</p>
    </section>
  )
}

/** SESSAO-82b: por quantas horas a reserva aprovada vale sem pedido ligado (ajuste geral). */
function ValidadeDaReserva({ horas }: { horas: number }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const [valor, setValor] = useState(String(horas))
  const salvar = useMutation({
    mutationFn: () => salvarValidadeDaReserva(Number(valor)),
    onSuccess: async () => {
      notificar({ titulo: 'Validade salva', tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: CHAVE })
    },
    onError: (e) => notificar({ titulo: 'Não deu para salvar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  const n = Number(valor)
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold text-texto">A reserva dos vendedores</h2>
      <p className="text-sm text-texto-suave">
        Depois de aprovado, o pedido de vaga vira reserva. Sem pedido do Tiny ligado, ela vale por estas horas; com o pedido ligado, vale
        até o dia da entrega.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-40">
          <Campo rotulo="Validade (horas)" inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value.replace(/D/g, '').slice(0, 3))} />
        </div>
        <Botao
          variante="secundaria"
          className="min-h-11"
          icone={<Check />}
          carregando={salvar.isPending}
          disabled={!(n >= 1 && n <= 720) || n === horas}
          onClick={() => salvar.mutate()}
        >
          Salvar
        </Botao>
      </div>
    </section>
  )
}

function LinhaCaminhao({ c, unidade }: { c: CaminhaoCapacidade; unidade: string }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const [limite, setLimite] = useState(c.limite != null ? String(Number(c.limite)) : '')
  const [semana, setSemana] = useState(String(c.saidas_semana ?? ''))
  const [sabado, setSabado] = useState(String(c.saidas_sabado ?? ''))
  const [visivel, setVisivel] = useState(c.visivel)
  const salvar = useMutation({
    mutationFn: () =>
      salvarCapacidade({
        id: c.id,
        limite: limite ? Number(limite) : null,
        saidasSemana: Number(semana || 0),
        saidasSabado: Number(sabado || 0),
        visivel,
      }),
    onSuccess: async () => {
      notificar({ titulo: `Capacidade de ${c.nome} salva`, tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: CHAVE })
    },
    onError: (e) => notificar({ titulo: 'Não deu para salvar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  const so = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max)
  const faltaParaAparecer = visivel && (!limite || (!Number(semana) && !Number(sabado)))
  return (
    <li className="flex flex-col gap-3 rounded-dm border border-borda p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-texto">
          {c.nome}
          {c.placa ? <span className="font-normal text-texto-suave"> · {c.placa}</span> : null}
        </span>
        <Interruptor rotulo="Aparece para os vendedores" ligado={visivel} aoMudar={setVisivel} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Campo
          rotulo={`Limite por saída (${unidade})`}
          inputMode="numeric"
          placeholder="Não definido"
          value={limite}
          onChange={(e) => setLimite(so(e.target.value, 4))}
        />
        <Campo rotulo="Saídas por dia (segunda a sexta)" inputMode="numeric" placeholder="0" value={semana} onChange={(e) => setSemana(so(e.target.value, 2))} />
        <Campo rotulo="Saídas no sábado" inputMode="numeric" placeholder="0" value={sabado} onChange={(e) => setSabado(so(e.target.value, 2))} />
      </div>
      {faltaParaAparecer && (
        <p className="text-xs text-atencao-texto">Para aparecer, o caminhão precisa do limite e de pelo menos uma saída.</p>
      )}
      <Botao className="min-h-11 self-start" icone={<Check />} carregando={salvar.isPending} onClick={() => salvar.mutate()}>
        Salvar
      </Botao>
    </li>
  )
}

/**
 * SESSAO-82 · Configurações › Caminhões › Capacidade e vagas: o que os vendedores
 * veem no Painel do vendedor. Nada nasce preenchido: o caminhão sem limite ou
 * desligado não aparece para eles. Fechar um dia ou uma saída (feriado, oficina)
 * tira a vaga, com o motivo.
 */
export function CapacidadeVagas() {
  const { pode } = usePermissao()
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const tela = useQuery({ queryKey: CHAVE, queryFn: abrirCapacidade })
  const emMedia = tela.data?.media?.ativo ?? false
  const [dia, setDia] = useState('')
  const [caminhao, setCaminhao] = useState('')
  const [rota, setRota] = useState('')
  const [motivo, setMotivo] = useState('')
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })

  const fechar = useMutation({
    // SESSAO-82d: no modo média, sempre o dia inteiro (sem caminhão)
    mutationFn: () =>
      fecharSaida({
        dia,
        caminhaoId: !emMedia && caminhao ? Number(caminhao) : null,
        rota: !emMedia && caminhao && rota ? Number(rota) : null,
        motivo,
      }),
    onSuccess: async () => {
      notificar({ titulo: 'Fechado para os vendedores', tom: 'perfeito' })
      setMotivo('')
      await cliente.invalidateQueries({ queryKey: CHAVE })
    },
    onError: (e) => notificar({ titulo: 'Não deu para fechar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  const reabrir = useMutation({
    mutationFn: reabrirSaida,
    onSuccess: async () => {
      notificar({ titulo: 'Reaberto', tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: CHAVE })
    },
    onError: (e) => notificar({ titulo: 'Não deu para reabrir', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })

  if (!pode('rotas.capacidade.definir')) return null
  if (tela.isPending) return <p className="text-sm text-texto-suave">Carregando…</p>
  if (tela.isError)
    return (
      <p className="text-sm text-danificado-texto" role="alert">
        {tela.error instanceof Error ? tela.error.message : 'Não deu para abrir.'}
      </p>
    )
  const t = tela.data
  const escolhido = t.caminhoes.find((c) => String(c.id) === caminhao)
  const saidas = Math.max(escolhido?.saidas_semana ?? 0, escolhido?.saidas_sabado ?? 0, 1)

  const modoMedia = t.media?.ativo ?? false

  return (
    <div className="flex flex-col gap-6">
      {t.media && <QuadroModoMedia m={t.media} />}
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold text-texto">Os caminhões para os vendedores</h2>
        <p className="text-sm text-texto-suave">
          O limite vale para cada saída. Domingo não tem saída. O caminhão desligado, sem limite ou sem saídas não aparece no Painel do
          vendedor.
        </p>
        <ul className="flex flex-col gap-3">
          {t.caminhoes.map((c) => (
            <LinhaCaminhao key={c.id} c={c} unidade={t.unidade} />
          ))}
        </ul>
      </section>

      <ValidadeDaReserva key={t.validade_horas ?? 48} horas={t.validade_horas ?? 48} />

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold text-texto">{modoMedia ? 'Fechar o dia inteiro' : 'Fechar um dia ou uma saída'}</h2>
        {modoMedia && (
          <p className="text-sm text-texto-suave">
            No modo média vale o dia inteiro (todos os caminhões): o dia aparece "Sem saída" para os vendedores, com o motivo. Pense em
            25/12 e 01/01.
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Campo rotulo="Dia" type="date" min={hoje} value={dia} onChange={(e) => setDia(e.target.value)} />
          {!modoMedia && (
            <>
              <Selecao
                rotulo="Caminhão"
                opcoes={[{ valor: 'todos', rotulo: 'Todos os caminhões' }, ...t.caminhoes.map((c) => ({ valor: String(c.id), rotulo: c.nome }))]}
                valor={caminhao || 'todos'}
                aoMudar={(v) => {
                  setCaminhao(v === 'todos' ? '' : v)
                  setRota('')
                }}
              />
              <Selecao
                rotulo="Saída"
                desabilitado={!caminhao}
                opcoes={[{ valor: 'dia', rotulo: 'O dia inteiro' }, ...Array.from({ length: saidas }, (_, i) => ({ valor: String(i + 1), rotulo: `Saída ${i + 1}` }))]}
                valor={rota || 'dia'}
                aoMudar={(v) => setRota(v === 'dia' ? '' : v)}
              />
            </>
          )}
          <Campo rotulo="Motivo" placeholder="Feriado, caminhão na oficina…" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
        <Botao
          variante="secundaria"
          className="min-h-11 self-start"
          icone={<CalendarX2 />}
          carregando={fechar.isPending}
          disabled={!dia || motivo.trim().length < 2}
          onClick={() => fechar.mutate()}
        >
          {modoMedia ? 'Fechar o dia inteiro' : 'Fechar para os vendedores'}
        </Botao>
        {t.fechadas.length > 0 && (
          <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
            {t.fechadas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-semibold capitalize text-texto">{diaCurto(f.dia)}</span> · {oQueFechou(f)} ·{' '}
                  <span className="text-texto-suave">{f.motivo}</span>
                </span>
                <Botao variante="fantasma" tamanho="sm" className="min-h-11" icone={<RotateCcw />} onClick={() => reabrir.mutate(f.id)}>
                  Reabrir
                </Botao>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
