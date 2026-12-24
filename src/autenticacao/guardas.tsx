import { Navigate, Outlet, useLocation } from 'react-router'
import { Loader2, ShieldAlert } from 'lucide-react'
import { Botao } from '@/componentes/ui/Botao'
import { casaDaPessoa, podeAbrir } from '@/permissoes/telas'
import { useSessao } from './sessao-contexto'

function TelaCarregando() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <Loader2 aria-hidden className="size-8 animate-spin text-texto-fraco" />
      <span className="sr-only">Carregando…</span>
    </div>
  )
}

/** Conta de auth sem cadastro ativo na plataforma: não acessa NADA (SESSAO-03). */
function ContaSemAcesso() {
  const { sair } = useSessao()
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <ShieldAlert aria-hidden className="size-12 text-atencao-forte" />
      <h1 className="text-xl">Conta sem acesso</h1>
      <p className="text-texto-suave">
        Esta conta não tem cadastro ativo na plataforma. Fale com a liderança para ser cadastrado —
        o acesso só nasce pela mão de um admin ou gestor.
      </p>
      <Botao variante="secundaria" onClick={() => void sair()}>
        Sair desta conta
      </Botao>
    </div>
  )
}

/**
 * O guarda de TODAS as telas (SESSAO-74): a permissão de cada endereço está em
 * `@/permissoes/telas`. Sem a permissão, a URL direta leva para a casa da pessoa.
 * A conta de modo (tablet, TV, entregador) vive presa à tela dela. Enquanto a
 * senha padrão não for trocada, toda rota leva para a troca (D-21).
 * O front só esconde — quem nega o dado de verdade é o banco.
 */
export function RotaProtegida() {
  const { carregando, sessao, perfil } = useSessao()
  const { pathname } = useLocation()

  if (carregando) return <TelaCarregando />
  if (!sessao) return <Navigate to="/entrar" replace />
  if (!perfil) return <ContaSemAcesso />
  if (perfil.senha_padrao && pathname !== '/trocar-senha') return <Navigate to="/trocar-senha" replace />
  // a barra no fim do endereço não muda a tela
  if (!podeAbrir(perfil, pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname))
    return <Navigate to={casaDaPessoa(perfil)} replace />
  return <Outlet />
}
