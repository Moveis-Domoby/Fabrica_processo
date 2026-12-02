import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CirclePlay, Package, Plus, Star, StarOff } from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { MenuDeAcoes } from '../componentes/MenuDeAcoes'
import type { ItemMenu } from '../componentes/MenuDeAcoes'
import type { PropsCorpo } from '../mensagem/porTipo'
import { acaoFigurinha } from './api'
import { useLinkFigurinha } from './links'
import type { AberturaFigurinhas } from './api'
import { chaveAberturaFigurinhas, chaveFigurinhas } from './chaves'

const VerPacote = lazy(() => import('./VerPacote'))

/**
 * SESSAO-62 · a bolha da figurinha: sem balão, 160 px no celular e 180 px no
 * computador, com o espaço reservado (nada pula quando a imagem chega) e
 * `loading="lazy"`. A animada toca — menos para quem pediu ao sistema para
 * "reduzir movimento": aí aparece parada, com "Animar" no menu.
 *
 * Tocar na figurinha (de outra pessoa ou minha): "Adicionar às minhas",
 * "Favoritar" e, se ela veio do pacote da empresa, "Ver pacote".
 */
interface DadosFigurinha {
  figurinha_id?: number
  sha256?: string
  animada?: boolean
  pacote_id?: number
}

function assinarMovimento(avisar: () => void) {
  const m = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  m?.addEventListener?.('change', avisar)
  return () => m?.removeEventListener?.('change', avisar)
}
function useMenosMovimento(): boolean {
  return useSyncExternalStore(assinarMovimento, () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
}

/** O 1º quadro, parado (para quem reduz movimento). */
function QuadroParado({ url, rotulo }: { url: string; rotulo: string }) {
  const tela = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let vivo = true
    fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b))
      .then((img) => {
        const c = tela.current
        if (!vivo || !c) return img.close()
        c.width = img.width
        c.height = img.height
        c.getContext('2d')?.drawImage(img, 0, 0)
        img.close()
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [url])
  return <canvas ref={tela} role="img" aria-label={rotulo} className="size-full object-contain" />
}

export function MensagemFigurinha({ mensagem, minha }: PropsCorpo) {
  const d = (mensagem.dados ?? {}) as DadosFigurinha
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const menosMovimento = useMenosMovimento()
  // SESSAO-68: o link assinado (armário privado), pedido junto com o resto da página
  const link = useLinkFigurinha(d.sha256 ?? null)
  const [animar, setAnimar] = useState(false)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [pacote, setPacote] = useState(false)
  const [falhou, setFalhou] = useState(false)
  // revisão r1: o menu mostra o ESTADO (como o WhatsApp). Sem ida ao servidor:
  // o que a aba Figurinhas já trouxe (se a pessoa abriu) e o que este menu fez.
  const [feito, setFeito] = useState<{ minha?: boolean; favorita?: boolean }>({})

  if (!d.sha256 || !d.figurinha_id) {
    return <p className="text-sm italic opacity-80">Figurinha indisponível</p>
  }
  const url = link.url
  const id = d.figurinha_id
  const parada = Boolean(d.animada) && menosMovimento && !animar

  const daAba = clienteQuery
    .getQueryData<AberturaFigurinhas>(chaveAberturaFigurinhas(eu))
    ?.minhas.find((f) => f.id === id)
  // a que eu mesmo enviei já é minha (saiu do meu painel) — a menos que a aba diga o contrário
  const jaMinha = feito.minha ?? (daAba ? true : minha)
  const jaFavorita = feito.favorita ?? daAba?.favorita ?? false

  function fazer(acao: 'adicionar' | 'favoritar' | 'desfavoritar', ok: string) {
    acaoFigurinha(id, acao)
      .then((r) => {
        setFeito({ minha: r.minha, favorita: r.favorita })
        // a aba Figurinhas relê na próxima vez que abrir (uma ida, no clique)
        clienteQuery.removeQueries({ queryKey: chaveFigurinhas(eu) })
        notificar({ titulo: ok, tom: 'perfeito' })
      })
      .catch((e: Error) => notificar({ titulo: 'Não deu certo', descricao: e.message, tom: 'danificado' }))
  }

  const itens: ItemMenu[] = []
  if (!jaMinha)
    itens.push({ rotulo: 'Adicionar às minhas', icone: <Plus />, aoEscolher: () => fazer('adicionar', 'Figurinha adicionada às suas') })
  itens.push(
    jaFavorita
      ? { rotulo: 'Tirar das favoritas', icone: <StarOff />, aoEscolher: () => fazer('desfavoritar', 'Figurinha tirada das favoritas') }
      : { rotulo: 'Favoritar', icone: <Star />, aoEscolher: () => fazer('favoritar', 'Figurinha favoritada') },
  )
  if (d.pacote_id) itens.push({ rotulo: 'Ver pacote', icone: <Package />, aoEscolher: () => setPacote(true) })
  if (parada) itens.push({ rotulo: 'Animar', icone: <CirclePlay />, aoEscolher: () => setAnimar(true) })

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          if (mensagem.local) return
          const r = e.currentTarget.getBoundingClientRect()
          setMenu({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
        aria-label={`Figurinha${d.animada ? ' animada' : ''} — opções`}
        aria-haspopup="menu"
        className="block size-40 overflow-hidden rounded-dm sm:size-[180px]"
      >
        {falhou || link.falhou ? (
          <span className="flex size-full items-center justify-center rounded-dm border border-dashed border-borda text-xs text-texto-fraco">
            Figurinha indisponível
          </span>
        ) : !url ? (
          // o espaço reservado enquanto o link chega (nada pula)
          <span aria-hidden className="block size-full rounded-dm bg-superficie-sutil motion-safe:animate-pulse" />
        ) : parada ? (
          <QuadroParado url={url} rotulo="Figurinha animada (parada)" />
        ) : (
          <img
            src={url}
            alt={d.animada ? 'Figurinha animada' : 'Figurinha'}
            width={180}
            height={180}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFalhou(true)}
            className="size-full object-contain"
          />
        )}
      </button>
      <MenuDeAcoes aberto={menu !== null} ancora={menu} rotulo="Opções da figurinha" itens={itens} aoFechar={() => setMenu(null)} />
      {pacote && d.pacote_id && (
        <Suspense fallback={null}>
          <VerPacote pacoteId={d.pacote_id} aoFechar={() => setPacote(false)} />
        </Suspense>
      )}
    </>
  )
}
