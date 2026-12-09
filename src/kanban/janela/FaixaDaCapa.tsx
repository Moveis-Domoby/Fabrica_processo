import { useState } from 'react'
import { Check, Image as IconeCapa, ImageOff } from 'lucide-react'
import { Botao, Modal } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useGestosDoAnexo } from '../anexos/capa'
import { GATILHO_DA_PREVIA, PreviaDoAnexo } from '../anexos/PreviaDoAnexo'
import { caminhoDaPrevia, previaDoMime } from '../anexos/previa'
import type { CapaDoCard } from '../tipos'
import type { AnexoDoCard } from './api'

/**
 * SESSAO-73: a capa no topo da janela do card, como no Trello — inteira, sobre a
 * cor média. Clicar abre o arquivo; o botão "Capa" troca (entre os anexos que
 * têm prévia) ou tira.
 */
export function FaixaDaCapa({
  cardId,
  capa,
  anexos,
  podeMudar,
  aoAbrir,
}: {
  cardId: number
  capa: CapaDoCard
  anexos: AnexoDoCard[]
  podeMudar: boolean
  aoAbrir: (anexoId: number) => void
}) {
  const [escolhendo, setEscolhendo] = useState(false)
  const { capa: mudar } = useGestosDoAnexo(cardId)
  const opcoes = anexos.filter((a) => ['imagem', 'pdf'].includes(previaDoMime(a.mime)))
  const escolher = (anexoId: number | null) =>
    mudar.mutate(anexoId, { onSuccess: () => setEscolhendo(false) })

  return (
    <section aria-label="Capa do card" className="relative shrink-0">
      <button
        type="button"
        aria-label={`Abrir ${capa.nome}`}
        className={cn('block h-40 w-full -outline-offset-4 sm:h-44', GATILHO_DA_PREVIA)}
        onClick={() => aoAbrir(capa.anexo_id)}
      >
        <PreviaDoAnexo {...capa} className="size-full" destaque="abrir" />
      </button>
      {podeMudar && (
        <span className="absolute right-3 bottom-3">
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<IconeCapa />}
            onClick={() => setEscolhendo(true)}
          >
            Capa
          </Botao>
        </span>
      )}
      <Modal
        aberto={escolhendo}
        aoFechar={setEscolhendo}
        titulo="Capa do card"
        descricao="Escolha o anexo que aparece no topo do card."
        rodape={
          <Botao
            variante="secundaria"
            icone={<ImageOff />}
            disabled={mudar.isPending}
            onClick={() => escolher(null)}
          >
            Remover a capa
          </Botao>
        }
      >
        {opcoes.length === 0 ? (
          <p className="text-sm text-texto-suave">Nenhum anexo deste card tem prévia.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {opcoes.map((a) => {
              const atual = a.id === capa.anexo_id
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    aria-pressed={atual}
                    disabled={mudar.isPending}
                    onClick={() => (atual ? setEscolhendo(false) : escolher(a.id))}
                    className={cn(
                      'flex w-full flex-col overflow-hidden rounded-dm border text-left',
                      GATILHO_DA_PREVIA,
                      atual ? 'border-2 border-acao-ativa' : 'border-borda hover:border-borda-forte',
                    )}
                  >
                    <PreviaDoAnexo
                      previa={previaDoMime(a.mime)}
                      caminho={caminhoDaPrevia(a)}
                      nome={a.nome_arquivo}
                      thumbhash={a.thumbhash}
                      comNome={false}
                      className="h-24 w-full"
                      destaque="escolher"
                    />
                    <span className="flex min-h-9 w-full items-center gap-1 px-2 text-xs text-texto">
                      {atual && <Check aria-hidden className="size-4 shrink-0" />}
                      <span className="truncate">
                        {atual ? `É a capa · ${a.nome_arquivo}` : a.nome_arquivo}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Modal>
    </section>
  )
}
