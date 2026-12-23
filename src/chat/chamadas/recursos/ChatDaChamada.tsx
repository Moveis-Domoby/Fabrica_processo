import { Suspense, lazy, memo, useState, useSyncExternalStore } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ContextoChat, ponteChat } from '../../contexto'

// a conversa é a MESMA do chat — o MESMO pedaço do balão (já baixado se o balão abriu;
// nada de pedaço novo que pese na abertura do app)
const ConteudoDoBalao = lazy(() => import('../../componentes/ConteudoDoBalao'))

/**
 * SESSAO-72 — o CHAT DA CHAMADA (o dono, 04/12: "as mensagens enviadas ficam
 * salvas nas mensagens do grupo mesmo, ou no chat privado, para não ter que
 * criar novas dependências"). É a conversa de sempre — a mesma lista, a mesma
 * porta de envio, o mesmo compositor (texto, emoji, anexo, figurinha,
 * enquete). Quem não está na chamada vê tudo na conversa normalmente: não
 * existe chat paralelo, nem tabela nova. Pedaço próprio: só baixa no clique.
 */
export const ID_CHAT_CHAMADA = 'chamada-painel-chat'

/**
 * SESSAO-72b (a revisão 3 da 72: o chat da chamada COMIA LETRAS): a tela da
 * chamada se redesenha a cada segundo (o tempo), a cada troca de quem fala, a
 * cada reação, mão e mudança de rede. Se a letra chega no meio de um desses
 * redesenhos, o campo a recebe mas o rascunho não — e o React devolve o texto
 * anterior. Por isso a conversa é `memo` (só se redesenha se a conversa ou o
 * "fechar" mudarem — a tela passa um "fechar" estável) e lê o estado do chat
 * pela ponte, ASSINANDO: mensagem nova, "digitando" e não lidas continuam
 * chegando sozinhos (pelo cache e pelo estado do chat), sem o relógio.
 */
function ChatDaChamada({ conversaId, aoFechar }: { conversaId: number; aoFechar: () => void }) {
  const estado = useSyncExternalStore(ponteChat.assinar, () => ponteChat.v)
  // "Mandar mensagem" a alguém do grupo abre a conversa dele aqui; voltar = a da chamada
  const [aberta, setAberta] = useState(conversaId)
  return (
    <section id={ID_CHAT_CHAMADA} aria-label="Chat da chamada" className={cn('flex h-full min-h-0 flex-col bg-superficie text-texto')}>
      <header className="flex items-center gap-2 border-b border-borda bg-superficie-sutil px-3 py-1.5">
        <h2 className="flex-1 text-sm font-semibold">Chat da chamada</h2>
        <button
          type="button"
          onClick={aoFechar}
          aria-label="Fechar o chat da chamada"
          className="toque-seguro inline-flex size-9 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie"
        >
          <X aria-hidden className="size-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1">
        {estado ? (
          <ContextoChat.Provider value={estado}>
            <Suspense fallback={<p className="p-6 text-center text-sm text-texto-suave">Abrindo a conversa…</p>}>
              <ConteudoDoBalao
                conversa={aberta}
                aoEscolher={(id) => (id === null ? (aberta === conversaId ? aoFechar() : setAberta(conversaId)) : setAberta(id))}
              />
            </Suspense>
          </ContextoChat.Provider>
        ) : (
          <p className="p-6 text-center text-sm text-texto-suave">
            O chat não está disponível nesta tela. As mensagens da chamada ficam na conversa.
          </p>
        )}
      </div>
    </section>
  )
}

export default memo(ChatDaChamada)
