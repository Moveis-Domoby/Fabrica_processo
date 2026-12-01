import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { definirConfigChat, lerConfigChat } from '@/chat/grupos/api'
import type { ConfigChat as Config } from '@/chat/grupos/tipos'
import { textoCarregando } from '@/chat/grupos/carregando'

const OPCOES: { valor: Config['criar_grupos']; titulo: string; ajuda: string }[] = [
  { valor: 'lideres', titulo: 'Líderes e administradores', ajuda: 'Como é hoje: quem lidera um setor e os administradores criam grupos.' },
  { valor: 'todos', titulo: 'Todas as pessoas', ajuda: 'Qualquer pessoa ativa cria grupos (e administra os que criar).' },
]

/**
 * Configurações → Chat (SESSAO-65 · P2): o administrador escolhe quem cria
 * grupos. Os canais de avisos são sempre criados só pelo administrador. A tela
 * numa leitura; cada toque grava na hora (e vai para a trilha de atividade).
 */
export function ConfigChat() {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const config = useQuery({ queryKey: ['chat-config'], queryFn: lerConfigChat })
  const mudar = useMutation({
    mutationFn: definirConfigChat,
    onSuccess: (novo) => {
      clienteQuery.setQueryData(['chat-config'], novo)
      notificar({ titulo: 'Configuração do chat salva', tom: 'perfeito' })
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })
  const atual = config.data?.criar_grupos

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <CabecalhoDaTela titulo="Chat" icone={<MessageCircle />} />
      <section className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
        <h2 className="text-base font-semibold text-texto">Quem pode criar grupos</h2>
        {config.isPending && <p className="text-sm text-texto-fraco">{textoCarregando(config)}</p>}
        {config.isError && <p className="text-sm text-danificado-texto">{config.error.message}</p>}
        {config.data && !config.data.sou_admin && (
          <p className="text-sm text-texto-suave">Só o administrador muda esta configuração.</p>
        )}
        {config.data && (
          <fieldset className="flex flex-col gap-2" disabled={!config.data.sou_admin || mudar.isPending}>
            <legend className="sr-only">Quem pode criar grupos</legend>
            {OPCOES.map((o) => (
              <label
                key={o.valor}
                className={cn(
                  'flex min-h-toque-md cursor-pointer items-start gap-3 rounded-dm border px-3 py-2',
                  atual === o.valor ? 'border-acao-ativa bg-superficie-sutil' : 'border-borda',
                )}
              >
                <input
                  type="radio"
                  name="criar-grupos"
                  checked={atual === o.valor}
                  onChange={() => mudar.mutate(o.valor)}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--dm-acao)]"
                />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-texto">{o.titulo}</span>
                  <span className="text-xs text-texto-suave">{o.ajuda}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <p className="text-xs text-texto-fraco">
          Canais de avisos (para comunicar a empresa ou setores) são criados só pelo administrador, no “+” da lista de conversas.
        </p>
      </section>
    </div>
  )
}

export default ConfigChat
