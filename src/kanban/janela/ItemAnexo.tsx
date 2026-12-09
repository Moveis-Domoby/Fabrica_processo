import { useState } from 'react'
import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Download, Ellipsis, Expand, Image as IconeCapa, ImageOff, Trash2 } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { baixarArquivo } from '@/chat/midia/armario'
import { cn } from '@/lib/cn'
import { ARMARIO_ANEXOS, useLinkDoAnexo } from '../anexos/links'
import { GATILHO_DA_PREVIA, PreviaDoAnexo } from '../anexos/PreviaDoAnexo'
import { caminhoDaPrevia, previaDoMime } from '../anexos/previa'
import { tamanhoLegivel } from './api'
import type { AnexoDoCard } from './api'

const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

/** Um anexo na grade da janela (SESSAO-73): a miniatura e o nome abrem; "…" traz o resto. */
export function ItemAnexo({
  anexo: a,
  ehCapa,
  aoAbrir,
  aoMudarCapa,
  aoTirar,
}: {
  anexo: AnexoDoCard
  ehCapa: boolean
  aoAbrir: () => void
  aoMudarCapa?: () => void
  aoTirar?: () => Promise<unknown>
}) {
  const previa = previaDoMime(a.mime)
  const tirado = a.removido_em !== null
  const { url: som } = useLinkDoAnexo(a.caminho, previa === 'audio')
  const duracao =
    a.duracao_s != null
      ? ` · ${Math.floor(a.duracao_s / 60)}:${String(a.duracao_s % 60).padStart(2, '0')}`
      : ''
  const detalhe = `${tamanhoLegivel(a.tamanho)}${duracao} · ${a.enviado_por_nome ?? 'alguém'} · ${dia(a.enviado_em)}`
  const conteudo = (
    <>
      {previa !== 'audio' && (
        <PreviaDoAnexo
          previa={previa}
          caminho={caminhoDaPrevia(a)}
          nome={a.nome_arquivo}
          thumbhash={a.thumbhash}
          comNome={false}
          className="h-28 w-full rounded-t-dm"
          destaque="abrir"
        />
      )}
      <span className="flex w-full min-w-0 flex-col py-1.5 pr-11 pl-2 text-left">
        <span className="truncate text-sm font-medium text-texto" title={a.nome_arquivo}>
          {a.nome_arquivo}
        </span>
        <span className="truncate text-xs text-texto-suave" title={detalhe}>
          {detalhe}
        </span>
        {ehCapa && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-texto">
            <IconeCapa aria-hidden className="size-3.5" />É a capa
          </span>
        )}
        {a.removido_em && (
          <span className="text-xs font-medium text-atencao-texto">
            Tirado por {a.removido_por_nome ?? 'alguém'} em {dia(a.removido_em)}
          </span>
        )}
      </span>
    </>
  )
  return (
    <li
      className={cn(
        'relative flex min-w-0 flex-col rounded-dm border',
        previa === 'audio' && 'col-span-full',
        tirado ? 'border-dashed border-borda-forte opacity-70' : 'border-borda',
      )}
    >
      {tirado ? (
        <AbrirTirado anexo={a}>{conteudo}</AbrirTirado>
      ) : (
        <button
          type="button"
          aria-label={`Abrir ${a.nome_arquivo}`}
          className={cn('flex w-full min-w-0 flex-col rounded-dm hover:bg-superficie-sutil', GATILHO_DA_PREVIA)}
          onClick={aoAbrir}
        >
          {conteudo}
        </button>
      )}
      {previa === 'audio' && som && (
        <audio controls preload="none" src={som} className="w-full px-2 pb-2" />
      )}
      {!tirado && (
        <MenuDoAnexo
          anexo={a}
          ehCapa={ehCapa}
          noAlto={previa === 'audio'}
          aoAbrir={aoAbrir}
          aoMudarCapa={previa === 'audio' ? undefined : aoMudarCapa}
          aoTirar={aoTirar}
        />
      )}
    </li>
  )
}

/** O anexo tirado não entra no visualizador do card: o admin o abre em outra guia. */
function AbrirTirado({ anexo: a, children }: { anexo: AnexoDoCard; children: ReactNode }) {
  const { url } = useLinkDoAnexo(a.caminho)
  return (
    <a
      href={url ?? undefined}
      target="_blank"
      rel="noreferrer"
      className={cn('flex w-full min-w-0 flex-col', GATILHO_DA_PREVIA)}
      aria-label={`Abrir ${a.nome_arquivo} em uma nova guia`}
    >
      {children}
    </a>
  )
}

/**
 * O "…" do anexo, como no Trello. Por baixo é uma janelinha do mesmo tipo das
 * outras: o Esc e o clique fora fecham só ela (o card continua aberto) e o foco
 * volta para o "…".
 */
function MenuDoAnexo({
  anexo: a,
  ehCapa,
  noAlto,
  aoAbrir,
  aoMudarCapa,
  aoTirar,
}: {
  anexo: AnexoDoCard
  ehCapa: boolean
  noAlto: boolean
  aoAbrir: () => void
  aoMudarCapa?: () => void
  aoTirar?: () => Promise<unknown>
}) {
  const notificar = useNotificacao()
  const [aberto, setAberto] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [tirando, setTirando] = useState(false)
  const mudar = (v: boolean) => {
    setAberto(v)
    setConfirmando(false)
  }
  const escolher = (gesto: () => void) => () => {
    mudar(false)
    gesto()
  }
  async function baixar() {
    try {
      await baixarArquivo(a.caminho, a.nome_arquivo, ARMARIO_ANEXOS)
    } catch (e) {
      notificar({
        titulo: 'Não deu para baixar',
        descricao: e instanceof Error ? e.message : undefined,
        tom: 'atencao',
      })
    }
  }
  async function tirar() {
    setTirando(true)
    await aoTirar?.().catch(() => undefined) // o aviso do erro já sai do gesto
    setTirando(false)
    mudar(false)
  }
  const item =
    'flex min-h-toque-md w-full items-center gap-3 px-3 text-left text-sm hover:bg-superficie-sutil focus-visible:bg-superficie-sutil [&>svg]:size-4 [&>svg]:shrink-0'
  return (
    <Dialog.Root modal={false} open={aberto} onOpenChange={mudar}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={`Opções de ${a.nome_arquivo}`}
          className={cn(
            'absolute right-0 inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil',
            noAlto ? 'top-0' : 'top-28',
          )}
        >
          <Ellipsis aria-hidden className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Content
        aria-describedby={undefined}
        className={cn(
          'absolute right-0 z-20 w-44 overflow-hidden rounded-dm-lg border border-borda bg-superficie py-1 text-texto shadow-2xl',
          noAlto ? 'top-11' : 'top-39',
        )}
      >
        <Dialog.Title className="sr-only">Opções de {a.nome_arquivo}</Dialog.Title>
        {confirmando ? (
          <div className="flex flex-col gap-2 p-3 text-sm">
            Tirar este anexo do card?
            <span className="flex gap-2">
              <Botao variante="perigo" tamanho="sm" autoFocus carregando={tirando} onClick={() => void tirar()}>
                Tirar
              </Botao>
              <Botao variante="fantasma" tamanho="sm" onClick={() => mudar(false)}>
                Não
              </Botao>
            </span>
          </div>
        ) : (
          <>
            <button type="button" className={item} onClick={escolher(aoAbrir)}>
              <Expand aria-hidden />
              Abrir
            </button>
            <button type="button" className={item} onClick={escolher(() => void baixar())}>
              <Download aria-hidden />
              Baixar
            </button>
            {aoMudarCapa && (
              <button type="button" className={item} onClick={escolher(aoMudarCapa)}>
                {ehCapa ? <ImageOff aria-hidden /> : <IconeCapa aria-hidden />}
                {ehCapa ? 'Remover capa' : 'Tornar capa'}
              </button>
            )}
            {aoTirar && (
              <button
                type="button"
                className={cn(item, 'text-danificado-texto')}
                onClick={() => setConfirmando(true)}
              >
                <Trash2 aria-hidden />
                Tirar
              </button>
            )}
          </>
        )}
      </Dialog.Content>
    </Dialog.Root>
  )
}
