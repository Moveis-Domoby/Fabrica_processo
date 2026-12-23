import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  Bell,
  Bot,
  Boxes,
  Clock,
  Eye,
  Factory,
  ListChecks,
  MessageSquareText,
  Package,
  Plug,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Truck,
  UserCog,
  Users,
} from 'lucide-react'
import { Campo } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { AREA_DO_DONO, areasDeConfiguracoes } from '@/permissoes/telas'
import type { AbaDaTela, Tela } from '@/permissoes/telas'
import { preCarregar } from '@/navegacao/pedacos'
import { acharNaTela, termosDaBusca } from '@/navegacao/buscaConfiguracoes'
import { PALAVRAS_DAS_TELAS } from '@/permissoes/telasPalavras'

/** O ícone de cada tela (mora aqui, no pedaço desta página — não no pacote inicial). */
const ICONE: Record<string, ReactNode> = {
  '/configuracoes/equipe': <Users />,
  '/configuracoes/cargos': <UserCog />,
  '/configuracoes/avisos': <Bell />,
  '/configuracoes/caminhoes': <Truck />,
  '/configuracoes/mensagens-entrega': <MessageSquareText />,
  '/configuracoes/setores-e-etapas': <Factory />,
  '/configuracoes/tempo': <Clock />,
  '/configuracoes/motivos': <ListChecks />,
  '/configuracoes/etiquetas-e-campos': <Tag />,
  '/configuracoes/integracoes': <Plug />,
  '/configuracoes/minimos-e-reposicao': <Package />,
  '/configuracoes/produtos': <Boxes />,
  '/configuracoes/automacoes': <Bot />,
  '/configuracoes/auditoria': <ScrollText />,
  '/configuracoes/modo-espiao': <Eye />,
}

/** Para onde o cartão leva (a aba, quando a busca achou a palavra numa aba). */
function destino(tela: Tela, aba?: AbaDaTela): string {
  const base = tela.abre ?? tela.rota
  if (!aba) return base
  const [caminho, busca = ''] = base.split('?')
  const parametros = new URLSearchParams(busca)
  parametros.set('aba', aba.valor)
  return `${caminho}?${parametros.toString()}`
}

/**
 * Configurações — a página principal (SESSAO-87; o dono, 17/12 15:57: "a rota
 * principal de configurações mostrando todas as rotas filhas que ela abre,
 * categorizando por áreas"). É a exceção à lei "o pai nunca navega" (decisão do
 * dono): os outros grupos do menu continuam sem página.
 *
 * - As áreas como cartões, cada tela com ícone, nome e a linha do que faz.
 * - Os cartões têm a altura do próprio conteúdo e se encaixam em colunas (o dono,
 *   16:32: "remova esses espaços em branco") — três no computador, uma no celular.
 * - A busca acha pelo nome, pela linha e pelas palavras de dentro da tela (as que
 *   moram junto de cada tela no catálogo), sem acento e sem maiúscula; a palavra de
 *   uma aba leva direto à aba.
 * - NADA vai ao banco: a página se monta pelo catálogo e pelas permissões da sessão.
 */
export function Configuracoes() {
  const { perfil } = useSessao()
  const [busca, setBusca] = useState('')
  const areas = useMemo(() => areasDeConfiguracoes(perfil), [perfil])
  const termos = termosDaBusca(busca)

  const vistas = areas
    .map((a) => ({
      area: a.area,
      itens: a.telas
        .map((tela) => ({ tela, achado: termos.length ? acharNaTela(tela, termos) : {} }))
        .filter((i): i is { tela: Tela; achado: { aba?: AbaDaTela } } => i.achado !== null),
    }))
    .filter((a) => a.itens.length > 0)

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Configurações"
        icone={<Settings />}
        rotuloAjuda="Sobre as configurações"
        ajuda="Todas as telas de configuração, por área. A busca acha pelo nome e pelo que existe dentro de cada tela."
      >
        <div className="mr-auto w-full max-w-md min-w-56 flex-1">
          <Campo
            rotulo="Buscar nas configurações"
            rotuloOculto
            type="search"
            prefixo={<Search />}
            placeholder="Buscar: pausa, PIN, gravação, Tiny…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
      </CabecalhoDaTela>

      {vistas.length === 0 && termos.length > 0 && (
        <p role="status" className="text-sm text-texto-suave">
          Nada encontrado para “{busca.trim()}”.
        </p>
      )}

      {/* colunas: cada cartão com a altura do próprio conteúdo (nada de espaço em branco por dentro) */}
      <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
        {vistas.map(({ area, itens }) => (
          <section
            key={area}
            aria-labelledby={`area-${area}`}
            className="mb-4 flex break-inside-avoid flex-col rounded-dm-lg border border-borda bg-superficie"
          >
            <h2
              id={`area-${area}`}
              className="flex items-center gap-2 px-4 pt-3 pb-1 text-sm font-semibold text-texto"
            >
              {area === AREA_DO_DONO && <ShieldCheck aria-hidden className="size-4 text-texto-suave" />}
              <span className="flex-1">{area}</span>
              {area === AREA_DO_DONO && (
                <span className="rounded-full bg-superficie-sutil px-2 py-0.5 text-xs font-normal text-texto-suave">
                  Só você vê
                </span>
              )}
            </h2>
            <ul className="flex flex-col p-1.5">
              {itens.map(({ tela, achado }) => {
                const para = destino(tela, achado.aba)
                return (
                  <li key={tela.rota}>
                    <Link
                      to={para}
                      onMouseEnter={() => preCarregar(para)}
                      onFocus={() => preCarregar(para)}
                      onTouchStart={() => preCarregar(para)}
                      className="flex min-h-toque-md items-start gap-3 rounded-dm px-2.5 py-2 transition-colors hover:bg-superficie-sutil"
                    >
                      <span aria-hidden className="mt-0.5 text-texto-suave [&>svg]:size-5">
                        {ICONE[tela.rota] ?? <Settings />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium text-texto">
                          {tela.menu?.rotulo}
                          {achado.aba && <span className="font-normal text-texto-suave"> › {achado.aba.rotulo}</span>}
                        </span>
                        {PALAVRAS_DAS_TELAS[tela.rota] && (
                          <span className="text-xs text-texto-suave">{PALAVRAS_DAS_TELAS[tela.rota].descricao}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

export default Configuracoes
