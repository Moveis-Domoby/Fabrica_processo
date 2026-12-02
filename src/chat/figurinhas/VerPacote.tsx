import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Star } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { cn } from '@/lib/cn'
import { SEM_RELEITURA } from '../consultas'
import { acaoFigurinha, figurinhasDoPacote } from './api'
import type { Figurinha } from './api'
import { chaveFigurinhas, chavePacote } from './chaves'
import { GradeFigurinhas } from './GradeFigurinhas'

/**
 * SESSAO-62 · "Ver pacote": as figurinhas do pacote da empresa de onde veio a
 * figurinha recebida. Uma ida no clique. Cada uma com a estrela (favoritar) e
 * o "+" (adicionar às minhas).
 */
export default function VerPacote({ pacoteId, aoFechar }: { pacoteId: number; aoFechar: () => void }) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [ocupado, setOcupado] = useState<number | null>(null)
  const pacote = useQuery({
    queryKey: chavePacote(eu, pacoteId),
    queryFn: () => figurinhasDoPacote(pacoteId),
    enabled: eu !== '',
    ...SEM_RELEITURA,
  })

  function mudar(f: Figurinha, acao: 'adicionar' | 'favoritar' | 'desfavoritar') {
    setOcupado(f.id)
    acaoFigurinha(f.id, acao)
      .then((r) => {
        clienteQuery.setQueryData<Figurinha[]>(chavePacote(eu, pacoteId), (lista) =>
          lista?.map((x) => (x.id === f.id ? { ...x, minha: r.minha, favorita: r.favorita } : x)),
        )
        clienteQuery.removeQueries({ queryKey: chaveFigurinhas(eu), predicate: (q) => q.queryKey[3] !== 'pacote' })
      })
      .catch((e: Error) => notificar({ titulo: 'Não deu certo', descricao: e.message, tom: 'danificado' }))
      .finally(() => setOcupado(null))
  }

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo="Pacote da empresa"
      descricao="Toque na estrela para favoritar ou no + para pôr nas suas figurinhas."
      rodape={
        <Botao variante="secundaria" onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="flex h-[min(60dvh,26rem)] flex-col">
        {pacote.isPending && <p className="p-6 text-center text-sm text-texto-suave">Carregando…</p>}
        {pacote.isError && <p className="p-6 text-center text-sm text-danificado-texto">{pacote.error.message}</p>}
        {pacote.data && (
          <GradeFigurinhas
            itens={pacote.data}
            colunas={4}
            aoTocar={(f) => mudar(f, f.favorita ? 'desfavoritar' : 'favoritar')}
            rotuloDoItem={(f) => (f.favorita ? 'Tirar a figurinha das favoritas' : 'Favoritar a figurinha')}
            vazio={<p className="p-6 text-center text-sm text-texto-suave">Este pacote está vazio.</p>}
            extra={(f) => (
              <span className="absolute top-0 right-0 flex flex-col gap-0.5">
                <span
                  aria-hidden
                  className={cn('inline-flex size-6 items-center justify-center rounded-full bg-superficie shadow-sm', ocupado === f.id && 'opacity-50')}
                >
                  <Star className={cn('size-3.5', f.favorita ? 'fill-acao text-acao-ativa' : 'text-texto-suave')} />
                </span>
                {!f.minha && (
                  <button
                    type="button"
                    onClick={() => mudar(f, 'adicionar')}
                    disabled={ocupado === f.id}
                    aria-label="Adicionar às minhas figurinhas"
                    className="toque-seguro inline-flex size-6 items-center justify-center rounded-full bg-superficie text-texto shadow-sm"
                  >
                    <Plus aria-hidden className="size-3.5" />
                  </button>
                )}
              </span>
            )}
          />
        )}
      </div>
    </Modal>
  )
}
