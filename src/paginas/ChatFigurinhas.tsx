import { lazy, Suspense, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, FileUp, FolderInput, ImagePlus, Pencil, Plus, Star, Sticker, Trash2, X } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { cn } from '@/lib/cn'
import { SEM_RELEITURA } from '@/chat/consultas'
import {
  abrirFigurinhas,
  acaoFigurinha,
  figurinhasDoPacote,
  mexerNoPacote,
  minhasFigurinhas,
  POR_PAGINA_FIGURINHAS,
  proximoCursor,
} from '@/chat/figurinhas/api'
import type { AberturaFigurinhas, Figurinha, PacoteFigurinhas } from '@/chat/figurinhas/api'
import { chaveAberturaFigurinhas, chaveFigurinhas, chavePacote } from '@/chat/figurinhas/chaves'
import { ImagemFigurinha } from '@/chat/figurinhas/ImagemFigurinha'
import { esquecerFigurinha } from '@/chat/emojis/preferencias'

const ImportarFigurinhas = lazy(() => import('@/chat/figurinhas/ImportarFigurinhas'))

/**
 * Início → Chat → Minhas figurinhas (SESSAO-62): as figurinhas da pessoa e os
 * pacotes — criar, renomear, apagar, reordenar, pôr, mover entre pacotes,
 * favoritar, remover. O admin cuida também dos pacotes da empresa (que todos
 * veem). Abrir = uma ida; cada pacote = uma ida no clique; "Ver mais" = a
 * próxima página. Pessoal: ninguém mais vê os pacotes da pessoa.
 */
type Abertura = AberturaFigurinhas & { mais: boolean }

export function ChatFigurinhas() {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [selecao, setSelecao] = useState<'minhas' | number>('minhas')
  const [importar, setImportar] = useState<'arquivos' | 'foto' | null>(null)
  const [nomeando, setNomeando] = useState<{ pacote: PacoteFigurinhas | null; empresa: boolean } | null>(null)
  const [nome, setNome] = useState('')
  const [apagando, setApagando] = useState<PacoteFigurinhas | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [carregandoMais, setCarregandoMais] = useState(false)

  const abertura = useQuery({
    queryKey: chaveAberturaFigurinhas(eu),
    queryFn: async (): Promise<Abertura> => {
      const a = await abrirFigurinhas()
      return { ...a, mais: a.minhas.length >= POR_PAGINA_FIGURINHAS }
    },
    enabled: eu !== '',
    gcTime: 5 * 60_000,
    ...SEM_RELEITURA,
    refetchOnMount: true,
  })
  const pacoteId = typeof selecao === 'number' ? selecao : null
  const pacote = abertura.data?.pacotes.find((p) => p.id === pacoteId) ?? null
  const itensDoPacote = useQuery({
    queryKey: chavePacote(eu, pacoteId ?? 0),
    queryFn: () => figurinhasDoPacote(pacoteId!),
    enabled: pacoteId !== null,
    gcTime: 5 * 60_000,
    ...SEM_RELEITURA,
    refetchOnMount: true,
  })
  const admin = abertura.data?.admin ?? false
  const meus = abertura.data?.pacotes.filter((p) => !p.empresa) ?? []
  const daEmpresa = abertura.data?.pacotes.filter((p) => p.empresa) ?? []
  const podeMexer = pacote ? !pacote.empresa || admin : true

  function erro(e: Error) {
    notificar({ titulo: 'Não deu certo', descricao: e.message, tom: 'danificado' })
  }
  function trocarAbertura(f: (a: Abertura) => Abertura) {
    clienteQuery.setQueryData<Abertura>(chaveAberturaFigurinhas(eu), (a) => (a ? f(a) : a))
  }
  function trocarPacote(id: number, f: (l: Figurinha[]) => Figurinha[]) {
    clienteQuery.setQueryData<Figurinha[]>(chavePacote(eu, id), (l) => (l ? f(l) : l))
  }
  function contarNoPacote(id: number, delta: number, capa?: string | null) {
    trocarAbertura((a) => ({
      ...a,
      pacotes: a.pacotes.map((p) => (p.id === id ? { ...p, qtd: Math.max(0, p.qtd + delta), ...(capa !== undefined ? { capa } : {}) } : p)),
    }))
  }

  function verMais() {
    const cursor = abertura.data ? proximoCursor(abertura.data.minhas) : undefined
    if (!cursor) return
    setCarregandoMais(true)
    minhasFigurinhas(cursor)
      .then((pagina) => trocarAbertura((a) => ({ ...a, minhas: [...a.minhas, ...pagina], mais: pagina.length >= POR_PAGINA_FIGURINHAS })))
      .catch(erro)
      .finally(() => setCarregandoMais(false))
  }

  function favoritar(f: Figurinha) {
    acaoFigurinha(f.id, f.favorita ? 'desfavoritar' : 'favoritar')
      .then((r) => {
        trocarAbertura((a) => ({ ...a, minhas: a.minhas.map((x) => (x.id === f.id ? { ...x, favorita: r.favorita } : x)) }))
        if (pacoteId) trocarPacote(pacoteId, (l) => l.map((x) => (x.id === f.id ? { ...x, favorita: r.favorita, minha: r.minha } : x)))
      })
      .catch(erro)
  }

  function remover(f: Figurinha) {
    acaoFigurinha(f.id, 'remover')
      .then(() => {
        esquecerFigurinha(eu, f.id)
        // sai também dos meus pacotes: eles releem no próximo clique
        clienteQuery.removeQueries({ queryKey: chaveFigurinhas(eu), predicate: (q) => q.queryKey[3] === 'pacote' })
        void abertura.refetch()
        notificar({ titulo: 'Figurinha removida das suas', tom: 'perfeito' })
      })
      .catch(erro)
  }

  function porNoPacote(f: Figurinha, destino: number) {
    const origem = pacoteId
    acaoFigurinha(f.id, origem ? 'mover' : 'por_no_pacote', destino, origem)
      .then(() => {
        clienteQuery.removeQueries({ queryKey: chavePacote(eu, destino) })
        contarNoPacote(destino, 1)
        if (origem) {
          trocarPacote(origem, (l) => l.filter((x) => x.id !== f.id))
          contarNoPacote(origem, -1)
        }
        notificar({ titulo: origem ? 'Figurinha movida' : 'Figurinha posta no pacote', tom: 'perfeito' })
      })
      .catch(erro)
  }

  function tirarDoPacote(f: Figurinha) {
    if (!pacoteId) return
    acaoFigurinha(f.id, 'tirar_do_pacote', pacoteId)
      .then(() => {
        trocarPacote(pacoteId, (l) => l.filter((x) => x.id !== f.id))
        contarNoPacote(pacoteId, -1)
      })
      .catch(erro)
  }

  function adicionar(f: Figurinha) {
    acaoFigurinha(f.id, 'adicionar')
      .then(() => {
        if (pacoteId) trocarPacote(pacoteId, (l) => l.map((x) => (x.id === f.id ? { ...x, minha: true } : x)))
        void abertura.refetch()
        notificar({ titulo: 'Figurinha adicionada às suas', tom: 'perfeito' })
      })
      .catch(erro)
  }

  function reordenar(i: number, passo: -1 | 1) {
    const lista = itensDoPacote.data
    if (!pacoteId || !lista) return
    const j = i + passo
    if (j < 0 || j >= lista.length) return
    const nova = [...lista]
    ;[nova[i], nova[j]] = [nova[j], nova[i]]
    trocarPacote(pacoteId, () => nova)
    mexerNoPacote({ acao: 'reordenar', pacoteId, ordem: nova.map((f) => f.id) })
      .then((p) => p && contarNoPacote(pacoteId, 0, p.capa))
      .catch((e: Error) => {
        trocarPacote(pacoteId, () => lista)
        erro(e)
      })
  }

  async function salvarNome() {
    if (!nomeando) return
    setOcupado(true)
    try {
      const p = nomeando.pacote
        ? await mexerNoPacote({ acao: 'renomear', pacoteId: nomeando.pacote.id, nome })
        : await mexerNoPacote({ acao: 'criar', nome, empresa: nomeando.empresa })
      if (p) {
        trocarAbertura((a) => ({
          ...a,
          pacotes: nomeando.pacote ? a.pacotes.map((x) => (x.id === p.id ? p : x)) : [...a.pacotes, p],
        }))
        if (!nomeando.pacote) setSelecao(p.id)
      }
      setNomeando(null)
    } catch (e) {
      erro(e as Error)
    } finally {
      setOcupado(false)
    }
  }

  async function apagarPacote() {
    if (!apagando) return
    setOcupado(true)
    try {
      await mexerNoPacote({ acao: 'apagar', pacoteId: apagando.id })
      trocarAbertura((a) => ({ ...a, pacotes: a.pacotes.filter((p) => p.id !== apagando.id) }))
      clienteQuery.removeQueries({ queryKey: chavePacote(eu, apagando.id) })
      setSelecao('minhas')
      setApagando(null)
      notificar({ titulo: 'Pacote apagado (as figurinhas continuam nas suas)', tom: 'perfeito' })
    } catch (e) {
      erro(e as Error)
    } finally {
      setOcupado(false)
    }
  }

  const lista = selecao === 'minhas' ? (abertura.data?.minhas ?? []) : (itensDoPacote.data ?? [])
  const destinos = [...meus, ...(admin ? daEmpresa : [])].filter((p) => p.id !== pacoteId)

  const itemLateral = (valor: 'minhas' | number, rotulo: string, qtd: number | null, capa: string | null, empresa = false) => (
    <li key={String(valor)}>
      <button
        type="button"
        onClick={() => setSelecao(valor)}
        aria-current={selecao === valor ? 'true' : undefined}
        className={cn(
          'flex min-h-toque-md w-full items-center gap-2 rounded-dm px-2 text-left text-sm hover:bg-superficie-sutil',
          selecao === valor && 'bg-superficie-sutil font-semibold text-texto ring-2 ring-info-borda',
        )}
      >
        {capa ? (
          <ImagemFigurinha sha256={capa} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0 object-contain" />
        ) : (
          <Sticker aria-hidden className="size-8 shrink-0 p-1 text-texto-suave" />
        )}
        <span className="min-w-0 flex-1 truncate">{rotulo}</span>
        {empresa && <span className="shrink-0 rounded-full bg-info-fundo px-1.5 text-[11px] text-info-texto">empresa</span>}
        {qtd !== null && <span className="shrink-0 text-xs text-texto-suave tabular-nums">{qtd}</span>}
      </button>
    </li>
  )

  return (
    <div className="flex w-full flex-col gap-3">
      <CabecalhoDaTela
        titulo="Minhas figurinhas"
        icone={<Sticker />}
        ajuda="Suas figurinhas e seus pacotes (só você vê). O pacote da empresa aparece para todos; só o admin mexe nele."
      >
        <Botao tamanho="sm" variante="secundaria" icone={<FileUp />} onClick={() => setImportar('arquivos')} disabled={!abertura.data}>
          Importar figurinhas
        </Botao>
        <Botao tamanho="sm" variante="secundaria" icone={<ImagePlus />} onClick={() => setImportar('foto')} disabled={!abertura.data}>
          Criar de uma foto
        </Botao>
        <Botao
          tamanho="sm"
          icone={<Plus />}
          onClick={() => {
            setNome('')
            setNomeando({ pacote: null, empresa: false })
          }}
          disabled={!abertura.data}
        >
          Novo pacote
        </Botao>
      </CabecalhoDaTela>

      {abertura.isPending && <p className="rounded-dm-lg border border-borda bg-superficie p-6 text-center text-sm text-texto-suave">Carregando…</p>}
      {abertura.isError && (
        <div className="flex flex-col items-center gap-2 rounded-dm-lg border border-borda bg-superficie p-6 text-center">
          <p className="text-sm text-danificado-texto">{abertura.error.message}</p>
          <Botao variante="secundaria" onClick={() => void abertura.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}

      {abertura.data && (
        <div className="flex flex-col gap-3 md:flex-row md:items-start">
          <nav aria-label="Pacotes" className="rounded-dm-lg border border-borda bg-superficie p-2 md:w-64 md:shrink-0">
            <ul className="flex flex-col gap-1">
              {itemLateral('minhas', 'Todas as minhas', null, null)}
              {meus.length > 0 && <li className="px-2 pt-2 text-xs font-semibold text-texto-suave">Meus pacotes</li>}
              {meus.map((p) => itemLateral(p.id, p.nome, p.qtd, p.capa))}
              {(daEmpresa.length > 0 || admin) && <li className="px-2 pt-2 text-xs font-semibold text-texto-suave">Da empresa</li>}
              {daEmpresa.map((p) => itemLateral(p.id, p.nome, p.qtd, p.capa, true))}
              {admin && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setNome('')
                      setNomeando({ pacote: null, empresa: true })
                    }}
                    className="flex min-h-toque-md w-full items-center gap-2 rounded-dm px-2 text-left text-sm text-texto-suave hover:bg-superficie-sutil"
                  >
                    <Plus aria-hidden className="size-4" /> Novo pacote da empresa
                  </button>
                </li>
              )}
            </ul>
          </nav>

          <section className="min-w-0 flex-1 rounded-dm-lg border border-borda bg-superficie" aria-label={pacote ? pacote.nome : 'Todas as minhas figurinhas'}>
            <header className="flex flex-wrap items-center gap-2 border-b border-borda p-3">
              <h2 className="min-w-0 flex-1 truncate font-semibold text-texto">
                {pacote ? `${pacote.nome}${pacote.empresa ? ' · da empresa' : ''}` : 'Todas as minhas'}
              </h2>
              {pacote && podeMexer && (
                <>
                  <Botao
                    tamanho="sm"
                    variante="secundaria"
                    icone={<Pencil />}
                    onClick={() => {
                      setNome(pacote.nome)
                      setNomeando({ pacote, empresa: pacote.empresa })
                    }}
                  >
                    Renomear
                  </Botao>
                  <Botao tamanho="sm" variante="secundaria" icone={<Trash2 />} onClick={() => setApagando(pacote)}>
                    Apagar o pacote
                  </Botao>
                </>
              )}
            </header>

            {pacote && itensDoPacote.isPending && <p className="p-6 text-center text-sm text-texto-suave">Carregando o pacote…</p>}
            {pacote && itensDoPacote.isError && <p className="p-6 text-center text-sm text-danificado-texto">{itensDoPacote.error.message}</p>}
            {lista.length === 0 && !(pacote && itensDoPacote.isPending) && (
              <div className="flex flex-col items-center gap-2 p-8 text-center">
                <Sticker aria-hidden className="size-8 text-texto-suave" />
                <p className="text-sm text-texto-suave">
                  {pacote ? 'Este pacote está vazio. Em “Todas as minhas”, use “Pôr no pacote”.' : 'Você ainda não tem figurinhas.'}
                </p>
                {!pacote && (
                  <p className="text-xs text-texto-suave">Importe arquivos, crie de uma foto ou toque numa figurinha recebida e escolha “Adicionar às minhas”.</p>
                )}
              </div>
            )}
            <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Figurinhas">
              {lista.map((f, i) => (
                <li key={f.id} className="flex flex-col items-center gap-1.5 rounded-dm border border-borda p-2">
                  <ImagemFigurinha sha256={f.sha256} alt={f.animada ? 'Figurinha animada' : 'Figurinha'} width={96} height={96} loading="lazy" className="size-24 object-contain" />
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {(f.minha !== false || !pacote) && (
                      <button
                        type="button"
                        onClick={() => favoritar(f)}
                        aria-label={f.favorita ? 'Tirar das favoritas' : 'Favoritar'}
                        aria-pressed={Boolean(f.favorita)}
                        className="inline-flex size-11 items-center justify-center rounded-dm hover:bg-superficie-sutil"
                      >
                        <Star aria-hidden className={cn('size-5', f.favorita ? 'fill-acao text-acao-ativa' : 'text-texto-suave')} />
                      </button>
                    )}
                    {pacote?.empresa && f.minha === false && (
                      <button type="button" onClick={() => adicionar(f)} aria-label="Adicionar às minhas" className="inline-flex size-11 items-center justify-center rounded-dm hover:bg-superficie-sutil">
                        <Plus aria-hidden className="size-5 text-texto-suave" />
                      </button>
                    )}
                    {pacote && podeMexer && (
                      <>
                        <button type="button" onClick={() => reordenar(i, -1)} disabled={i === 0} aria-label="Mover para a esquerda" className="inline-flex size-11 items-center justify-center rounded-dm hover:bg-superficie-sutil disabled:opacity-30">
                          <ArrowLeft aria-hidden className="size-5 text-texto-suave" />
                        </button>
                        <button type="button" onClick={() => reordenar(i, 1)} disabled={i === lista.length - 1} aria-label="Mover para a direita" className="inline-flex size-11 items-center justify-center rounded-dm hover:bg-superficie-sutil disabled:opacity-30">
                          <ArrowRight aria-hidden className="size-5 text-texto-suave" />
                        </button>
                      </>
                    )}
                    {(!pacote || podeMexer) && (
                      <button
                        type="button"
                        onClick={() => (pacote ? tirarDoPacote(f) : remover(f))}
                        aria-label={pacote ? 'Tirar do pacote' : 'Remover das minhas'}
                        className="inline-flex size-11 items-center justify-center rounded-dm text-danificado-texto hover:bg-superficie-sutil"
                      >
                        {pacote ? <X aria-hidden className="size-5" /> : <Trash2 aria-hidden className="size-5" />}
                      </button>
                    )}
                  </div>
                  {(!pacote || podeMexer) && destinos.length > 0 && (
                    <label className="flex w-full items-center gap-1 text-xs text-texto-suave">
                      <FolderInput aria-hidden className="size-4 shrink-0" />
                      <span className="sr-only">{pacote ? 'Mover para o pacote' : 'Pôr no pacote'}</span>
                      <select
                        value=""
                        onChange={(e) => e.target.value && porNoPacote(f, Number(e.target.value))}
                        className="min-h-toque-md w-full min-w-0 rounded-dm border border-borda bg-superficie px-1 text-sm text-texto"
                      >
                        <option value="">{pacote ? 'Mover para…' : 'Pôr no pacote…'}</option>
                        {destinos.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.empresa ? `Empresa: ${p.nome}` : p.nome}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </li>
              ))}
            </ul>
            {selecao === 'minhas' && abertura.data.mais && (
              <div className="flex justify-center p-3">
                <Botao variante="secundaria" carregando={carregandoMais} onClick={verMais}>
                  Ver mais
                </Botao>
              </div>
            )}
          </section>
        </div>
      )}

      <Modal
        aberto={nomeando !== null}
        aoFechar={(a) => !a && !ocupado && setNomeando(null)}
        titulo={nomeando?.pacote ? 'Renomear o pacote' : nomeando?.empresa ? 'Novo pacote da empresa' : 'Novo pacote'}
        descricao={nomeando?.empresa ? 'O pacote da empresa aparece para todo mundo no chat.' : 'Só você vê os seus pacotes.'}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setNomeando(null)} disabled={ocupado}>
              Cancelar
            </Botao>
            <Botao onClick={() => void salvarNome()} carregando={ocupado} disabled={!nome.trim()}>
              Salvar
            </Botao>
          </>
        }
      >
        <form
          className="p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            void salvarNome()
          }}
        >
          <label className="flex flex-col gap-1 text-sm font-semibold text-texto">
            Nome do pacote
            <input
              autoFocus
              value={nome}
              maxLength={40}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Galpão"
              className="min-h-toque-md rounded-dm border border-borda-forte bg-superficie px-3 text-base font-normal text-texto"
            />
          </label>
        </form>
      </Modal>

      <Modal
        aberto={apagando !== null}
        aoFechar={(a) => !a && !ocupado && setApagando(null)}
        titulo="Apagar o pacote?"
        descricao={
          apagando?.empresa
            ? `O pacote “${apagando?.nome}” some para todo mundo. As figurinhas que cada um salvou continuam nas suas.`
            : `O pacote “${apagando?.nome}” some. As figurinhas continuam em “Todas as minhas”.`
        }
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setApagando(null)} disabled={ocupado}>
              Cancelar
            </Botao>
            <Botao variante="perigo" onClick={() => void apagarPacote()} carregando={ocupado}>
              Apagar o pacote
            </Botao>
          </>
        }
      />

      {importar && abertura.data && (
        <Suspense fallback={null}>
          <ImportarFigurinhas
            modo={importar}
            pacotes={abertura.data.pacotes}
            admin={admin}
            aoFechar={(importou) => {
              setImportar(null)
              if (importou) {
                void abertura.refetch()
                if (pacoteId) void itensDoPacote.refetch()
              }
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
