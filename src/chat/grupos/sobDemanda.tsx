import { lazy, Suspense } from 'react'
import type { ComponentProps, ReactNode } from 'react'

/**
 * As telas desta frente que só aparecem no clique (SESSAO-65) entram por
 * aqui, cada uma num pedaço próprio do pacote: o chat abre sem baixá-las
 * (painel "Dados do grupo", novo grupo, novo canal, explorar, votos, quem
 * confirmou, nova enquete). Quem usa só monta quando vai mostrar.
 */
const DadosLazy = lazy(() => import('./DadosDaConversa').then((m) => ({ default: m.DadosDaConversa })))
// SESSAO-71: os dados do grupo vazio (só o super admin) — pedaço próprio
const DadosVazioLazy = lazy(() => import('./DadosGrupoVazio').then((m) => ({ default: m.DadosGrupoVazio })))
const NovoGrupoLazy = lazy(() => import('./ModaisNovosGrupos').then((m) => ({ default: m.ModalNovoGrupo })))
const NovoCanalLazy = lazy(() => import('./ModaisNovosGrupos').then((m) => ({ default: m.ModalNovoCanalAvisos })))
const ExplorarLazy = lazy(() => import('./ModalExplorar').then((m) => ({ default: m.ModalExplorar })))
const VotosLazy = lazy(() => import('./ModaisDaEnquete').then((m) => ({ default: m.ModalVotos })))
const CienciasLazy = lazy(() => import('./ModaisDaEnquete').then((m) => ({ default: m.ModalCiencias })))
const NovaEnqueteLazy = lazy(() => import('./ModaisDaEnquete').then((m) => ({ default: m.ModalNovaEnquete })))

function Espera({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>
}

export function DadosDaConversaSobDemanda(p: ComponentProps<typeof DadosLazy>) {
  return (
    <Suspense
      fallback={
        <aside className="absolute inset-0 z-20 flex items-center justify-center bg-superficie text-sm text-texto-suave sm:left-auto sm:w-[min(24rem,100%)] sm:border-l sm:border-borda">
          Carregando…
        </aside>
      }
    >
      <DadosLazy {...p} />
    </Suspense>
  )
}
export function DadosGrupoVazioSobDemanda(p: ComponentProps<typeof DadosVazioLazy>) {
  return (
    <Suspense
      fallback={
        <aside className="absolute inset-0 z-20 flex items-center justify-center bg-superficie text-sm text-texto-suave sm:left-auto sm:w-[min(24rem,100%)] sm:border-l sm:border-borda">
          Carregando…
        </aside>
      }
    >
      <DadosVazioLazy {...p} />
    </Suspense>
  )
}
export const ModalNovoGrupoSobDemanda = (p: ComponentProps<typeof NovoGrupoLazy>) =>
  p.aberto ? (
    <Espera>
      <NovoGrupoLazy {...p} />
    </Espera>
  ) : null
export const ModalNovoCanalAvisosSobDemanda = (p: ComponentProps<typeof NovoCanalLazy>) =>
  p.aberto ? (
    <Espera>
      <NovoCanalLazy {...p} />
    </Espera>
  ) : null
export const ModalExplorarSobDemanda = (p: ComponentProps<typeof ExplorarLazy>) =>
  p.aberto ? (
    <Espera>
      <ExplorarLazy {...p} />
    </Espera>
  ) : null
export const ModalVotosSobDemanda = (p: ComponentProps<typeof VotosLazy>) =>
  p.mensagem ? (
    <Espera>
      <VotosLazy {...p} />
    </Espera>
  ) : null
export const ModalCienciasSobDemanda = (p: ComponentProps<typeof CienciasLazy>) =>
  p.mensagem ? (
    <Espera>
      <CienciasLazy {...p} />
    </Espera>
  ) : null
export const ModalNovaEnqueteSobDemanda = (p: ComponentProps<typeof NovaEnqueteLazy>) =>
  p.aberto ? (
    <Espera>
      <NovaEnqueteLazy {...p} />
    </Espera>
  ) : null
