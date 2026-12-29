import { Suspense, lazy } from 'react'
import type { ComponentType } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import { Layout } from '@/componentes/Layout'
import { ProvedorNotificacao } from '@/componentes/ui/Notificacao'
import { ProvedorSessao } from '@/autenticacao/ProvedorSessao'
import { RotaProtegida } from '@/autenticacao/guardas'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { casaDaPessoa, soAsMinhasEntregas, telasDoMenu } from '@/permissoes/telas'
import {
  ROTAS_ANTIGAS_DE_CONFIGURACOES,
  ROTAS_ANTIGAS_DE_DASHBOARDS,
  destinoDoEnderecoAntigo,
} from '@/navegacao/enderecosAntigos'
// SESSAO-63: as chamadas ficam na raiz, acima das rotas (a chamada segue navegando)
import { ProvedorChamadas } from '@/chat/chamadas/ProvedorChamadas'

/**
 * SESSAO-32 (Lei §9 — o pacote dividido por tela): cada tela é um pedaço
 * próprio, baixado quando a pessoa a abre (e guardado pelo navegador: o nome do
 * arquivo muda a cada versão). No pacote inicial fica só a casca — menu, sino,
 * chat, a bolinha — e o login. Antes: 1,47 MB (≈ 396 KB comprimidos) de uma vez.
 */
function pagina<M extends Record<string, unknown>>(carregar: () => Promise<M>, nome: keyof M) {
  return lazy(() => carregar().then((m) => ({ default: m[nome] as ComponentType })))
}
// SESSAO-90: a tela de entrar (com a recuperação de senha e o teclado do PIN) é pedaço
// próprio — quem já está logado não paga por ela; quem não está, o main.tsx já pede
// junto com a casca (sem sessão guardada no aparelho).
const Entrar = pagina(() => import('@/paginas/Entrar'), 'Entrar')
const MeuPainel = pagina(() => import('@/paginas/MeuPainel'), 'MeuPainel')
const Convite = pagina(() => import('@/paginas/Convite'), 'Convite')
const TrocarSenha = pagina(() => import('@/paginas/TrocarSenha'), 'TrocarSenha')
const Equipe = pagina(() => import('@/paginas/Equipe'), 'Equipe')
const TelaSetor = pagina(() => import('@/paginas/TelaSetor'), 'TelaSetor')
const ControleTempo = pagina(() => import('@/paginas/ControleTempo'), 'ControleTempo')
const VisaoDoDia = pagina(() => import('@/paginas/dashboards/VisaoDoDia'), 'VisaoDoDia')
const Avisos = pagina(() => import('@/paginas/Avisos'), 'Avisos')
// SESSAO-43: a tela Tempos de produção (absorveu "Tempo por setor") e o Modo TV
const TemposProducao = pagina(() => import('@/paginas/dashboards/TemposProducao'), 'TemposProducao')
const ModoTv = pagina(() => import('@/paginas/dashboards/ModoTv'), 'ModoTv')
// SESSAO-39 (D-176): o painel de motivos
const Motivos = pagina(() => import('@/paginas/dashboards/Motivos'), 'Motivos')
const Expedicao = pagina(() => import('@/paginas/Expedicao'), 'Expedicao')
const Rotas = pagina(() => import('@/paginas/Rotas'), 'Rotas')
const Afazeres = pagina(() => import('@/paginas/Afazeres'), 'Afazeres')
const AfazeresDoTime = pagina(() => import('@/paginas/AfazeresDoTime'), 'AfazeresDoTime')
const ClassificacaoProdutos = pagina(
  () => import('@/paginas/ClassificacaoProdutos'),
  'ClassificacaoProdutos',
)
// SESSAO-88: Fábrica › Produtos › Modelos (os modelos do FACTORY)
const ProdutosModelos = pagina(() => import('@/paginas/ProdutosModelos'), 'ProdutosModelos')
// SESSAO-89: o 3D do modelo — um pedaço próprio, baixado só no clique (o JS inicial não cresce)
const ProdutosModelo3D = pagina(() => import('@/paginas/ProdutosModelo3D'), 'ProdutosModelo3D')
const Auditoria = pagina(() => import('@/paginas/Auditoria'), 'Auditoria')
const ModoEspiao = pagina(() => import('@/paginas/ModoEspiao'), 'ModoEspiao')
const Automacoes = pagina(() => import('@/paginas/Automacoes'), 'Automacoes')
// SESSAO-87: a página principal de Configurações (por áreas) e Integrações (tudo o que liga e desliga)
const Configuracoes = pagina(() => import('@/paginas/Configuracoes'), 'Configuracoes')
const Integracoes = pagina(() => import('@/paginas/Integracoes'), 'Integracoes')
// SESSAO-87: "Utilitários" virou Motivos e Etiquetas e campos
const ConfigMotivos = pagina(() => import('@/paginas/Cadastros'), 'ConfigMotivos')
const ConfigEtiquetasCampos = pagina(() => import('@/paginas/Cadastros'), 'ConfigEtiquetasCampos')
const Estrutura = pagina(() => import('@/paginas/Estrutura'), 'Estrutura')
// D-202 (28/10): os avisos que cada pessoa recebe.
const ConfigAvisos = pagina(() => import('@/paginas/ConfigAvisos'), 'ConfigAvisos')
const MeuPerfil = pagina(() => import('@/paginas/MeuPerfil'), 'MeuPerfil')
const Chat = pagina(() => import('@/paginas/Chat'), 'Chat')
// SESSAO-60: as mensagens favoritas (filha do chat, pai→filho)
const ChatFavoritas = pagina(() => import('@/paginas/ChatFavoritas'), 'ChatFavoritas')
// SESSAO-62: minhas figurinhas e os pacotes (filha do chat, pai→filho)
const ChatFigurinhas = pagina(() => import('@/paginas/ChatFigurinhas'), 'ChatFigurinhas')
const Estoque = pagina(() => import('@/paginas/Estoque'), 'Estoque')
// SESSAO-74: cargos e permissões (a árvore Área › Tela › Ação)
const Cargos = pagina(() => import('@/paginas/Cargos'), 'Cargos')
const Danificados = pagina(() => import('@/paginas/Danificados'), 'Danificados')
const Caminhoes = pagina(() => import('@/paginas/Caminhoes'), 'Caminhoes')
const ConfigMensagensEntrega = pagina(() => import('@/paginas/ConfigMensagensEntrega'), 'ConfigMensagensEntrega')
const ProducaoSetor = pagina(() => import('@/navegacao/ProducaoSetor'), 'ProducaoSetor')
const RedirecionarSetorAntigo = pagina(
  () => import('@/navegacao/ProducaoSetor'),
  'RedirecionarSetorAntigo',
)
const PainelRecompra = pagina(() => import('@/comercial/paginas/PainelRecompra'), 'PainelRecompra')
// SESSAO-82: a tela dos vendedores (a programação da rota anônima e a simulação)
const PainelVendedor = pagina(() => import('@/comercial/paginas/PainelVendedor'), 'PainelVendedor')
const DashboardComercial = pagina(
  () => import('@/comercial/paginas/DashboardComercial'),
  'DashboardComercial',
)
const ListasDisparoIndice = pagina(
  () => import('@/comercial/paginas/ListasDisparoIndice'),
  'ListasDisparoIndice',
)
const ListaDetalhe = pagina(() => import('@/comercial/paginas/ListaDetalhe'), 'ListaDetalhe')
// SESSAO-46 (D-260): Tech → Sugestão de melhoria — o quadro que todos acompanham.
const SugestaoMelhoria = pagina(() => import('@/paginas/SugestaoMelhoria'), 'SugestaoMelhoria')

// O mapa (Leaflet, ~150 kB) só vem quando a Programação abre — o resto do
// sistema não paga por ele (SESSAO-28; pendência anotada na SESSAO-15).
const Programacao = lazy(() =>
  import('@/paginas/Programacao').then((m) => ({ default: m.Programacao })),
)
// SESSAO-30 (D-115): a tela do entregador — pedaço próprio do pacote (Lei §9).
const EntregasDoDia = lazy(() =>
  import('@/paginas/EntregasDoDia').then((m) => ({ default: m.EntregasDoDia })),
)
// ↩️ 14/10 (D-134): a área Pedidos — pedaço próprio do pacote (Lei §9).
const TodosOsPedidos = lazy(() =>
  import('@/pedidos/PaginaPedidos').then((m) => ({ default: m.TodosOsPedidos })),
)
const PedidosCancelados = lazy(() =>
  import('@/pedidos/PaginaPedidos').then((m) => ({ default: m.PedidosCancelados })),
)
const carregandoPedidos = <p className="text-sm text-texto-fraco">Carregando os pedidos…</p>

/**
 * ↪️ D-121 (09/10, pedido do dono): para a logística, "Entregas do dia" virou
 * aba de ROTAS → Entregas — o endereço antigo leva para lá. A rota própria
 * ficou para quem vê só as entregas das próprias rotas (D-115).
 */
function EntregasDoEntregador() {
  const { perfil } = useSessao()
  if (!soAsMinhasEntregas(perfil)) return <Navigate to="/fabrica/rotas/entregas?aba=do-dia" replace />
  return (
    <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando as entregas…</p>}>
      <EntregasDoDia />
    </Suspense>
  )
}

/** /producao/{codigo} antigo → /fabrica/producao/{codigo} (bookmark não quebra). */
function RedirecionarProducaoAntiga() {
  const { codigo } = useParams()
  return <Navigate to={`/fabrica/producao/${codigo}`} replace />
}

/**
 * SESSAO-43 (F5): "Tempo por setor" saiu do menu — o endereço antigo (e a
 * visualização salva que apontava para ele) abre a aba Período da tela nova.
 */
function TempoPorSetorAntigo() {
  const { search } = useLocation()
  const parametros = new URLSearchParams(search)
  parametros.set('aba', 'periodo')
  return <Navigate to={`/dashboards/tempos-de-producao?${parametros.toString()}`} replace />
}

/**
 * SESSAO-98: o pai Dashboards leva à primeira tela de Dashboards que a pessoa abre
 * (antes era Meu desempenho, que todo papel abria e virou aba de Meus afazeres).
 * Sem nenhuma, a casa da pessoa.
 */
function PrimeiraDosDashboards() {
  const { perfil, carregando } = useSessao()
  if (carregando) return null
  const primeira = telasDoMenu(perfil).find((t) => t.menu?.grupo === 'dashboards')
  return <Navigate to={primeira?.rota ?? casaDaPessoa(perfil)} replace />
}

/** SESSAO-87: endereço antigo de Configurações e do Super admin → o lugar novo, com a aba. */
function RedirecionarAntigo() {
  const { pathname, search } = useLocation()
  return <Navigate to={destinoDoEnderecoAntigo(pathname, search) ?? '/configuracoes'} replace />
}

/** Prefixo antigo → novo preservando o resto do caminho (ex.: /logistica/*). */
function RedirecionarComPrefixo({ de, para }: { de: string; para: string }) {
  const { pathname } = useLocation()
  return <Navigate to={pathname.replace(de, para)} replace />
}

/**
 * Lei de navegação (SESSAO-13): toda rota é /pai/filho — pai nunca é rota
 * navegável, só direciona ao primeiro filho. Fora da lei ficam apenas as
 * rotas de casca, sem navegação por natureza: /entrar, /convite, /trocar-senha
 * e /tablet (o modo do galpão). Toda rota antiga redireciona para a nova —
 * nenhum bookmark de tablet pode quebrar.
 *
 * ↪️ SESSAO-20 (D-46): "Fábrica" virou pai de Controle de Produção, Logística
 * e ROTAS (/fabrica/producao|logistica|rotas/...), e nasceu o pai "Comercial"
 * (/comercial/...). Sem a permissão, o item some do menu e a
 * URL direta leva para a casa da pessoa (RotaProtegida). /tablet
 * continua intocada.
 */
export function App() {
  return (
    <ProvedorSessao>
      <ProvedorNotificacao>
        <ProvedorChamadas>
        <Layout>
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <Routes>
              {/* públicas: login e convite — sem autocadastro (D-21) */}
              <Route path="/entrar" element={<Entrar />} />
              <Route path="/convite/:token" element={<Convite />} />

              {/* SESSAO-74: um guarda só — a permissão de cada endereço está em
                @/permissoes/telas (um teste reprova a rota que não estiver lá) */}
              <Route element={<RotaProtegida />}>
                <Route path="/trocar-senha" element={<TrocarSenha />} />

                {/* Início — a casa: pendências, avisos e o cockpit de metas */}
                <Route path="/inicio/meu-painel" element={<MeuPainel />} />
                {/* "Afazeres" virou "Meus afazeres" (23/09); a visão da liderança
                  ganhou a filha própria — a página se guarda por papel */}
                <Route path="/inicio/afazeres" element={<Afazeres />} />
                <Route path="/inicio/afazeres-do-time" element={<AfazeresDoTime />} />
                {/* filho sem item de menu: abre pelo bloco do usuário no rodapé */}
                <Route path="/inicio/meu-perfil" element={<MeuPerfil />} />
                {/* filho sem item de menu: o "Ver todos" do sino (SESSAO-23) */}
                <Route path="/inicio/avisos" element={<Avisos />} />
                {/* o chat interno (SESSAO-26): a tela cheia; o balão vive na casca */}
                <Route path="/inicio/chat" element={<Chat />} />
                <Route path="/inicio/chat/favoritas" element={<ChatFavoritas />} />
                <Route path="/inicio/chat/figurinhas" element={<ChatFigurinhas />} />
                {/* SESSAO-46 (D-265): o pai Tech — o quadro das sugestões é de todo nível */}
                <Route path="/tech/sugestao-de-melhoria" element={<SugestaoMelhoria />} />

                {/* SESSAO-30 (D-115): a casa do entregador (módulo "entregas");
                  a logística vê a mesma tela como aba de ROTAS → Entregas (D-121) */}
                <Route path="/entregas/do-dia" element={<EntregasDoEntregador />} />

                {/* o modo do galpão: sem navegação nenhuma (D-06/D-28) */}
                <Route path="/tablet" element={<TelaSetor />} />

                {/* Fábrica (D-46) — Controle de Produção, Logística e ROTAS */}
                  <Route path="/fabrica/producao/:codigo" element={<ProducaoSetor />} />
                  <Route path="/fabrica/logistica/expedicao" element={<Expedicao />} />
                  <Route path="/fabrica/logistica/estoque" element={<Estoque />} />
                  {/* ↩️ SESSAO-38 (D-157): "Pedidos em aguardo" virou a Expedição — o link antigo segue. */}
                  <Route
                    path="/fabrica/logistica/pedidos-em-aguardo"
                    element={<Navigate to="/fabrica/logistica/expedicao" replace />}
                  />
                  <Route path="/fabrica/logistica/danificados" element={<Danificados />} />
                  {/* ↩️ 14/10 (D-134): Cancelados mora na área Pedidos — o link antigo segue. */}
                  <Route
                    path="/fabrica/logistica/cancelados"
                    element={<Navigate to="/fabrica/pedidos/cancelados" replace />}
                  />
                  {/* ↩️ 14/10 (D-134): a área Pedidos — Todos os pedidos e Cancelados. */}
                  <Route
                    path="/fabrica/pedidos/todos"
                    element={
                      <Suspense fallback={carregandoPedidos}>
                        <TodosOsPedidos />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/fabrica/pedidos/cancelados"
                    element={
                      <Suspense fallback={carregandoPedidos}>
                        <PedidosCancelados />
                      </Suspense>
                    }
                  />
                  <Route path="/fabrica/produtos/modelos" element={<ProdutosModelos />} />
                  <Route path="/fabrica/produtos/modelos/:codigo/3d" element={<ProdutosModelo3D />} />
                  <Route path="/fabrica/rotas/entregas" element={<Rotas />} />
                  <Route
                    path="/fabrica/rotas/programacao"
                    element={
                      <Suspense
                        fallback={<p className="text-sm text-texto-fraco">Carregando o mapa…</p>}
                      >
                        <Programacao />
                      </Suspense>
                    }
                  />

                {/* ↪️ SESSAO-98: "Meu desempenho" virou aba de Meus afazeres e "Tempos por
                  pessoa" a aba Presença de Tempos de produção (os endereços antigos
                  redirecionam, na lista de baixo). */}
                  {/* SESSAO-43: todos da fábrica abrem; o banco devolve tudo ao
                    líder do setor/admin e só o próprio ao funcionário */}
                  <Route path="/dashboards/tempos-de-producao" element={<TemposProducao />} />
                  <Route path="/dashboards/tempo-por-setor" element={<TempoPorSetorAntigo />} />

                {/* SESSAO-43 (F3): o Modo TV — tela cheia, sem menu; quem tem a
                  permissão (ou o admin). A conta só da TV só abre esta. */}
                  <Route path="/dashboards/modo-tv" element={<ModoTv />} />

                {/* Comercial (D-46) — o Painel de Recompra dentro da plataforma */}
                  <Route path="/comercial/painel-do-vendedor" element={<PainelVendedor />} />
                  <Route path="/comercial/recompra" element={<PainelRecompra />} />
                  <Route path="/comercial/dashboard" element={<DashboardComercial />} />
                  <Route path="/comercial/listas" element={<ListasDisparoIndice />} />
                  <Route path="/comercial/listas/:id" element={<ListaDetalhe />} />

                {/* Dashboards (SESSAO-16/D-42) — ↪️ SESSAO-98: três telas (Visão do dia,
                  Tempos de produção, Motivos); o gate de dados vive no banco (D-32).
                  Pessoas virou a aba Execuções; Qualidade, a parte dela em Motivos. */}
                  <Route path="/dashboards/visao-do-dia" element={<VisaoDoDia />} />
                  <Route path="/dashboards/motivos" element={<Motivos />} />
                {/* SESSAO-27 (D-100): o antigo "Painel admin" virou CONFIGURAÇÕES.
                  ↪️ SESSAO-87 (o dono, 17/12): a página principal mostra as telas por área —
                  a exceção à lei "o pai nunca navega" (os outros grupos seguem a lei). */}
                <Route path="/configuracoes" element={<Configuracoes />} />
                {/* Pessoas e acesso */}
                <Route path="/configuracoes/equipe" element={<Equipe />} />
                <Route path="/configuracoes/cargos" element={<Cargos />} />
                <Route path="/configuracoes/avisos" element={<ConfigAvisos />} />
                {/* Entregas */}
                <Route path="/configuracoes/caminhoes" element={<Caminhoes />} />
                {/* SESSAO-80: a mensagem da véspera (janela de chegada e a resposta do cliente) */}
                <Route path="/configuracoes/mensagens-entrega" element={<ConfigMensagensEntrega />} />
                {/* Produção */}
                <Route path="/configuracoes/setores-e-etapas" element={<Estrutura />} />
                {/* SESSAO-42: o líder de setor entra só na aba Hora extra (a tela
                  esconde as outras e as portas do banco recusam) */}
                <Route path="/configuracoes/tempo" element={<ControleTempo />} />
                <Route path="/configuracoes/motivos" element={<ConfigMotivos />} />
                <Route path="/configuracoes/etiquetas-e-campos" element={<ConfigEtiquetasCampos />} />
                {/* Sistema — SESSAO-87: tudo o que se liga e desliga num lugar só */}
                <Route path="/configuracoes/integracoes" element={<Integracoes />} />
                {/* Estoque e produtos — "Mínimos e reposição" é a aba do Estoque (o endereço leva lá) */}
                <Route path="/configuracoes/minimos-e-reposicao" element={<RedirecionarAntigo />} />
                {/* SESSAO-32 (D-138): móvel, insumo e peça — o tipo de cada produto */}
                <Route path="/configuracoes/produtos" element={<ClassificacaoProdutos />} />
                {/* Super admin — SESSAO-87: saiu do menu principal e virou área de Configurações */}
                <Route path="/configuracoes/automacoes" element={<Automacoes />} />
                {/* SESSAO-29 (D-95) → SESSAO-27: a auditoria do super admin */}
                <Route path="/configuracoes/auditoria" element={<Auditoria />} />
                {/* SESSAO-75: o modo espião (o mundo à parte) */}
                <Route path="/configuracoes/modo-espiao" element={<ModoEspiao />} />
              </Route>

              {/* pais nunca navegam: cada um direciona ao primeiro filho */}
              <Route path="/inicio" element={<Navigate to="/inicio/meu-painel" replace />} />
              <Route path="/tech" element={<Navigate to="/tech/sugestao-de-melhoria" replace />} />
              <Route path="/fabrica" element={<Navigate to="/fabrica/producao/pcp" replace />} />
              <Route
                path="/fabrica/producao"
                element={<Navigate to="/fabrica/producao/pcp" replace />}
              />
              <Route
                path="/fabrica/logistica"
                element={<Navigate to="/fabrica/logistica/expedicao" replace />}
              />
              <Route
                path="/fabrica/pedidos"
                element={<Navigate to="/fabrica/pedidos/todos" replace />}
              />
              <Route
                path="/fabrica/rotas"
                element={<Navigate to="/fabrica/rotas/entregas" replace />}
              />
              <Route path="/comercial" element={<Navigate to="/comercial/recompra" replace />} />
              {/* SESSAO-98: o 1º filho que a pessoa abre */}
              <Route path="/dashboards" element={<PrimeiraDosDashboards />} />
              {/* a tela única da S10 virou as 4 filhas — bookmark antigo não quebra */}
              <Route
                path="/dashboards/geral"
                element={<Navigate to="/dashboards/visao-do-dia" replace />}
              />
              {/* SESSAO-87: todo endereço antigo de Configurações e do Super admin leva ao novo, com a aba */}
              {ROTAS_ANTIGAS_DE_CONFIGURACOES.map((rota) => (
                <Route key={rota} path={rota} element={<RedirecionarAntigo />} />
              ))}
              {/* SESSAO-98: as telas de Dashboards que viraram aba levam à aba certa */}
              {ROTAS_ANTIGAS_DE_DASHBOARDS.map((rota) => (
                <Route key={rota} path={rota} element={<RedirecionarAntigo />} />
              ))}
              <Route path="/entregas" element={<Navigate to="/entregas/do-dia" replace />} />
              {/* o antigo "Painel admin" (/admin/*) → Configurações (a auditoria, na lista de cima) */}
              <Route path="/admin" element={<Navigate to="/configuracoes/equipe" replace />} />
              <Route
                path="/admin/*"
                element={<RedirecionarComPrefixo de="/admin" para="/configuracoes" />}
              />

              {/* rotas antigas → novas (bookmarks dos tablets não quebram) */}
              <Route path="/producao" element={<Navigate to="/fabrica/producao/pcp" replace />} />
              <Route path="/producao/:codigo" element={<RedirecionarProducaoAntiga />} />
              <Route
                path="/logistica/*"
                element={<RedirecionarComPrefixo de="/logistica" para="/fabrica/logistica" />}
              />
              <Route
                path="/rotas/*"
                element={<RedirecionarComPrefixo de="/rotas" para="/fabrica/rotas" />}
              />
              <Route path="/afazeres" element={<Navigate to="/inicio/afazeres" replace />} />
              <Route path="/pcp" element={<Navigate to="/fabrica/producao/pcp" replace />} />
              <Route element={<RotaProtegida />}>
                <Route path="/setores/:id" element={<RedirecionarSetorAntigo />} />
              </Route>
              <Route
                path="/expedicao"
                element={<Navigate to="/fabrica/logistica/expedicao" replace />}
              />
              <Route path="/equipe" element={<Navigate to="/configuracoes/equipe" replace />} />
              <Route
                path="/estrutura"
                element={<Navigate to="/configuracoes/setores-e-etapas" replace />}
              />
              <Route
                path="/administracao"
                element={<Navigate to="/configuracoes/equipe" replace />}
              />
              <Route
                path="/administracao/tempo"
                element={<Navigate to="/configuracoes/tempo" replace />}
              />

              {/* nenhuma rota solta na raiz: tudo desemboca no Meu painel */}
              <Route path="/" element={<Navigate to="/inicio/meu-painel" replace />} />
              <Route path="*" element={<Navigate to="/inicio/meu-painel" replace />} />
            </Routes>
          </Suspense>
        </Layout>
        </ProvedorChamadas>
      </ProvedorNotificacao>
    </ProvedorSessao>
  )
}
