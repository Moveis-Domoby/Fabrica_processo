import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, HardDrive, RotateCw } from 'lucide-react'
import { Botao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { buscarEspaco } from '@/chat/midia/api'
import { tamanhoLegivel } from '@/chat/midia/limites'

/**
 * Configurações → Espaço dos arquivos (SESSAO-61 · P19, só admin): quanto
 * cada armário de arquivos usa (o chat, os anexos dos cards, as fotos…), o
 * total contra o 1 GB do plano gratuito — com alerta a partir de 80% — e o
 * banco contra os 500 MB. Uma leitura ao abrir; "Atualizar" lê de novo.
 */
const NOMES: Record<string, string> = {
  'plt-chat': 'Chat (fotos, vídeos, documentos e áudios)',
  'plt-anexos': 'Anexos dos cards',
  'plt-imagens': 'Fotos (perfil, produtos, caminhões)',
  // SESSAO-67 (auditoria): os armários que faltavam; o nome cru nunca aparece
  'plt-figurinhas': 'Figurinhas do chat',
  'plt-sugestoes': 'Sugestões de melhoria',
}

function Barra({ usado, limite, rotulo }: { usado: number; limite: number; rotulo: string }) {
  const fracao = Math.min(1, usado / Math.max(1, limite))
  const alerta = fracao >= 0.8
  const pct = Math.round(fracao * 100)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-texto">{rotulo}</span>
        <span className="text-sm text-texto-suave tabular-nums">
          {tamanhoLegivel(usado)} de {tamanhoLegivel(limite)} · {pct}%
        </span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-superficie-sutil"
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className={cn('h-full rounded-full', alerta ? 'bg-atencao-forte' : 'bg-perfeito-forte')} style={{ width: `${Math.max(1, pct)}%` }} />
      </div>
      <p className={cn('flex items-center gap-1.5 text-xs', alerta ? 'text-atencao-texto' : 'text-perfeito-texto')}>
        {alerta ? <AlertTriangle aria-hidden className="size-4" /> : <CheckCircle2 aria-hidden className="size-4" />}
        {alerta
          ? 'Passou de 80%: hora de conversar sobre limpar arquivos antigos ou mudar de plano.'
          : 'Folga boa.'}
      </p>
    </div>
  )
}

export function EspacoArquivos() {
  const espaco = useQuery({ queryKey: ['espaco-arquivos'], queryFn: buscarEspaco, staleTime: 60_000 })
  const e = espaco.data
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Espaço dos arquivos"
        icone={<HardDrive />}
        rotuloAjuda="Sobre o espaço dos arquivos"
        ajuda={
          <>
            Quanto os arquivos guardados na plataforma ocupam do plano gratuito (1 GB para arquivos e 500 MB para os dados).
            Acima de 80% aparece o alerta.
          </>
        }
      >
        <Botao variante="secundaria" icone={<RotateCw />} carregando={espaco.isFetching} onClick={() => void espaco.refetch()}>
          Atualizar
        </Botao>
      </CabecalhoDaTela>

      {espaco.isPending && <p className="text-sm text-texto-fraco">Medindo…</p>}
      {espaco.isError && (
        <div className="flex flex-col items-start gap-2 rounded-dm border border-danificado-borda bg-danificado-fundo p-4">
          <p className="text-sm text-danificado-texto">{espaco.error.message}</p>
          <Botao variante="secundaria" onClick={() => void espaco.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}
      {e && (
        <>
          <section className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-4" aria-label="Totais do plano">
            <Barra usado={e.total_bytes} limite={e.limite_bytes} rotulo="Arquivos (todos os armários)" />
            <Barra usado={e.banco_bytes} limite={e.banco_limite_bytes} rotulo="Dados (o banco)" />
          </section>
          <section className="rounded-dm-lg border border-borda bg-superficie" aria-label="Por armário">
            <h2 className="border-b border-borda px-4 py-2.5 text-sm font-semibold text-texto">Por armário</h2>
            <ul className="divide-y divide-borda">
              {e.baldes.length === 0 && <li className="px-4 py-3 text-sm text-texto-suave">Nenhum arquivo guardado ainda.</li>}
              {e.baldes.map((b) => (
                <li key={b.balde} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <span className="min-w-0 text-sm text-texto">{NOMES[b.balde] ?? 'Outros arquivos'}</span>
                  <span className="text-sm text-texto-suave tabular-nums">
                    {b.arquivos.toLocaleString('pt-BR')} {b.arquivos === 1 ? 'arquivo' : 'arquivos'} · {tamanhoLegivel(b.bytes)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <p className="text-xs text-texto-fraco">
            Medido em {new Date(e.medido_em).toLocaleString('pt-BR')}. Arquivos enviados no chat e não usados em mensagem são apagados sozinhos de madrugada, depois de 24 horas.
          </p>
        </>
      )}
    </div>
  )
}

export default EspacoArquivos
