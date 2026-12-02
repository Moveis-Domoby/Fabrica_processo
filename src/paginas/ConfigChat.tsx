import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellRing, CircleCheck, CircleOff, MessageCircle, Phone, Video } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { definirConfigChat, lerConfigChat } from '@/chat/grupos/api'
import type { ConfigChat as Config } from '@/chat/grupos/tipos'
import { textoCarregando } from '@/chat/grupos/carregando'
import { definirRecursos, useRecursosChat } from '@/chat/recursos'
import { desligarRecurso, ligarRecurso } from '@/chat/recursosAcoes'
import type { RecursoChat } from '@/chat/recursos'

const OPCOES: { valor: Config['criar_grupos']; titulo: string; ajuda: string }[] = [
  { valor: 'todos', titulo: 'Todas as pessoas', ajuda: 'Padrão: qualquer pessoa ativa cria grupos (e administra os que criar).' },
  { valor: 'lideres', titulo: 'Líderes e administradores', ajuda: 'Só quem lidera um setor e os administradores criam grupos.' },
]

/** SESSAO-68: as três chaves que dependem de conta externa (nascem desligadas). */
const CHAVES: { recurso: RecursoChat; titulo: string; ajuda: string; icone: ReactNode }[] = [
  {
    recurso: 'chamadas',
    titulo: 'Chamadas de voz e vídeo',
    ajuda: 'Os botões de ligar aparecem nas conversas. Só liga quando a conta das chamadas estiver criada.',
    icone: <Phone aria-hidden className="size-5" />,
  },
  {
    recurso: 'gravacao',
    titulo: 'Gravação das chamadas',
    ajuda: 'O botão "Gravar" aparece na chamada. Precisa das chamadas ligadas e da automação da gravação configurada.',
    icone: <Video aria-hidden className="size-5" />,
  },
  {
    recurso: 'avisos',
    titulo: 'Avisos com o sistema fechado',
    ajuda: 'Cada pessoa pode receber mensagens e chamadas no celular ou no computador mesmo com a plataforma fechada.',
    icone: <BellRing aria-hidden className="size-5" />,
  },
]

/**
 * Configurações → Chat (SESSAO-65 · P2): o administrador escolhe quem cria
 * grupos. Os canais de avisos são sempre criados só pelo administrador. A tela
 * numa leitura; cada toque grava na hora (e vai para a trilha de atividade).
 * ↩️ SESSAO-68 (o dono, 02/12): o padrão de quem cria grupos é "todas as
 * pessoas"; e as três chaves (Chamadas, Gravação, Avisos com o sistema
 * fechado) — desligadas até a conta externa existir; ligar passa pela função
 * do servidor que confere a conta; desligar é direto.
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
  const recursos = useRecursosChat()
  const [mexendo, setMexendo] = useState<RecursoChat | null>(null)
  // a leitura desta tela já traz as três chaves: o cache do app fica igual ao banco
  const recursosLidos = (config.data as { recursos?: unknown } | undefined)?.recursos
  useEffect(() => {
    if (recursosLidos !== undefined) definirRecursos(clienteQuery, recursosLidos)
  }, [recursosLidos, clienteQuery])
  const trocar = useMutation({
    mutationFn: ({ recurso, ligar }: { recurso: RecursoChat; ligar: boolean }) =>
      ligar ? ligarRecurso(recurso) : desligarRecurso(recurso),
    onMutate: ({ recurso }) => setMexendo(recurso),
    onSettled: () => setMexendo(null),
    onSuccess: (novo, { ligar, recurso }) => {
      definirRecursos(clienteQuery, novo)
      // SESSAO-68: o "posso ligar" de cada conversa vem da lista; a chave das
      // chamadas mudou → a lista guardada fica velha (só neste gesto do admin)
      if (recurso === 'chamadas') void clienteQuery.invalidateQueries({ queryKey: ['chat'], refetchType: 'none' })
      const nome = CHAVES.find((c) => c.recurso === recurso)?.titulo ?? 'A chave'
      notificar({ titulo: ligar ? `${nome}: ligada` : `${nome}: desligada`, tom: 'perfeito' })
    },
    onError: (e: Error, { ligar }) =>
      notificar({ titulo: ligar ? 'Não deu para ligar' : 'Não deu para desligar', descricao: e.message, tom: 'danificado' }),
  })
  const souAdmin = config.data?.sou_admin === true

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <CabecalhoDaTela titulo="Chat" icone={<MessageCircle />} />
      <section className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
        <h2 className="text-base font-semibold text-texto">Quem pode criar grupos</h2>
        {config.isPending && <p className="text-sm text-texto-suave">{textoCarregando(config)}</p>}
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
        <p className="text-xs text-texto-suave">
          Canais de avisos (para comunicar a empresa ou setores) são criados só pelo administrador, no “+” da lista de conversas.
        </p>
      </section>
      {config.data && (
        <section className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4" aria-labelledby="chaves-chat">
          <h2 id="chaves-chat" className="text-base font-semibold text-texto">
            Chamadas e avisos
          </h2>
          <p className="text-sm text-texto-suave">
            Desligada, a parte some para todos: nenhum botão e nada a mais baixado nos aparelhos.
          </p>
          <ul className="flex flex-col gap-2">
            {CHAVES.map((c) => {
              const ligada = recursos[c.recurso]
              const precisaChamadas = c.recurso === 'gravacao' && !recursos.chamadas
              const ocupado = mexendo === c.recurso
              return (
                <li key={c.recurso} className="flex flex-wrap items-center gap-3 rounded-dm border border-borda px-3 py-2">
                  <span className="text-texto-suave">{c.icone}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium text-texto">{c.titulo}</span>
                    <span className="text-xs text-texto-suave">
                      {precisaChamadas && !ligada ? 'Ligue as chamadas antes da gravação.' : c.ajuda}
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 inline-flex items-center gap-1 text-xs font-medium',
                        ligada ? 'text-perfeito-texto' : 'text-texto-suave',
                      )}
                    >
                      {ligada ? <CircleCheck aria-hidden className="size-3.5" /> : <CircleOff aria-hidden className="size-3.5" />}
                      {ligada ? 'Ligada' : 'Desligada'}
                    </span>
                  </span>
                  {souAdmin && (
                    <Botao
                      role="switch"
                      aria-checked={ligada}
                      // SESSAO-68 (portão, acessibilidade): o nome começa pelo que se vê no botão
                      aria-label={`${ocupado ? (ligada ? 'Desligando' : 'Conferindo') : ligada ? 'Desligar' : 'Ligar'}: ${c.titulo}`}
                      variante={ligada ? 'secundaria' : 'primaria'}
                      disabled={ocupado || trocar.isPending || (precisaChamadas && !ligada)}
                      onClick={() => trocar.mutate({ recurso: c.recurso, ligar: !ligada })}
                    >
                      {ocupado ? (ligada ? 'Desligando…' : 'Conferindo…') : ligada ? 'Desligar' : 'Ligar'}
                    </Botao>
                  )}
                </li>
              )
            })}
          </ul>
          {!souAdmin && <p className="text-sm text-texto-suave">Só o administrador liga ou desliga estas chaves.</p>}
        </section>
      )}
    </div>
  )
}

export default ConfigChat
