import { useState } from 'react'
import { Building2, Copy, Mail, MessageCircle, Phone, UserRound, UserX } from 'lucide-react'
import { useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { abrirParticular } from '../api'
import { useChamadas } from '../chamadas/contexto'
import { AvatarChat } from '../componentes/AvatarChat'
import { useContextoConversa } from '../grupos/contextoConversa'
import { MensagemApagada } from '../mensagem/corpos'
import type { PropsCorpo } from '../mensagem/porTipo'
import { linkWhatsApp, telefoneNaTela } from './formato'
import { pessoaEscolhida } from './pessoasEscolhidas'

const botao =
  'inline-flex min-h-toque-md items-center justify-center gap-1.5 rounded-dm border border-current/40 px-3 text-sm font-semibold hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco disabled:opacity-50'

/**
 * O cartão do contato na conversa (SESSAO-70).
 * Da plataforma: foto, nome e setor (do cadastro, na mesma leitura da página)
 * + "Conversar" (abre ou cria a particular) e "Ligar" (só com a chave
 * Chamadas ligada). Pessoa que saiu: "não está mais ativa", sem botões.
 * De fora: nome, empresa, telefone e e-mail + "Copiar", "Abrir no WhatsApp"
 * e "Enviar e-mail". Carregado só quando a conversa tem um contato.
 */
export default function MensagemContato({ mensagem }: PropsCorpo) {
  if (mensagem.apagada_em) return <MensagemApagada />
  const dados = (mensagem.dados ?? {}) as Record<string, string | undefined>
  return dados.usuario_id ? <DaPlataforma mensagem={mensagem} usuarioId={dados.usuario_id} /> : <DeFora mensagem={mensagem} dados={dados} />
}

function DaPlataforma({ mensagem, usuarioId }: { mensagem: PropsCorpo['mensagem']; usuarioId: string }) {
  const ctx = useContextoConversa()
  const chamadas = useChamadas()
  const notificar = useNotificacao()
  const [abrindo, setAbrindo] = useState<'conversar' | 'ligar' | null>(null)
  // a bolha que ainda está saindo usa a pessoa que EU escolhi (sem ir ao servidor)
  const local = pessoaEscolhida(usuarioId)
  const cartao =
    mensagem.contato ??
    (local ? { usuario_id: local.id, nome: local.nome, foto_caminho: local.foto_caminho, ativo: true, funcao: null } : null)
  const nome = cartao?.nome ?? 'Contato'
  const ativo = cartao?.ativo !== false && !!cartao
  const souEu = ctx?.eu === usuarioId
  const podeLigar = !!chamadas && !chamadas.souTablet && !souEu

  async function abrir(acao: 'conversar' | 'ligar') {
    setAbrindo(acao)
    try {
      const conversaId = await abrirParticular(usuarioId)
      if (acao === 'conversar') {
        ctx?.abrirConversa?.(conversaId)
      } else {
        chamadas?.ligar({ conversa_id: conversaId, tipo: 'particular', titulo: nome, foto_caminho: cartao?.foto_caminho ?? null }, false)
      }
    } catch (e) {
      notificar({ titulo: 'Não deu para abrir a conversa', descricao: (e as Error).message, tom: 'atencao' })
    } finally {
      setAbrindo(null)
    }
  }

  return (
    <div className="flex min-w-[min(15rem,70vw)] flex-col gap-2" aria-label={`Contato: ${nome}`} role="group">
      <div className="flex items-center gap-3">
        <AvatarChat nome={nome} foto={cartao?.foto_caminho ?? null} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{nome}</p>
          {ativo ? (
            <p className="truncate text-xs opacity-80">{cartao?.funcao ?? 'Pessoa da plataforma'}</p>
          ) : (
            <p className="flex items-center gap-1 text-xs opacity-80">
              <UserX aria-hidden className="size-3.5" />
              {cartao ? 'Não está mais ativa na plataforma' : 'Carregando o contato…'}
            </p>
          )}
        </div>
      </div>
      {ativo && !souEu && !mensagem.local && (ctx?.abrirConversa || podeLigar) && (
        <div className="flex flex-wrap gap-1.5 border-t border-current/20 pt-2">
          {ctx?.abrirConversa && (
            <button type="button" className={botao} disabled={abrindo !== null} onClick={() => void abrir('conversar')}>
              <MessageCircle aria-hidden className="size-4" />
              {abrindo === 'conversar' ? 'Abrindo…' : 'Conversar'}
            </button>
          )}
          {podeLigar && (
            <button type="button" className={botao} disabled={abrindo !== null} onClick={() => void abrir('ligar')}>
              <Phone aria-hidden className="size-4" />
              {abrindo === 'ligar' ? 'Ligando…' : 'Ligar'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function DeFora({ mensagem, dados }: { mensagem: PropsCorpo['mensagem']; dados: Record<string, string | undefined> }) {
  const notificar = useNotificacao()
  const nome = mensagem.texto ?? 'Contato'
  const tel = dados.telefone
  const email = dados.email

  function copiar() {
    const texto = [nome, dados.empresa, tel ? telefoneNaTela(tel) : null, email].filter(Boolean).join('\n')
    if (!navigator.clipboard) {
      notificar({ titulo: 'Este navegador não deixa copiar daqui', descricao: 'Selecione o texto do cartão e copie pelo menu do aparelho.', tom: 'atencao' })
      return
    }
    navigator.clipboard
      .writeText(texto)
      .then(() => notificar({ titulo: 'Contato copiado', tom: 'perfeito' }))
      .catch(() =>
        notificar({
          titulo: 'O navegador não deixou copiar',
          descricao: 'Libere a área de transferência para este site nas permissões do navegador, ou selecione o texto e copie.',
          tom: 'atencao',
        }),
      )
  }

  return (
    <div className="flex min-w-[min(15rem,70vw)] flex-col gap-2" aria-label={`Contato: ${nome}`} role="group">
      <div className="flex items-center gap-3">
        <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-etiqueta-ciano-fundo text-etiqueta-ciano-texto">
          <UserRound className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold">{nome}</p>
          {dados.empresa && (
            <p className="flex items-center gap-1 text-xs opacity-80">
              <Building2 aria-hidden className="size-3.5 shrink-0" />
              <span className="min-w-0 break-words">{dados.empresa}</span>
            </p>
          )}
        </div>
      </div>
      <dl className="flex flex-col gap-0.5 text-sm">
        {tel && (
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Telefone</dt>
            <Phone aria-hidden className="size-3.5 shrink-0 opacity-80" />
            <dd className="tabular-nums select-all">{telefoneNaTela(tel)}</dd>
          </div>
        )}
        {email && (
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">E-mail</dt>
            <Mail aria-hidden className="size-3.5 shrink-0 opacity-80" />
            <dd className="min-w-0 break-all select-all">{email}</dd>
          </div>
        )}
      </dl>
      {!mensagem.local && (
        <div className="flex flex-wrap gap-1.5 border-t border-current/20 pt-2">
          <button type="button" className={botao} onClick={copiar}>
            <Copy aria-hidden className="size-4" />
            Copiar
          </button>
          {tel && (
            <a className={cn(botao, 'no-underline')} href={linkWhatsApp(tel)} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden className="size-4" />
              Abrir no WhatsApp
            </a>
          )}
          {email && (
            <a className={cn(botao, 'no-underline')} href={`mailto:${email}`}>
              <Mail aria-hidden className="size-4" />
              Enviar e-mail
            </a>
          )}
        </div>
      )}
    </div>
  )
}
