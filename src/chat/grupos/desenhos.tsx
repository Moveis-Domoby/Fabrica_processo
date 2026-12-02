import { CircleCheck, Eye, Info, Users } from 'lucide-react'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { cn } from '@/lib/cn'
import { horaDaMensagem } from '../formato'
import { MensagemTexto } from '../mensagem/corpos'
import { TextoFormatado } from '../mensagem/formatacao'
import type { PropsCorpo } from '../mensagem/porTipo'
import { useContextoConversa } from './contextoConversa'
import { fraseDoSistema } from './frasesSistema'
import type { DadosSistema } from './tipos'

/**
 * Os desenhos desta frente que entram no registro `porTipo` da fundação
 * (SESSAO-65): a mensagem de sistema (a frase montada aqui, dos dados) e o
 * texto com menções destacadas + o aviso que pede ciência + "visto por N"
 * nos canais de avisos. O da enquete é carregado sob demanda (MensagemEnquete).
 */

/** "Ana adicionou Bruno", "Você agora é administrador" — centralizada e discreta. */
export function MensagemSistemaGrupo({ mensagem }: PropsCorpo) {
  const { perfil } = useSessao()
  const ctx = useContextoConversa()
  const frase = fraseDoSistema(
    mensagem.dados as DadosSistema | null,
    {
      eu: perfil?.id ?? '',
      autorId: mensagem.autor_id,
      autorNome: mensagem.autor_nome,
      ehCanal: ctx?.tipo === 'avisos',
    },
    mensagem.texto,
  )
  return (
    <p className="my-1 flex max-w-[92%] items-center gap-1.5 self-center rounded-full bg-superficie-sutil px-3 py-1 text-center text-xs text-texto-suave">
      {/* SESSAO-67 (auditoria): a frase da gravação já começa com o ⏺ — um ícone só */}
      {(mensagem.dados as DadosSistema | null)?.acao !== 'gravou_chamada' && <Info aria-hidden className="size-3.5 shrink-0" />}
      <span className="min-w-0 break-words">{frase}</span>
      <span className="shrink-0 text-texto-suave tabular-nums">· {horaDaMensagem(mensagem.criada_em)}</span>
    </p>
  )
}

/**
 * O texto (o desenho da fundação) + as menções destacadas + o aviso com
 * "pedir ciência" (o botão grande "Li e estou ciente" e, para quem publicou,
 * "Confirmaram N · ver quem falta") + "Visto por N" nos canais de avisos.
 */
export function MensagemTextoDoGrupo(props: PropsCorpo) {
  const { mensagem, minha } = props
  const ctx = useContextoConversa()
  const dados = (mensagem.dados ?? {}) as { mencoes?: string[]; todos?: boolean; pedir_ciencia?: boolean }
  const temMencao = Boolean(dados.todos) || (dados.mencoes?.length ?? 0) > 0
  const pedeCiencia = dados.pedir_ciencia === true && !mensagem.apagada_em && !mensagem.local
  const ciencia = mensagem.ciencia ?? { qtd: 0, minha: false }
  const pendente = pedeCiencia && !minha && !ciencia.minha

  return (
    <div className="flex flex-col gap-1.5">
      {pedeCiencia && (
        <p
          className={cn(
            'inline-flex items-center gap-1 self-start rounded-full px-2 py-0.5 text-xs font-semibold',
            pendente ? 'bg-atencao-fundo text-atencao-texto' : 'bg-black/10',
          )}
        >
          <CircleCheck aria-hidden className="size-3.5" />
          {pendente ? 'Confirme que leu este aviso' : 'Aviso com confirmação de leitura'}
        </p>
      )}
      {temMencao && !mensagem.apagada_em ? <TextoComMencoes {...props} /> : <MensagemTexto {...props} />}
      {pedeCiencia && ctx && (
        <div className="flex flex-col gap-1.5 pt-0.5">
          {!minha &&
            (ciencia.minha ? (
              <p className="inline-flex items-center gap-1 text-sm font-semibold text-perfeito-texto" role="status">
                <CircleCheck aria-hidden className="size-4" /> Você confirmou
              </p>
            ) : (
              <button
                type="button"
                onClick={() => ctx.confirmarCiencia(mensagem)}
                className="inline-flex min-h-toque-md items-center justify-center gap-2 rounded-dm border-2 border-acao-ativa bg-acao px-4 text-sm font-semibold text-acao-texto hover:brightness-95"
              >
                <CircleCheck aria-hidden className="size-5" /> Li e estou ciente
              </button>
            ))}
          {(minha || ctx.podePublicar) && (
            <button
              type="button"
              onClick={() => ctx.verCiencias(mensagem)}
              className="inline-flex min-h-toque-md items-center gap-1.5 self-start rounded-dm text-xs font-semibold underline underline-offset-2"
            >
              <Users aria-hidden className="size-4" />
              {ciencia.qtd === 1 ? '1 confirmou' : `${ciencia.qtd} confirmaram`} · ver quem falta
            </button>
          )}
        </div>
      )}
      {ctx?.tipo === 'avisos' && typeof mensagem.vistos === 'number' && (
        <p className="inline-flex items-center gap-1 text-xs opacity-75" title="Quantas pessoas já viram este aviso">
          <Eye aria-hidden className="size-3.5" />
          {mensagem.vistos === 1 ? 'Visto por 1' : `Visto por ${mensagem.vistos}`}
        </p>
      )}
    </div>
  )
}

/** O texto com as menções destacadas (o mesmo desenho do texto, com o realce). */
function TextoComMencoes({ mensagem }: PropsCorpo) {
  return <TextoComRealce texto={mensagem.texto ?? ''} />
}

function TextoComRealce({ texto }: { texto: string }) {
  return (
    <div className="text-sm">
      <TextoFormatado texto={texto} mencoes />
    </div>
  )
}
