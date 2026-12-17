import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Hand, Minus, Plus, Route, Search, Send, Sparkles, Trash2, X } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { acharPontoDoEndereco, chaveDoGesto } from '@/rotas/api'
import { FABRICA } from '@/rotas/rotaRuas'
import { usePermissao } from '@/permissoes/usePermissao'
import { buscarMoveis, calcularAcrescimo, comUnidade, diaCurto, marcarMeuGesto, nomeDaSaida, pedirVaga, pinoPronto, saidaOuDia, simular } from './api'
import type { Acrescimo, MovelDaVaga, MovelDoCatalogo, OpcaoSimulada } from './api'

const MapaPino = lazy(() => import('@/rotas/MapaPinoParada'))

interface ItemSimulado {
  chave: string
  nome: string
  /** a carga de UMA unidade (do catálogo, ou digitada para o móvel fora dele) */
  carga: number
  quantidade: number
  tinyId: number | null
}

/** Espera a pessoa parar de digitar (não é relógio buscando dado: só junta as letras). */
function useDigitado(valor: string, ms = 350): string {
  const [v, setV] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return v
}

function BuscaDeMoveis({ aoEscolher }: { aoEscolher: (m: MovelDoCatalogo) => void }) {
  const [texto, setTexto] = useState('')
  const busca = useDigitado(texto)
  const [paginas, setPaginas] = useState<MovelDoCatalogo[][]>([])
  const primeira = useQuery({
    queryKey: ['vagas', 'moveis', busca],
    queryFn: () => buscarMoveis(busca, null),
    enabled: busca.trim().length >= 2,
  })
  useEffect(() => setPaginas([]), [busca])
  const mais = useMutation({
    mutationFn: () => {
      const todas = [...(primeira.data?.itens ?? []), ...paginas.flat()]
      const ultimo = todas[todas.length - 1]
      return buscarMoveis(busca, ultimo ? { nome: ultimo.nome, id: ultimo.tiny_id } : null)
    },
    onSuccess: (r) => setPaginas((p) => [...p, r.itens]),
  })
  const itens = [...(primeira.data?.itens ?? []), ...paginas.flat()]
  const temMais = paginas.length > 0 ? (mais.data?.tem_mais ?? false) : (primeira.data?.tem_mais ?? false)
  return (
    <div className="flex flex-col gap-2">
      <Campo
        rotulo="Buscar o móvel no catálogo"
        prefixo={<Search />}
        placeholder="Digite parte do nome"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      {busca.trim().length >= 2 && (
        <ul className="max-h-56 overflow-y-auto rounded-dm border border-borda">
          {primeira.isPending && <li className="p-2 text-sm text-texto-suave">Buscando…</li>}
          {!primeira.isPending && itens.length === 0 && <li className="p-2 text-sm text-texto-suave">Nenhum móvel com esse nome.</li>}
          {itens.map((m) => (
            <li key={m.tiny_id}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-superficie-sutil"
                onClick={() => aoEscolher(m)}
              >
                <span className="text-texto">{m.nome}</span>
                <span className="shrink-0 tabular-nums text-texto-suave">{comUnidade(m.carga, primeira.data?.unidade ?? 'volumes')}</span>
              </button>
            </li>
          ))}
          {temMais && (
            <li>
              <Botao variante="fantasma" larguraTotal carregando={mais.isPending} onClick={() => mais.mutate()}>
                Ver mais
              </Botao>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

/** SESSAO-82b: o que "Pedir outra data" traz do pedido recusado (a simulação já preenchida). */
export interface SimulacaoInicial {
  anteriorId: number
  endereco: string
  bairro: string | null
  cidade: string | null
  latitude: number
  longitude: number
  moveis: MovelDaVaga[]
  valor: number
  cliente: string | null
  observacao: string | null
}

function OpcaoDaSimulacao({
  o,
  unidade,
  ponto,
  aoPedir,
}: {
  o: OpcaoSimulada
  unidade: string
  ponto: { latitude: number; longitude: number }
  /** SESSAO-82b: "Pedir esta vaga" (só para quem tem a permissão) */
  aoPedir: ((o: OpcaoSimulada, ruas: Acrescimo | null) => void) | null
}) {
  const ruas = useMutation<Acrescimo, Error>({
    mutationFn: () => calcularAcrescimo({ dia: o.dia, caminhaoId: o.caminhao_id!, rota: o.rota!, ...ponto }),
  })
  // SESSAO-82d · o modo média: a resposta é do DIA; a rota, se vier, é a melhor já programada
  const media = o.modo === 'media'
  const temRota = o.caminhao_id != null && o.rota != null
  return (
    <li className={cn('flex flex-col gap-1 rounded-dm border p-3', o.melhor ? 'border-acao bg-superficie-sutil' : 'border-borda')}>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold capitalize text-texto">
          {diaCurto(o.dia)}
          {media ? (temRota ? ` · na rota ${nomeDaSaida(o)}` : '') : ` · ${nomeDaSaida(o)}`}
        </span>
        {o.melhor && (
          <span className="inline-flex items-center gap-1 rounded-full bg-acao px-2 py-0.5 text-xs font-semibold text-acao-texto">
            <Sparkles className="size-3" aria-hidden /> Melhor opção
          </span>
        )}
      </span>
      <span className={cn('text-sm font-semibold', o.cabe ? 'text-perfeito-texto' : 'text-danificado-texto')}>
        {media
          ? o.cabe
            ? 'Cabe no dia'
            : `Passa da média do dia em ${comUnidade(o.passa_em, unidade)}`
          : o.cabe
            ? 'Cabe'
            : `Passa do limite em ${comUnidade(o.passa_em, unidade)}`}
        <span className="font-normal text-texto-suave tabular-nums">
          {' '}
          · ficaria com {comUnidade(o.depois, unidade)} de {comUnidade(o.limite, unidade)}
          {media ? ' no dia' : ''}
        </span>
      </span>
      {temRota && o.entre && (
        <span className="text-sm text-texto-suave">
          Posição {o.posicao} na rota, entre {o.entre[0]} e {o.entre[1]} · cerca de {Number(o.km_reta).toLocaleString('pt-BR')} km a mais
          em linha reta
        </span>
      )}
      {media && !temRota && <span className="text-sm text-texto-suave">Ainda não há rota programada neste dia.</span>}
      {!temRota ? null : ruas.data ? (
        <span className="text-sm tabular-nums text-texto">
          Pelas ruas: +{ruas.data.km_a_mais.toLocaleString('pt-BR')} km e +{ruas.data.min_a_mais} min (a rota vai de{' '}
          {ruas.data.km_sem.toLocaleString('pt-BR')} km para {ruas.data.km_com.toLocaleString('pt-BR')} km)
        </span>
      ) : (
        <Botao
          variante="secundaria"
          tamanho="sm"
          className="min-h-11 self-start"
          icone={<Route />}
          carregando={ruas.isPending}
          onClick={() => ruas.mutate()}
        >
          Ver km e minutos pelas ruas
        </Botao>
      )}
      {ruas.isError && (
        <span className="text-xs text-atencao-texto" role="status">
          {ruas.error.message}
        </span>
      )}
      {Number(o.aguardando ?? 0) > 0 && (
        <span className="text-xs text-texto-suave">
          {o.aguardando} {o.aguardando === 1 ? 'pedido de vaga aguardando' : 'pedidos de vaga aguardando'} a logística {media ? 'neste dia' : 'nesta saída'}
        </span>
      )}
      {aoPedir && (
        <Botao className="min-h-11 self-start" icone={<Send />} onClick={() => aoPedir(o, ruas.data ?? null)}>
          Pedir esta vaga
        </Botao>
      )}
    </li>
  )
}

/**
 * SESSAO-82 · "Simular um pedido": o endereço (a busca da Programação, com o pino),
 * os móveis (do catálogo ou de nome livre, com os volumes), o valor da venda e a
 * data desejada (ou "melhores datas"). A simulação NÃO GRAVA NADA.
 * SESSAO-82b: em cada saída, "Pedir esta vaga" manda para a logística avaliar
 * (aguardando: não segura vaga). "Simular" só libera depois que o endereço foi
 * achado ou o pino foi mexido (o pino parado na fábrica dá "0 km a mais").
 */
export function ModalSimular({
  aoFechar,
  inicial,
  modoMedia = false,
}: {
  aoFechar: () => void
  inicial?: SimulacaoInicial
  /** SESSAO-82d: o limite é do dia, em MÓVEIS (a carga mandada é a soma das quantidades) */
  modoMedia?: boolean
}) {
  const { pode, podeAlguma } = usePermissao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const podeSimular = podeAlguma('comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos')
  const podePedir = pode('comercial.painel_vendedor.pedir_vaga')
  const [endereco, setEndereco] = useState(inicial?.endereco ?? '')
  const [bairro, setBairro] = useState(inicial?.bairro ?? '')
  const [cidade, setCidade] = useState(inicial?.cidade ?? 'Natal')
  const [ponto, setPonto] = useState<{ latitude: number; longitude: number } | null>(
    inicial ? { latitude: inicial.latitude, longitude: inicial.longitude } : null,
  )
  // o pino só vale depois de achado pela busca ou mexido à mão (o da fábrica não é casa de ninguém)
  const [pinoAchado, setPinoAchado] = useState(!!inicial)
  const [pinoMexido, setPinoMexido] = useState(false)
  const [avisoEndereco, setAvisoEndereco] = useState('')
  const [itens, setItens] = useState<ItemSimulado[]>(
    (inicial?.moveis ?? []).map((m, i) => ({
      chave: `i${i}`,
      nome: m.nome,
      carga: Number(m.carga),
      quantidade: m.quantidade,
      tinyId: m.tiny_id,
    })),
  )
  const [livreNome, setLivreNome] = useState('')
  const [livreVolumes, setLivreVolumes] = useState('')
  const [valor, setValor] = useState(inicial ? String(inicial.valor).replace('.', ',') : '')
  const [cliente, setCliente] = useState(inicial?.cliente ?? '')
  const [observacao, setObservacao] = useState(inicial?.observacao ?? '')
  const [pedindo, setPedindo] = useState<{ o: OpcaoSimulada; ruas: Acrescimo | null; chave: string } | null>(null)
  const [quando, setQuando] = useState<'melhores' | 'dia'>('melhores')
  const [dia, setDia] = useState('')
  const [erro, setErro] = useState('')

  // SESSAO-82d: no modo média conta-se o MÓVEL (a quantidade), não o volume
  const carga = useMemo(
    () => itens.reduce((s, i) => s + (modoMedia ? i.quantidade : i.carga * i.quantidade), 0),
    [itens, modoMedia],
  )
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })

  const achar = useMutation({
    mutationFn: () => acharPontoDoEndereco(endereco),
    onSuccess: (r) => {
      if (!r) {
        setAvisoEndereco('Não achei esse endereço. Toque no mapa ou arraste o pino até a casa do cliente.')
        setPonto((p) => p ?? { latitude: FABRICA.latitude, longitude: FABRICA.longitude })
        return
      }
      setPonto({ latitude: r.latitude, longitude: r.longitude })
      setPinoAchado(true)
      setAvisoEndereco(
        r.aproximado ? 'Achei só o bairro ou a cidade: arraste o pino até a casa do cliente.' : 'Confira o pino e arraste se precisar.',
      )
    },
    onError: () => {
      // a busca fora do ar: o mapa abre na fábrica para marcar a casa à mão
      setPonto((p) => p ?? { latitude: FABRICA.latitude, longitude: FABRICA.longitude })
      setAvisoEndereco('A busca de endereço não respondeu. Toque no mapa ou arraste o pino até a casa do cliente.')
    },
  })

  const simulacao = useMutation({
    mutationFn: () => simular({ latitude: ponto!.latitude, longitude: ponto!.longitude, carga, dia: quando === 'dia' ? dia : null }),
  })

  const pinoOk = !!ponto && pinoPronto({ achado: pinoAchado, mexido: pinoMexido })

  const pedido = useMutation({
    mutationFn: (p: { o: OpcaoSimulada; ruas: Acrescimo | null; chave: string }) => {
      marcarMeuGesto()
      return pedirVaga({
        chave: p.chave,
        dia: p.o.dia,
        // SESSAO-82d: no modo média o pedido é só do dia (a logística escolhe o caminhão e a saída)
        caminhaoId: p.o.modo === 'media' ? null : p.o.caminhao_id,
        rota: p.o.modo === 'media' ? null : p.o.rota,
        latitude: ponto!.latitude,
        longitude: ponto!.longitude,
        endereco: endereco.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        moveis: itens.map((i) => ({ tiny_id: i.tinyId, nome: i.nome, quantidade: i.quantidade, carga: i.carga })),
        valor: Number(valor.replace(/\./g, '').replace(',', '.')),
        cliente: cliente.trim() || null,
        observacao: observacao.trim() || null,
        kmMais: p.ruas ? p.ruas.km_a_mais : null,
        minMais: p.ruas ? p.ruas.min_a_mais : null,
        anteriorId: inicial?.anteriorId ?? null,
      })
    },
    onSuccess: () => {
      notificar({ tom: 'perfeito', titulo: 'Pedido de vaga enviado', descricao: 'A logística vai avaliar. Acompanhe em "Meus pedidos de vaga".' })
      // R2: relê só o calendário (o que está na tela); "Meus pedidos" e os dias ficam velhos
      // e só se buscam quando abrirem
      void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'painel'] })
      void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'minhas'], refetchType: 'none' })
      void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'dia'], refetchType: 'none' })
      setPedindo(null)
      aoFechar()
    },
  })

  function abrirPedido(o: OpcaoSimulada, ruas: Acrescimo | null) {
    setErro('')
    if (endereco.trim().length < 3) return setErro('Escreva o endereço do cliente (rua e número) para pedir a vaga.')
    if (bairro.trim().length < 2 || cidade.trim().length < 2) return setErro('Escreva o bairro e a cidade do cliente para pedir a vaga.')
    pedido.reset()
    setPedindo({ o, ruas, chave: chaveDoGesto() })
  }

  function aoSimular() {
    setErro('')
    if (!podeSimular) return setErro('Você não tem a permissão de ver o painel do vendedor.')
    if (!ponto) return setErro('Ache o endereço do cliente no mapa.')
    if (!pinoOk) return setErro('O pino ainda está na fábrica: arraste até a casa do cliente (ou ache o endereço).')
    if (itens.length === 0 || carga <= 0) return setErro('Escolha pelo menos um móvel.')
    if (!(Number(valor.replace(',', '.')) > 0)) return setErro('Informe o valor da venda.')
    if (quando === 'dia' && !dia) return setErro('Escolha a data desejada ou "Melhores datas".')
    simulacao.mutate()
  }

  const acrescentar = (m: MovelDoCatalogo) =>
    setItens((l) => {
      const ja = l.find((i) => i.tinyId === m.tiny_id)
      if (ja) return l.map((i) => (i === ja ? { ...i, quantidade: i.quantidade + 1 } : i))
      return [...l, { chave: `c${m.tiny_id}`, nome: m.nome, carga: Number(m.carga), quantidade: 1, tinyId: m.tiny_id }]
    })

  const unidade = simulacao.data?.unidade ?? (modoMedia ? 'moveis' : 'volumes')

  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo="Simular um pedido"
      descricao="Veja como o pedido ficaria na rota já montada. Nada é gravado e nenhum caminhão muda."
      tamanho="tela"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Fechar
          </Botao>
          <Botao icone={<Route />} carregando={simulacao.isPending} disabled={!pinoOk} onClick={aoSimular}>
            Simular
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-5 overflow-y-auto">
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold text-texto">1 · O endereço do cliente</h3>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Campo
                rotulo="Endereço"
                placeholder="Rua, número, bairro, cidade"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
              />
            </div>
            <Botao
              variante="secundaria"
              className="min-h-11"
              icone={<Search />}
              carregando={achar.isPending}
              disabled={endereco.trim().length < 3}
              onClick={() => achar.mutate()}
            >
              Achar no mapa
            </Botao>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Campo rotulo="Bairro" value={bairro} onChange={(e) => setBairro(e.target.value.slice(0, 120))} />
            <Campo rotulo="Cidade" value={cidade} onChange={(e) => setCidade(e.target.value.slice(0, 120))} />
          </div>
          {avisoEndereco && <p className="text-sm text-texto-suave">{avisoEndereco}</p>}
          {ponto && !pinoOk && (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-atencao-texto" role="status">
              <Hand className="size-4" aria-hidden />
              O pino está na fábrica. Arraste até a casa do cliente para liberar o "Simular".
            </p>
          )}
          {ponto && (
            <div className="h-56 overflow-hidden rounded-dm border border-borda">
              <Suspense fallback={<p className="p-2 text-sm text-texto-suave">Abrindo o mapa…</p>}>
                <MapaPino latitude={ponto.latitude} longitude={ponto.longitude} aoMover={(latitude, longitude) => {
                    setPonto({ latitude, longitude })
                    setPinoMexido(true)
                  }}
                />
              </Suspense>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-semibold text-texto">2 · Os móveis</h3>
          <BuscaDeMoveis aoEscolher={acrescentar} />
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Campo rotulo="Móvel fora do catálogo (opcional)" value={livreNome} onChange={(e) => setLivreNome(e.target.value)} />
            </div>
            <div className="w-28">
              <Campo rotulo="Volumes" inputMode="numeric" value={livreVolumes} onChange={(e) => setLivreVolumes(e.target.value.replace(/\D/g, '').slice(0, 3))} />
            </div>
            <Botao
              variante="secundaria"
              className="min-h-11"
              icone={<Plus />}
              disabled={!livreNome.trim() || !(Number(livreVolumes) > 0)}
              onClick={() => {
                setItens((l) => [...l, { chave: `l${Date.now()}`, nome: livreNome.trim(), carga: Number(livreVolumes), quantidade: 1, tinyId: null }])
                setLivreNome('')
                setLivreVolumes('')
              }}
            >
              Acrescentar
            </Botao>
          </div>
          {itens.length > 0 && (
            <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
              {itens.map((i) => (
                <li key={i.chave} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 text-texto">{i.nome}</span>
                  <span className="tabular-nums text-texto-suave">{comUnidade(modoMedia ? i.quantidade : i.carga * i.quantidade, unidade)}</span>
                  <span className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      className="toque-seguro inline-flex size-11 items-center justify-center rounded-dm border border-borda"
                      aria-label={`Menos um ${i.nome}`}
                      onClick={() => setItens((l) => l.map((x) => (x === i ? { ...x, quantidade: Math.max(1, x.quantidade - 1) } : x)))}
                    >
                      <Minus className="size-4" aria-hidden />
                    </button>
                    <span className="w-6 text-center tabular-nums">{i.quantidade}</span>
                    <button
                      type="button"
                      className="toque-seguro inline-flex size-11 items-center justify-center rounded-dm border border-borda"
                      aria-label={`Mais um ${i.nome}`}
                      onClick={() => setItens((l) => l.map((x) => (x === i ? { ...x, quantidade: x.quantidade + 1 } : x)))}
                    >
                      <Plus className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="toque-seguro inline-flex size-11 items-center justify-center rounded-dm text-danificado-texto"
                      aria-label={`Tirar ${i.nome}`}
                      onClick={() => setItens((l) => l.filter((x) => x !== i))}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </span>
                </li>
              ))}
              <li className="px-3 py-2 text-sm font-semibold tabular-nums text-texto">Total: {comUnidade(carga, unidade)}</li>
            </ul>
          )}
        </section>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <h3 className="font-semibold text-texto sm:col-span-2">3 · A venda</h3>
          <Campo rotulo="Valor da venda (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^0-9.,]/g, ''))} />
          <Campo rotulo="Nome do cliente (opcional)" value={cliente} onChange={(e) => setCliente(e.target.value)} />
          <div className="sm:col-span-2">
            <Campo rotulo="Observação (opcional)" value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-semibold text-texto">4 · Quando</h3>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Quando">
            {(['melhores', 'dia'] as const).map((q) => (
              <button
                key={q}
                type="button"
                role="radio"
                aria-checked={quando === q}
                onClick={() => setQuando(q)}
                className={cn(
                  'min-h-11 rounded-dm border px-4 text-sm',
                  quando === q ? 'border-acao bg-superficie-sutil font-semibold text-texto' : 'border-borda text-texto-suave',
                )}
              >
                {q === 'melhores' ? 'Melhores datas' : 'Uma data'}
              </button>
            ))}
          </div>
          {quando === 'dia' && (
            <div className="w-48">
              <Campo rotulo="Data desejada" type="date" min={hoje} value={dia} onChange={(e) => setDia(e.target.value)} />
            </div>
          )}
        </section>

        {erro && (
          <p className="text-sm text-danificado-texto" role="alert">
            {erro}
          </p>
        )}
        {simulacao.isError && (
          <p className="text-sm text-danificado-texto" role="alert">
            {simulacao.error instanceof Error ? simulacao.error.message : 'Não deu para simular.'}
          </p>
        )}

        {simulacao.data && ponto && (
          <section className="flex flex-col gap-2" aria-live="polite">
            <h3 className="flex items-center gap-2 font-semibold text-texto">
              Como ficaria
              <button type="button" className="toque-seguro text-texto-suave" aria-label="Limpar a simulação" onClick={() => simulacao.reset()}>
                <X className="size-4" aria-hidden />
              </button>
            </h3>
            {simulacao.data.opcoes.length === 0 ? (
              <p className="text-sm text-texto-suave">
                {quando === 'dia'
                  ? modoMedia
                    ? 'Este dia não tem saída para os vendedores (domingo ou dia fechado).'
                    : 'Não há saída aberta aos vendedores neste dia.'
                  : modoMedia
                    ? 'Nenhum dia com folga para esse pedido nas próximas semanas.'
                    : 'Nenhuma saída com vaga para esse pedido nas próximas semanas.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {simulacao.data.opcoes.map((o) => (
                  <OpcaoDaSimulacao
                    key={`${o.dia}-${o.caminhao_id}-${o.rota}`}
                    o={o}
                    unidade={simulacao.data.unidade}
                    ponto={ponto}
                    aoPedir={podePedir ? abrirPedido : null}
                  />
                ))}
              </ul>
            )}
            <p className="text-xs text-texto-fraco">
              {podePedir
                ? `Gostou ${modoMedia ? 'de um dia' : 'de uma saída'}? Toque em "Pedir esta vaga": a logística avalia e responde no sino. Até a resposta, a vaga não fica guardada.`
                : 'Para reservar a vaga, fale com a logística.'}
            </p>
          </section>
        )}
      </div>
      {pedindo && ponto && (
        <Modal
          aberto
          aoFechar={(v) => !v && setPedindo(null)}
          titulo="Pedir esta vaga"
          descricao="A logística avalia e responde no sino. Até a resposta, a vaga não fica guardada para você."
          rodape={
            <>
              <Botao variante="secundaria" onClick={() => setPedindo(null)}>
                Voltar
              </Botao>
              <Botao icone={<Send />} carregando={pedido.isPending} onClick={() => pedido.mutate(pedindo)}>
                Pedir a vaga
              </Botao>
            </>
          }
        >
          <div className="flex flex-col gap-2 text-sm">
            <p className="font-semibold capitalize text-texto">
              {pedindo.o.modo === 'media'
                ? `${diaCurto(pedindo.o.dia)} · ${saidaOuDia({ caminhao_id: null, caminhao_nome: null, rota: null })}`
                : `${diaCurto(pedindo.o.dia)} · ${nomeDaSaida(pedindo.o)} · posição ${pedindo.o.posicao}`}
            </p>
            <p className="text-texto-suave">
              {[endereco.trim(), [bairro.trim(), cidade.trim()].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
            </p>
            <p className="text-texto-suave">{itens.map((i) => `${i.quantidade}× ${i.nome}`).join(' · ')}</p>
            <p className="tabular-nums text-texto">
              {comUnidade(carga, unidade)} · {Number(valor.replace(/\./g, '').replace(',', '.')).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              {cliente.trim() ? ` · ${cliente.trim()}` : ''}
            </p>
            {pedindo.ruas && (
              <p className="tabular-nums text-texto-suave">
                Pelas ruas: +{pedindo.ruas.km_a_mais.toLocaleString('pt-BR')} km e +{pedindo.ruas.min_a_mais} min
              </p>
            )}
            {!pedindo.o.cabe && (
              <p className="rounded-dm border border-atencao-forte bg-atencao-fundo p-2 font-semibold text-atencao-texto" role="alert">
                {pedindo.o.modo === 'media' ? 'Este dia passa da média em' : 'Esta saída passa do limite em'} {comUnidade(pedindo.o.passa_em, unidade)}.
                Você pode pedir mesmo assim: a logística decide.
              </p>
            )}
            {pedido.isError && (
              <p className="text-danificado-texto" role="alert">
                {pedido.error instanceof Error ? pedido.error.message : 'Não deu para pedir a vaga.'}
              </p>
            )}
          </div>
        </Modal>
      )}
    </Modal>
  )
}
