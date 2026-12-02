import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Clock, FileUp, ImagePlus, Settings2, Star, Sticker } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { SEM_RELEITURA } from '../consultas'
import { figurinhasRecentes } from '../emojis/preferencias'
import { abrirFigurinhas, figurinhasDoPacote, minhasFigurinhas, POR_PAGINA_FIGURINHAS, proximoCursor } from './api'
import { ImagemFigurinha } from './ImagemFigurinha'
import type { AberturaFigurinhas, Figurinha } from './api'
import { chaveAberturaFigurinhas, chavePacote } from './chaves'
import { GradeFigurinhas } from './GradeFigurinhas'

const ImportarFigurinhas = lazy(() => import('./ImportarFigurinhas'))

/**
 * SESSAO-62 · a aba Figurinhas do painel do emoji. Abrir = UMA ida (os
 * pacotes, a 1ª página das minhas e se é admin); um pacote = uma ida no
 * clique; "Ver mais" = a próxima página. ⭐ Favoritas, 🕘 Recentes (no
 * aparelho), Minhas, os pacotes da pessoa e os da empresa. Tocar envia.
 */
type Secao = 'favoritas' | 'recentes' | 'minhas' | number

export interface FigurinhaEscolhida {
  id: number
  sha256: string
  animada: boolean
  /** só quando veio do pacote DA EMPRESA (a mensagem leva o "Ver pacote") */
  pacote_id?: number
}

export default function AbaFigurinhas({
  eu,
  aoEnviar,
  colunas = 4,
}: {
  eu: string
  aoEnviar: (f: FigurinhaEscolhida) => void
  colunas?: number
}) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const recentes = figurinhasRecentes(eu)
  const [secao, setSecao] = useState<Secao>(recentes.length > 0 ? 'recentes' : 'minhas')
  const [importar, setImportar] = useState<'arquivos' | 'foto' | null>(null)
  const [carregandoMais, setCarregandoMais] = useState(false)

  const abertura = useQuery({
    queryKey: chaveAberturaFigurinhas(eu),
    queryFn: async () => {
      const a = await abrirFigurinhas()
      return { ...a, mais: a.minhas.length >= POR_PAGINA_FIGURINHAS }
    },
    enabled: eu !== '',
    gcTime: 5 * 60_000,
    ...SEM_RELEITURA,
  })
  const pacoteId = typeof secao === 'number' ? secao : null
  const pacoteAberto = abertura.data?.pacotes.find((p) => p.id === pacoteId) ?? null
  const pacote = useQuery({
    queryKey: chavePacote(eu, pacoteId ?? 0),
    queryFn: () => figurinhasDoPacote(pacoteId!),
    enabled: pacoteId !== null,
    gcTime: 5 * 60_000,
    ...SEM_RELEITURA,
  })

  function verMais() {
    const a = abertura.data
    const cursor = a ? proximoCursor(a.minhas) : undefined
    if (!a || !cursor) return
    setCarregandoMais(true)
    minhasFigurinhas(cursor)
      .then((pagina) =>
        clienteQuery.setQueryData<AberturaFigurinhas & { mais: boolean }>(chaveAberturaFigurinhas(eu), (c) =>
          c ? { ...c, minhas: [...c.minhas, ...pagina], mais: pagina.length >= POR_PAGINA_FIGURINHAS } : c,
        ),
      )
      .catch((e: Error) => notificar({ titulo: 'Não deu para carregar mais', descricao: e.message, tom: 'danificado' }))
      .finally(() => setCarregandoMais(false))
  }

  const minhas = abertura.data?.minhas ?? []
  let itens: Figurinha[]
  let titulo: string
  if (secao === 'favoritas') {
    itens = minhas.filter((f) => f.favorita)
    titulo = 'Favoritas'
  } else if (secao === 'recentes') {
    itens = recentes
    titulo = 'Usadas por último neste aparelho'
  } else if (secao === 'minhas') {
    itens = minhas
    titulo = 'Minhas figurinhas'
  } else {
    itens = pacote.data ?? []
    titulo = pacoteAberto ? `${pacoteAberto.nome}${pacoteAberto.empresa ? ' · da empresa' : ''}` : 'Pacote'
  }

  function enviar(f: Figurinha) {
    // o pacote da empresa vai junto (o "Ver pacote" de quem recebe); a recente lembra de onde veio
    const pid = pacoteAberto?.empresa ? pacoteAberto.id : (f as { pacote_id?: number }).pacote_id
    aoEnviar({ id: f.id, sha256: f.sha256, animada: f.animada, ...(typeof pid === 'number' ? { pacote_id: pid } : {}) })
  }

  const botaoSecao = (s: Secao, rotulo: string, conteudo: ReactNode) => (
    <button
      key={String(s)}
      type="button"
      onClick={() => setSecao(s)}
      aria-label={rotulo}
      aria-pressed={secao === s}
      title={rotulo}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil',
        secao === s && 'bg-info-fundo text-texto ring-2 ring-info-borda',
      )}
    >
      {conteudo}
    </button>
  )

  const vazioMinhas = (
    <div className="flex flex-col items-center gap-2 p-5 text-center">
      <Sticker aria-hidden className="size-8 text-texto-suave" />
      <p className="text-sm text-texto-suave">
        {secao === 'favoritas'
          ? 'Nenhuma favorita ainda. Toque numa figurinha recebida e escolha “Favoritar”.'
          : secao === 'recentes'
            ? 'As figurinhas que você enviar aparecem aqui.'
            : 'Você ainda não tem figurinhas.'}
      </p>
      {secao === 'minhas' && (
        <div className="flex flex-wrap justify-center gap-2">
          <Botao tamanho="sm" variante="secundaria" icone={<FileUp />} onClick={() => setImportar('arquivos')}>
            Importar figurinhas
          </Botao>
          <Botao tamanho="sm" variante="secundaria" icone={<ImagePlus />} onClick={() => setImportar('foto')}>
            Criar de uma foto
          </Botao>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center border-b border-borda">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1.5 py-1" role="toolbar" aria-label="Seções das figurinhas">
        {botaoSecao('recentes', 'Recentes', <Clock aria-hidden className="size-5" />)}
        {botaoSecao('favoritas', 'Favoritas', <Star aria-hidden className="size-5" />)}
        {botaoSecao('minhas', 'Minhas figurinhas', <Sticker aria-hidden className="size-5" />)}
        {abertura.data?.pacotes.map((p) =>
          botaoSecao(
            p.id,
            `Pacote ${p.nome}${p.empresa ? ' (da empresa)' : ''}`,
            p.capa ? (
              <ImagemFigurinha sha256={p.capa} alt="" width={32} height={32} loading="lazy" className="size-8 object-contain" />
            ) : (
              <span className="max-w-10 truncate text-[10px] font-semibold">{p.nome}</span>
            ),
          ),
        )}
      </div>
        {/* as ações ficam sempre à vista (as seções rolam de lado) */}
        <span className="flex shrink-0 items-center border-l border-borda px-0.5">
          <button
            type="button"
            onClick={() => setImportar('arquivos')}
            disabled={!abertura.data}
            aria-label="Importar figurinhas"
            title="Importar figurinhas"
            className="inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil disabled:opacity-40"
          >
            <FileUp aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setImportar('foto')}
            disabled={!abertura.data}
            aria-label="Criar figurinha de uma foto"
            title="Criar de uma foto"
            className="inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil disabled:opacity-40"
          >
            <ImagePlus aria-hidden className="size-5" />
          </button>
          <Link
            to="/inicio/chat/figurinhas"
            aria-label="Gerenciar minhas figurinhas"
            title="Gerenciar"
            className="inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
          >
            <Settings2 aria-hidden className="size-5" />
          </Link>
        </span>
      </div>
      <p className="truncate px-3 pt-1.5 pb-1 text-xs font-semibold text-texto-suave">{titulo}</p>

      {abertura.isPending && <p className="p-6 text-center text-sm text-texto-suave">Carregando as figurinhas…</p>}
      {abertura.isError && (
        <div className="flex flex-col items-center gap-2 p-5 text-center">
          <p className="text-sm text-danificado-texto">{abertura.error.message}</p>
          <Botao tamanho="sm" variante="secundaria" onClick={() => void abertura.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}
      {typeof secao === 'number' && pacote.isPending && <p className="p-6 text-center text-sm text-texto-suave">Carregando o pacote…</p>}
      {typeof secao === 'number' && pacote.isError && <p className="p-6 text-center text-sm text-danificado-texto">{pacote.error.message}</p>}
      {abertura.data && !(typeof secao === 'number' && !pacote.data) && (
        <GradeFigurinhas
          itens={itens}
          colunas={colunas}
          aoTocar={enviar}
          vazio={typeof secao === 'number' ? <p className="p-6 text-center text-sm text-texto-suave">Este pacote está vazio.</p> : vazioMinhas}
          rodape={
            secao === 'minhas' && abertura.data.mais ? (
              <div className="flex justify-center p-2">
                <Botao tamanho="sm" variante="secundaria" carregando={carregandoMais} onClick={verMais}>
                  Ver mais
                </Botao>
              </div>
            ) : null
          }
        />
      )}

      {importar && abertura.data && (
        <Suspense fallback={null}>
          <ImportarFigurinhas
            modo={importar}
            pacotes={abertura.data.pacotes}
            admin={abertura.data.admin}
            aoFechar={(importou) => {
              setImportar(null)
              if (importou) {
                void abertura.refetch()
                setSecao('minhas')
              }
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
