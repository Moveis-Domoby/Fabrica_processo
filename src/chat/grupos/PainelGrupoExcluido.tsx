import { ArrowLeft, FolderX, Trash2 } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useAcoesDaConversa } from '../componentes/acoesDaConversa'
import type { ConversaResumo } from '../tipos'
import { quandoExcluiu } from './exclusao'

/**
 * SESSAO-71 (o dono, 03/12): o grupo EXCLUÍDO aberto por quem estava nele.
 * "Nem ter acesso" (leitura provisória): só o nome, quem excluiu e quando, e
 * o "Apagar da minha lista" — nenhuma mensagem, mídia ou membro é pedido ao
 * banco (e o banco recusaria). Se o dono preferir o histórico só para
 * leitura (como no WhatsApp), a troca mora aqui (abrir o painel normal em
 * modo só leitura) e na regra de participação do banco.
 */
export function PainelGrupoExcluido({
  conversa,
  eu,
  aoVoltar,
  compacto = false,
}: {
  conversa: ConversaResumo
  eu: string
  aoVoltar?: () => void
  compacto?: boolean
}) {
  // revisão r1: apagou → volta para a lista (nada de conversa fantasma com a caixa de escrever)
  const acoes = useAcoesDaConversa(eu, () => aoVoltar?.())
  const titulo = conversa.titulo ?? 'Grupo'
  const ehCanal = conversa.tipo === 'avisos'
  const quem = conversa.excluida_por_nome ?? 'quem criou'
  const quando = conversa.excluida_em ? quandoExcluiu(conversa.excluida_em) : ''
  return (
    <section aria-label={`${titulo} — ${ehCanal ? 'canal excluído' : 'grupo excluído'}`} className="flex h-full min-h-0 flex-col">
      <header className={cn('flex items-center gap-1.5 border-b border-borda', compacto ? 'px-1.5 py-1' : 'px-2 py-1.5')}>
        {aoVoltar && (
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar às conversas"
            className="toque-seguro inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
          >
            <ArrowLeft aria-hidden className="size-5" />
          </button>
        )}
        <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-superficie-sutil text-texto-suave">
          <FolderX className="size-5" />
        </span>
        <div className="min-w-0 flex-1 pl-1">
          <p className="truncate text-sm font-semibold text-texto-suave">{titulo}</p>
          <p className="truncate text-xs text-texto-suave">{ehCanal ? 'Canal excluído' : 'Grupo excluído'}</p>
        </div>
      </header>
      <div className="chat-papel flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex max-w-sm flex-col items-center gap-3 rounded-dm-lg border border-borda bg-superficie p-6 shadow-sm">
          <FolderX aria-hidden className="size-10 text-texto-suave" />
          <p role="status" className="text-sm text-texto">
            {ehCanal ? 'Este canal foi excluído' : 'Este grupo foi excluído'} por <span className="font-semibold">{quem}</span>
            {quando && ` em ${quando}`}.
          </p>
          <p className="text-xs text-texto-suave">
            Ninguém mais manda mensagens nem vê o que foi conversado. Ele fica na sua lista até você apagar.
          </p>
          <Botao variante="perigo" icone={<Trash2 />} onClick={() => acoes.apagarDaLista(conversa)}>
            Apagar da minha lista
          </Botao>
        </div>
      </div>
      {acoes.modais}
    </section>
  )
}
