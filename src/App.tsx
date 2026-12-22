import { Suspense, lazy } from 'react'
import type { ComponentType } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import { Layout } from '@/componentes/Layout'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ProvedorSessao } from '@/autenticacao/ProvedorSessao'
import { RotaProtegida } from '@/autenticacao/guardas'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { soAsMinhasEntregas } from '@/permissoes/telas'
import { Entrar } from '@/paginas/Entrar'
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
const MeuPainel = pagina(() => import('@/paginas/MeuPainel'), 'MeuPainel')
const Convite = pagina(() => import('@/paginas/Convite'), 'Convite')
const TrocarSenha = pagina(() => import('@/paginas/TrocarSenha'), 'TrocarSenha')
const Equipe = pagina(() => import('@/paginas/Equipe'), 'Equipe')
const TelaSetor = pagina(() => import('@/paginas/TelaSetor'), 'TelaSetor')
const ControleTempo = pagina(() => import('@/paginas/ControleTempo'), 'ControleTempo')
const VisaoDoDia = pagina(() => import('@/paginas/dashboards/VisaoDoDia'), 'VisaoDoDia')
const MeuDesempenho = pagina(() => import('@/paginas/dashboards/MeuDesempenho'), 'MeuDesempenho')
const TemposPessoas = pagina(() => import('@/paginas/dashboards/TemposPessoas'), 'TemposPessoas')
const Avisos = pagina(() => import('@/paginas/Avisos'), 'Avisos')
// SESSAO-43: a tela Tempos de produção (absorveu "Tempo por setor") e o Modo TV
const TemposProducao = pagina(() => import('@/paginas/dashboards/TemposProducao'), 'TemposProducao')
const ModoTv = pagina(() => import('@/paginas/dashboards/ModoTv'), 'ModoTv')
const Pessoas = pagina(() => import('@/paginas/dashboards/Pessoas'), 'Pessoas')
const Qualidade = pagina(() => import('@/paginas/dashboards/Qualidade'), 'Qualidade')
// SESSAO-39 (D-176): o painel de motivos
const Motivos = pagina(() => import('@/paginas/dashboards/Motivos'), 'Motivos')
const Expedicao = pagina(() => import('@/paginas/Expedicao'), 'Expedicao')
const Rotas = pagina(() => import('@/paginas/Rotas'), 'Rotas')
const Afazeres = pagina(() => import('@/paginas/Afazeres'), 'Afazeres')
const AfazeresDoTime = pagina(() => import('@/paginas/AfazeresDoTime'), 'AfazeresDoTime')
const AdminApi = pagina(() => import('@/paginas/AdminApi'), 'AdminApi')
const AdminEstoque = pagina(() => import('@/paginas/AdminEstoque'), 'AdminEstoque')
const ClassificacaoProdutos = pagina(
  () => import('@/paginas/ClassificacaoProdutos'),
  'ClassificacaoProdutos',
)
// SESSAO-88: Fábrica › Produtos › Modelos (os modelos do FACTORY)
const ProdutosModelos = pagina(() => import('@/paginas/ProdutosModelos'), 'ProdutosModelos')
const Auditoria = pagina(() => import('@/paginas/Auditoria'), 'Auditoria')
const ModoEspiao = pagina(() => import('@/paginas/ModoEspiao'), 'ModoEspiao')
const Automacoes = pagina(() => import('@/paginas/Automacoes'), 'Automacoes')
const Utilitarios = pagina(() => import('@/paginas/Utilitarios'), 'Utilitarios')
const Estrutura = pagina(() => import('@/paginas/Estrutura'), 'Estrutura')
// D-202 (28/10): os avisos que cada pessoa recebe.
const ConfigAvisos = pagina(() => import('@/paginas/ConfigAvisos'), 'ConfigAvisos')
// SESSAO-65: Configurações → Chat (quem cria grupos)
const ConfigChat = pagina(() => import('@/paginas/ConfigChat'), 'ConfigChat')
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
// SESSAO-61 (P19): o espaço dos arquivos (chat, anexos, fotos) contra o plano
const EspacoArquivos = pagina(() => import('@/paginas/EspacoArquivos'), 'EspacoArquivos')
const ConfigInterleads = pagina(() => import('@/paginas/ConfigInterleads'), 'ConfigInterleads')
const ConfigMensagensEntrega = pagina(() => import('@/paginas/ConfigMensagensEntrega'), 'ConfigMensagensEntrega')
const ConfigChamadas = pagina(() => import('@/paginas/ConfigChamadas'), 'ConfigChamadas')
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

                {/* Dashboards → Meu desempenho (SESSAO-23): o painel PRIVADO de
                  cada um — qualquer papel logado; o banco só devolve o próprio */}
                  <Route path="/dashboards/meu-desempenho" element={<MeuDesempenho />} />
                  {/* SESSAO-36 (D-146 resp. 12): todos veem a tela; o banco devolve
                    todo mundo ao líder/admin e só o próprio ao funcionário */}
                  <Route path="/dashboards/tempos-por-pessoa" element={<TemposPessoas />} />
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

                {/* Dashboards (SESSAO-16/D-42): 4 telas-filhas; o pai continua
                  em /dashboards (Q-66) e o gate de dados vive no banco (D-32) */}
                  <Route path="/dashboards/visao-do-dia" element={<VisaoDoDia />} />
                  <Route path="/dashboards/pessoas" element={<Pessoas />} />
                  <Route path="/dashboards/qualidade" element={<Qualidade />} />
                  <Route path="/dashboards/motivos" element={<Motivos />} />
                {/* SESSAO-27 (D-100): o antigo "Painel admin" virou CONFIGURAÇÕES */}
                <Route path="/configuracoes/equipe" element={<Equipe />} />
                <Route path="/configuracoes/cargos" element={<Cargos />} />
                <Route path="/configuracoes/setores-e-etapas" element={<Estrutura />} />
                <Route path="/configuracoes/avisos" element={<ConfigAvisos />} />
                {/* SESSAO-42: o líder de setor entra só na aba Hora extra (a tela
                  esconde as outras e as portas do banco recusam) */}
                <Route path="/configuracoes/tempo" element={<ControleTempo />} />

                <Route path="/configuracoes/estoque" element={<AdminEstoque />} />
                {/* SESSAO-32 (D-138): móvel, insumo e peça — o tipo de cada produto */}
                <Route path="/configuracoes/produtos" element={<ClassificacaoProdutos />} />
                <Route path="/configuracoes/api" element={<AdminApi />} />
                <Route path="/configuracoes/caminhoes" element={<Caminhoes />} />
                <Route path="/configuracoes/chat" element={<ConfigChat />} />
                {/* SESSAO-64: a gravação das chamadas (e-mail padrão, e-mail de fora) */}
                <Route path="/configuracoes/chamadas" element={<ConfigChamadas />} />
                {/* SESSAO-77: a ligação com a Interleads (o disparo do Comercial) */}
                <Route path="/configuracoes/interleads" element={<ConfigInterleads />} />
                {/* SESSAO-80: a mensagem da véspera (janela de chegada e a resposta do cliente) */}
                <Route path="/configuracoes/mensagens-entrega" element={<ConfigMensagensEntrega />} />
                {/* SESSAO-27 (D-101): etiquetas e campos customizados */}
                <Route path="/configuracoes/utilitarios" element={<Utilitarios />} />
                <Route path="/configuracoes/espaco" element={<EspacoArquivos />} />

                <Route path="/super-admin/automacoes" element={<Automacoes />} />
                {/* SESSAO-29 (D-95) → SESSAO-27: a auditoria passou ao super admin */}
                <Route path="/super-admin/auditoria" element={<Auditoria />} />
                {/* SESSAO-75: o modo espião (o mundo à parte) */}
                <Route path="/super-admin/modo-espiao" element={<ModoEspiao />} />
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
              {/* o 1º filho que TODO papel pode abrir (SESSAO-23) */}
              <Route
                path="/dashboards"
                element={<Navigate to="/dashboards/meu-desempenho" replace />}
              />
              {/* a tela única da S10 virou as 4 filhas — bookmark antigo não quebra */}
              <Route
                path="/dashboards/geral"
                element={<Navigate to="/dashboards/visao-do-dia" replace />}
              />
              <Route
                path="/configuracoes"
                element={<Navigate to="/configuracoes/equipe" replace />}
              />
              <Route
                path="/super-admin"
                element={<Navigate to="/super-admin/automacoes" replace />}
              />
              <Route path="/entregas" element={<Navigate to="/entregas/do-dia" replace />} />
              {/* o antigo "Painel admin" (/admin/*) → Configurações; a auditoria → Super admin */}
              <Route path="/admin" element={<Navigate to="/configuracoes/equipe" replace />} />
              <Route
                path="/admin/auditoria"
                element={<Navigate to="/super-admin/auditoria" replace />}
              />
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
              <Route
                path="/administracao/api"
                element={<Navigate to="/configuracoes/api" replace />}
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
