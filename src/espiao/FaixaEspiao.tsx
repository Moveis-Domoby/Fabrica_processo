import { Suspense, useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { EyeOff, LogIn, LogOut, Trash2 } from 'lucide-react'
import { useNotificacao } from '@/componentes/ui/notificacao-contexto'
import { baixarQuandoParado, pedacoDaCasca } from '@/lib/pedacoDaCasca'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { usePermissao } from '@/permissoes/usePermissao'
import { encerrarTeste, entrarNoTeste, voltarAoReal } from './api'

// SESSAO-90: a janela de confirmação (e a biblioteca de janelas) é pedaço próprio:
// a faixa aparece desde a abertura; a janela, só no "Encerrar e apagar".
const confirmacao = pedacoDaCasca(() => import('@/comercial/components/ModalConfirmacao'), 'ModalConfirmacao')

/**
 * SESSAO-75 · a faixa fixa do modo espião. Dentro de um teste: "Modo espião · só
 * você e os convidados veem isto", com "Voltar ao real" e (só o dono) "Encerrar e
 * apagar". Fora, para quem foi convidado: "Entrar no teste". Cor própria (magenta),
 * que não existe no resto do sistema. Funciona no celular, no tablet e no PC.
 */
export function FaixaEspiao() {
  const { perfil, recarregarPerfil } = useSessao()
  const { pode } = usePermissao()
  const notificar = useNotificacao()
  const [confirmar, setConfirmar] = useState(false)
  const teste = perfil?.espiao ?? null
  const convite = !teste ? (perfil?.espiao_convites ?? [])[0] : undefined
  // quem pode encerrar já tem a janela baixada quando for tocar no botão
  const podeEncerrar = Boolean(teste) && pode('super.espiao')
  useEffect(() => (podeEncerrar ? baixarQuandoParado(confirmacao) : undefined), [podeEncerrar])
  // montada no primeiro toque e mantida depois (a janela fecha com a animação dela)
  const [usouConfirmacao, setUsouConfirmacao] = useState(false)
  if (confirmar && !usouConfirmacao) setUsouConfirmacao(true)

  const gesto = useMutation({
    mutationFn: async (qual: 'voltar' | 'entrar' | 'encerrar') => {
      if (qual === 'voltar') await voltarAoReal()
      if (qual === 'entrar' && convite) await entrarNoTeste(convite)
      if (qual === 'encerrar' && teste) await encerrarTeste(teste)
    },
    onSuccess: async (_d, qual) => {
      setConfirmar(false)
      notificar({
        titulo: qual === 'entrar' ? 'Você entrou no teste' : qual === 'encerrar' ? 'Teste encerrado e apagado' : 'Você voltou ao real',
        tom: 'perfeito',
      })
      // o que muda é o mundo inteiro: a tela recomeça no lugar onde está
      await recarregarPerfil()
      window.location.reload()
    },
    onError: (e) => notificar({ titulo: 'Não deu certo', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })

  if (!teste && !convite) return null
  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b-2 border-espiao-borda bg-espiao-fundo px-3 py-2 text-sm text-espiao-texto"
    >
      <span className="flex items-center gap-2 font-semibold">
        <EyeOff aria-hidden className="size-4 shrink-0" />
        {teste ? 'Modo espião · só você e os convidados veem isto' : 'Você foi convidado para um teste rápido'}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        {teste ? (
          <>
            {!perfil?.espiao_temporaria && (
              <button
                type="button"
                disabled={gesto.isPending}
                onClick={() => gesto.mutate('voltar')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-espiao-borda px-3 font-semibold hover:bg-white/10 disabled:opacity-60"
              >
                <LogOut aria-hidden className="size-4" /> Voltar ao real
              </button>
            )}
            {pode('super.espiao') && (
              <button
                type="button"
                disabled={gesto.isPending}
                onClick={() => setConfirmar(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-espiao-texto px-3 font-semibold text-espiao-fundo hover:opacity-90 disabled:opacity-60"
              >
                <Trash2 aria-hidden className="size-4" /> Encerrar e apagar
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            disabled={gesto.isPending}
            onClick={() => gesto.mutate('entrar')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-espiao-texto px-3 font-semibold text-espiao-fundo hover:opacity-90 disabled:opacity-60"
          >
            <LogIn aria-hidden className="size-4" /> Entrar no teste
          </button>
        )}
      </span>
      {usouConfirmacao && (
        <Suspense fallback={null}>
      <confirmacao.Componente
        aberto={confirmar}
        titulo="Encerrar e apagar este teste?"
        descricao="Tudo o que nasceu no teste some de verdade: cards, mensagens, listas, metas, tarefas, avisos, registros e arquivos, e as contas temporárias com os logins delas. Os convidados voltam ao real. O que é real não muda."
        rotuloConfirmar="Encerrar e apagar"
        perigo
        carregando={gesto.isPending}
        aoConfirmar={() => gesto.mutate('encerrar')}
        aoCancelar={() => setConfirmar(false)}
      />
        </Suspense>
      )}
    </div>
  )
}
