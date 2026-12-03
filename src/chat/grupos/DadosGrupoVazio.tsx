import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Eye, X } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { EncaixeMidiaDaConversa } from './EncaixeMidiaDaConversa'
import { dadosDoGrupoVazio } from './api'
import { textoCarregando } from './carregando'
import { quandoExcluiu } from './exclusao'

/**
 * SESSAO-71 (o dono, 03/12): os dados de um grupo VAZIO, para o super admin —
 * só leitura: quem criou, quem excluiu e quando, quem eram os membros (até
 * 50) e a mídia. Só no clique (uma leitura).
 */
export function DadosGrupoVazio({
  conversaId,
  aoFechar,
  aoIrPara,
}: {
  conversaId: number
  aoFechar: () => void
  aoIrPara: (mensagemId: number) => void
}) {
  const dados = useQuery({
    queryKey: ['chat-dados-vazio', conversaId],
    queryFn: () => dadosDoGrupoVazio(conversaId),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const d = dados.data
  const fechar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    fechar.current?.focus({ preventScroll: true })
  }, [])
  const coisa = d?.tipo === 'avisos' ? 'canal' : 'grupo'

  return (
    <aside
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.stopPropagation()
          aoFechar()
        }
      }}
      aria-label={`Dados do ${coisa} (só leitura)`}
      className="absolute inset-0 z-20 flex flex-col bg-superficie sm:left-auto sm:w-[min(24rem,100%)] sm:border-l sm:border-borda sm:shadow-xl"
    >
      <header className="flex items-center gap-1.5 border-b border-borda px-2 py-1.5">
        <button
          ref={fechar}
          type="button"
          onClick={aoFechar}
          aria-label="Fechar os dados"
          className="toque-seguro inline-flex h-toque-md w-toque-md items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
        >
          <ArrowLeft aria-hidden className="size-5 sm:hidden" />
          <X aria-hidden className="hidden size-5 sm:block" />
        </button>
        <p className="text-sm font-semibold text-texto">Dados do {coisa}</p>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {dados.isPending && <p className="p-6 text-center text-sm text-texto-suave">{textoCarregando(dados)}</p>}
        {dados.isError && (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <p className="text-sm text-danificado-texto">{dados.error.message}</p>
            <Botao variante="secundaria" onClick={() => void dados.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {d && (
          <div className="flex flex-col">
            <div className="flex flex-col items-center gap-1 px-4 pt-5 pb-4 text-center">
              <p className="text-lg font-semibold break-words text-texto">{d.nome}</p>
              <p className="inline-flex items-center gap-1 rounded-full bg-superficie-sutil px-2 py-0.5 text-xs text-texto">
                <Eye aria-hidden className="size-3.5" /> Só leitura — ninguém mais participa
              </p>
              {d.descricao && <p className="mt-2 w-full text-left text-sm whitespace-pre-wrap break-words text-texto">{d.descricao}</p>}
            </div>
            <section className="flex flex-col gap-1 border-t border-borda px-4 py-3 text-sm text-texto">
              <h3 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">O que aconteceu</h3>
              <p>
                Criado por <span className="font-medium">{d.criada_por_nome ?? 'alguém de antes'}</span> em {quandoExcluiu(d.criada_em)}.
              </p>
              {d.excluida_em ? (
                <p>
                  Excluído por <span className="font-medium">{d.excluida_por_nome ?? 'conta excluída'}</span> em {quandoExcluiu(d.excluida_em)}.
                </p>
              ) : (
                <p>Não foi excluído: todos saíram.</p>
              )}
            </section>
            <section className="flex flex-col gap-2 border-t border-borda px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">
                {d.excluida_em ? 'Quem estava quando foi excluído' : 'Os últimos a sair'} ({d.membros_total})
              </h3>
              <ul className="flex flex-col gap-1">
                {d.membros.map((m) => (
                  <li key={m.usuario_id} className="flex min-h-10 items-center justify-between gap-2 text-sm text-texto">
                    <span className="min-w-0 truncate">{m.nome}</span>
                    {m.papel === 'administrador' && <span className="shrink-0 text-xs text-texto-suave">administrador</span>}
                  </li>
                ))}
                {d.membros_total > d.membros.length && (
                  <li className="text-xs text-texto-suave">e mais {d.membros_total - d.membros.length}</li>
                )}
              </ul>
            </section>
            <section className="flex flex-col gap-2 border-t border-borda px-4 py-3">
              <h3 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">Mídia da conversa</h3>
              <EncaixeMidiaDaConversa conversaId={d.conversa_id} titulo={d.nome ?? ''} aoIrPara={aoIrPara} />
            </section>
          </div>
        )}
      </div>
    </aside>
  )
}
