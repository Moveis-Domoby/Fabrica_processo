/**
 * AS TELAS E A PERMISSÃO DE CADA UMA — SESSAO-74. Uma lista só: o guarda de rota
 * e o menu saem daqui. Toda rota do App.tsx está nesta lista (um teste reprova a
 * que faltar); tela nova nasce com a permissão dela.
 */
import { matchPath } from 'react-router'
import type { Perfil } from '@/autenticacao/tipos'
import { podeAlguma } from './motor'

// ↪️ SESSAO-87 (o dono, 18/12): o grupo "Super admin" saiu do menu — as telas dele
// são uma ÁREA de Configurações (só para quem tem a permissão de cada uma).
export type GrupoMenuId =
  | 'inicio'
  | 'entregas'
  | 'fabrica'
  | 'comercial'
  | 'dashboards'
  | 'configuracoes'
  | 'tech'

/** SESSAO-87: uma aba (ou um bloco) da tela — a busca de Configurações leva direto a ela (`?aba=`). */
export interface AbaDaTela {
  valor: string
  rotulo: string
  palavras: readonly string[]
}

export interface Tela {
  rota: string
  /** Basta UMA destas. */
  permissao?: readonly string[]
  /** Tela que é da própria pessoa: por que não pede permissão. */
  livre?: string
  /** No menu, só para quem tem uma destas (a rota abre com `permissao`). */
  menuPede?: readonly string[]
  /** Para onde o item do menu e o cartão levam, quando não é a própria rota. */
  abre?: string
  menu?: { grupo: GrupoMenuId; secao?: string; rotulo: string }
  // SESSAO-87: a linha do que a tela faz, as palavras de dentro dela e as abas que a
  // busca de Configurações alcança ficam em `telasPalavras.ts` (uma entrada por tela,
  // pela rota): só a página de Configurações as baixa (o teto do pacote inicial).
}

/**
 * SESSAO-87 (o dono, 17/12): Configurações em ÁREAS, nesta ordem (a que encaixa os
 * cartões em três colunas). A área é a `secao` do menu — não entra no endereço.
 */
export const AREAS_DE_CONFIGURACOES = [
  'Pessoas e acesso',
  'Entregas',
  'Produção',
  'Sistema',
  'Estoque e produtos',
  'Super admin',
] as const
export type AreaDeConfiguracoes = (typeof AREAS_DE_CONFIGURACOES)[number]
/** A área das telas reservadas ao dono (o rótulo "Só você vê"). */
export const AREA_DO_DONO: AreaDeConfiguracoes = 'Super admin'
export const ROTA_CONFIGURACOES = '/configuracoes'
export const ROTA_INTEGRACOES = '/configuracoes/integracoes'

const cfg = (secao: AreaDeConfiguracoes, rotulo: string) => ({ grupo: 'configuracoes' as const, secao, rotulo })

// prettier-ignore
const TELAS_DE_CONFIGURACOES: readonly Tela[] = [
  // Pessoas e acesso
  { rota: '/configuracoes/equipe', permissao: ['configuracoes.equipe.ver'], menu: cfg('Pessoas e acesso', 'Equipe') },
  { rota: '/configuracoes/cargos', permissao: ['configuracoes.cargos.ver'], menu: cfg('Pessoas e acesso', 'Cargos e permissões') },
  { rota: '/configuracoes/avisos', permissao: ['configuracoes.avisos.ver'], menu: cfg('Pessoas e acesso', 'Avisos') },
  // Entregas
  { rota: '/configuracoes/caminhoes', permissao: ['configuracoes.caminhoes.gerir', 'rotas.capacidade.definir'], menu: cfg('Entregas', 'Caminhões') },
  { rota: '/configuracoes/mensagens-entrega', permissao: ['configuracoes.mensagens_entrega.gerir'], menu: cfg('Entregas', 'Mensagens de entrega') },
  // Produção
  { rota: '/configuracoes/setores-e-etapas', permissao: ['configuracoes.setores.ver'], menu: cfg('Produção', 'Setores e etapas') },
  { rota: '/configuracoes/tempo', permissao: ['configuracoes.tempo.regras', 'configuracoes.tempo.hora_extra'], menu: cfg('Produção', 'Controle de tempo') },
  // SESSAO-87: os motivos saíram de Utilitários (cada aba com a permissão de hoje)
  { rota: '/configuracoes/motivos', permissao: ['configuracoes.motivos.gerir'], menu: cfg('Produção', 'Motivos') },
  { rota: '/configuracoes/etiquetas-e-campos', permissao: ['configuracoes.etiquetas.gerir', 'configuracoes.campos.gerir'], menu: cfg('Produção', 'Etiquetas e campos') },
  // Sistema — SESSAO-87 (o dono, 17/12 17:39): tudo o que se liga e desliga num lugar só.
  // A tela aparece para quem vê pelo menos uma linha (cada linha com a permissão de ver de hoje).
  { rota: ROTA_INTEGRACOES,
    permissao: ['configuracoes.estoque.gerir', 'configuracoes.caminhoes.gerir', 'super.tiny', 'configuracoes.interleads.ver', 'configuracoes.interleads.ligar',
                'configuracoes.mensagens_entrega.gerir', 'configuracoes.chat.gerir', 'configuracoes.api.gerir', 'configuracoes.espaco.ver'],
    menu: cfg('Sistema', 'Integrações') },
  // Estoque e produtos — SESSAO-87: "Mínimos e reposição" é a aba do Estoque (abre lá)
  { rota: '/configuracoes/minimos-e-reposicao', permissao: ['configuracoes.estoque.gerir'], abre: '/fabrica/logistica/estoque?aba=minimos',
    menu: cfg('Estoque e produtos', 'Mínimos e reposição') },
  { rota: '/configuracoes/produtos', permissao: ['configuracoes.produtos.gerir'], menu: cfg('Estoque e produtos', 'Móveis, insumos e peças') },
  // Super admin — SESSAO-87 (o dono, 18/12): saiu do menu principal; só quem tem a permissão de cada uma
  { rota: '/configuracoes/automacoes', permissao: ['super.automacoes'], menu: cfg('Super admin', 'Automações') },
  { rota: '/configuracoes/auditoria', permissao: ['super.auditoria'], menu: cfg('Super admin', 'Auditoria') },
  // SESSAO-75: o mundo à parte para testar na produção
  { rota: '/configuracoes/modo-espiao', permissao: ['super.espiao'], menu: cfg('Super admin', 'Modo espião') },
]

/** A página principal abre para quem abre pelo menos uma tela de Configurações. */
const PERMISSOES_DE_CONFIGURACOES: readonly string[] = [
  ...new Set(TELAS_DE_CONFIGURACOES.flatMap((t) => t.permissao ?? [])),
]

/** A casa de cada conta de modo, e o que mais ela pode abrir. */
export const CASA_DO_MODO = {
  tablet: { casa: '/tablet', rotas: ['/tablet'] },
  tv: { casa: '/dashboards/modo-tv', rotas: ['/dashboards/modo-tv', '/trocar-senha'] },
  entregador: {
    casa: '/entregas/do-dia',
    rotas: ['/entregas/do-dia', '/trocar-senha', '/inicio/meu-perfil', '/tech/sugestao-de-melhoria'],
  },
} as const

export const ROTA_MODO_TV = CASA_DO_MODO.tv.casa
export const ROTA_ENTREGAS_DO_DIA = CASA_DO_MODO.entregador.casa

/** Quem vê as entregas do dia só das próprias rotas (a tela própria, fora de Rotas). */
export function soAsMinhasEntregas(perfil: Perfil | null): boolean {
  return (
    podeAlguma(perfil, ['rotas.entregas_do_dia.ver_minhas']) && !podeAlguma(perfil, ['rotas.entregas.ver'])
  )
}

// prettier-ignore
export const TELAS: readonly Tela[] = [
  { rota: '/trocar-senha', livre: 'a senha é da própria pessoa' },
  { rota: '/inicio/meu-painel', livre: 'a casa de todo mundo: mostra só o que é da pessoa', menu: { grupo: 'inicio', rotulo: 'Meu painel' } },
  { rota: '/inicio/afazeres', livre: 'as tarefas da própria pessoa', menu: { grupo: 'inicio', rotulo: 'Meus afazeres' } },
  { rota: '/inicio/afazeres-do-time', permissao: ['inicio.afazeres.time', 'inicio.afazeres.todos'], menu: { grupo: 'inicio', rotulo: 'Afazeres do time' } },
  { rota: '/inicio/meu-perfil', livre: 'o cadastro da própria pessoa' },
  { rota: '/inicio/avisos', livre: 'a caixa de avisos da própria pessoa' },
  { rota: '/inicio/chat', permissao: ['chat.conversar'], menu: { grupo: 'inicio', rotulo: 'Chat' } },
  { rota: '/inicio/chat/favoritas', permissao: ['chat.conversar'] },
  { rota: '/inicio/chat/figurinhas', permissao: ['chat.conversar'] },

  { rota: '/entregas/do-dia', permissao: ['rotas.entregas_do_dia.ver', 'rotas.entregas_do_dia.ver_minhas'], menu: { grupo: 'entregas', rotulo: 'Entregas do dia' } },
  { rota: '/tablet', permissao: ['modos.tablet.abrir'] },
  { rota: '/setores/:id', permissao: ['producao.quadro.ver', 'producao.quadro.ver_todos'] },

  // Os setores de produção entram no menu pelo cadastro (um item por setor).
  { rota: '/fabrica/producao/pcp', permissao: ['pcp.quadro.ver'] },
  { rota: '/fabrica/producao/:codigo', permissao: ['producao.quadro.ver', 'producao.quadro.ver_todos'] },
  { rota: '/fabrica/logistica/expedicao', permissao: ['logistica.expedicao.ver'], menu: { grupo: 'fabrica', secao: 'Logística', rotulo: 'Expedição' } },
  // SESSAO-87 (Frente 4): quem só configura o estoque alcança a aba "Mínimos e reposição" (o menu segue só para quem vê o estoque)
  { rota: '/fabrica/logistica/estoque', permissao: ['logistica.estoque.ver', 'configuracoes.estoque.gerir'], menuPede: ['logistica.estoque.ver'], menu:{ grupo: 'fabrica', secao: 'Logística', rotulo: 'Estoque' } },
  { rota: '/fabrica/logistica/danificados', permissao: ['logistica.danificados.ver'], menu: { grupo: 'fabrica', secao: 'Logística', rotulo: 'Danificados' } },
  { rota: '/fabrica/rotas/entregas', permissao: ['rotas.entregas.ver'], menu: { grupo: 'fabrica', secao: 'Rotas', rotulo: 'Entregas' } },
  { rota: '/fabrica/rotas/programacao', permissao: ['rotas.programacao.ver'], menu: { grupo: 'fabrica', secao: 'Rotas', rotulo: 'Programação' } },
  { rota: '/fabrica/pedidos/todos', permissao: ['pedidos.todos.ver'], menu: { grupo: 'fabrica', secao: 'Pedidos', rotulo: 'Todos os pedidos' } },
  { rota: '/fabrica/pedidos/cancelados', permissao: ['pedidos.cancelados.ver'], menu: { grupo: 'fabrica', secao: 'Pedidos', rotulo: 'Cancelados' } },
  // SESSAO-88: os modelos do FACTORY (as abas vão no endereço: ?aba=tiny)
  { rota: '/fabrica/produtos/modelos', permissao: ['produtos.modelos.ver'], menu: { grupo: 'fabrica', secao: 'Produtos', rotulo: 'Modelos' } },
  // SESSAO-89: o 3D de um modelo (tela cheia, sem item no menu; abre pelos "Ver em 3D"; ?versao= e ?peca=)
  // ↪️ SESSAO-94: abre para qualquer pessoa logada — o QR da etiqueta da peça leva o galpão até aqui
  // (só o 3D; o detalhe, as versões, aprovar e ligar continuam pedindo "ver modelos")
  { rota: '/fabrica/produtos/modelos/:codigo/3d', livre: 'o 3D de um móvel, que o QR da etiqueta da peça abre no galpão (só o 3D, com a peça marcada)' },

  // SESSAO-82: a tela dos vendedores (as abas vão no endereço: ?aba=)
  { rota: '/comercial/painel-do-vendedor', permissao: ['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos'], menu: { grupo: 'comercial', rotulo: 'Painel do vendedor' } },
  { rota: '/comercial/recompra', permissao: ['comercial.recompra.ver'], menu: { grupo: 'comercial', rotulo: 'Painel de recompra' } },
  { rota: '/comercial/dashboard', permissao: ['comercial.dashboard.ver'], menu: { grupo: 'comercial', rotulo: 'Dashboard' } },
  { rota: '/comercial/listas', permissao: ['comercial.listas.ver'], menu: { grupo: 'comercial', rotulo: 'Listas de disparo' } },
  { rota: '/comercial/listas/:id', permissao: ['comercial.listas.ver'] },

  { rota: '/dashboards/meu-desempenho', permissao: ['dashboards.meu_desempenho.ver'], menu: { grupo: 'dashboards', rotulo: 'Meu desempenho' } },
  { rota: '/dashboards/tempos-por-pessoa', permissao: ['dashboards.tempos_pessoas.ver', 'dashboards.tempos_pessoas.ver_todos'], menu: { grupo: 'dashboards', rotulo: 'Tempos por pessoa' } },
  { rota: '/dashboards/tempos-de-producao', permissao: ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor'], menu: { grupo: 'dashboards', rotulo: 'Tempos de produção' } },
  { rota: '/dashboards/tempo-por-setor', permissao: ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor'] },
  { rota: '/dashboards/visao-do-dia', permissao: ['dashboards.visao_do_dia.ver'], menu: { grupo: 'dashboards', rotulo: 'Visão do dia' } },
  { rota: '/dashboards/pessoas', permissao: ['dashboards.pessoas.ver'], menu: { grupo: 'dashboards', rotulo: 'Pessoas' } },
  { rota: '/dashboards/qualidade', permissao: ['dashboards.qualidade.ver'], menu: { grupo: 'dashboards', rotulo: 'Qualidade' } },
  { rota: '/dashboards/motivos', permissao: ['dashboards.motivos.ver'], menu: { grupo: 'dashboards', rotulo: 'Motivos' } },
  { rota: '/dashboards/modo-tv', permissao: ['modos.tv.abrir'] },

  ...TELAS_DE_CONFIGURACOES,
  // SESSAO-87: a página principal de Configurações (exceção à lei "o pai nunca navega")
  { rota: ROTA_CONFIGURACOES, permissao: PERMISSOES_DE_CONFIGURACOES },

  { rota: '/tech/sugestao-de-melhoria', permissao: ['inicio.sugestoes.enviar'], menu: { grupo: 'tech', rotulo: 'Sugestão de melhoria' } },
]

/** A tela daquele endereço (a lista vai da rota exata para a com parâmetro). */
export function telaDoEndereco(pathname: string): Tela | undefined {
  return TELAS.find((t) => matchPath({ path: t.rota, end: true }, pathname) !== null)
}

/** Para onde a pessoa vai quando abre um endereço que não é dela. */
export function casaDaPessoa(perfil: Perfil | null): string {
  return perfil?.modo ? CASA_DO_MODO[perfil.modo].casa : '/inicio/meu-painel'
}

/** A pessoa abre este endereço? Endereço fora da lista não é de ninguém. */
export function podeAbrir(perfil: Perfil | null, pathname: string): boolean {
  if (!perfil) return false
  if (perfil.modo) return (CASA_DO_MODO[perfil.modo].rotas as readonly string[]).includes(pathname)
  const tela = telaDoEndereco(pathname)
  if (!tela) return false
  return tela.livre !== undefined || podeAlguma(perfil, tela.permissao ?? [])
}

/** As telas que entram no menu desta pessoa, na ordem da lista. */
export function telasDoMenu(perfil: Perfil | null): Tela[] {
  return TELAS.filter(
    (t) =>
      t.menu !== undefined &&
      podeAbrir(perfil, t.rota) &&
      (t.menuPede === undefined || podeAlguma(perfil, t.menuPede)) &&
      // quem tem Rotas vê as entregas do dia como aba de lá, não como item próprio
      (t.rota !== ROTA_ENTREGAS_DO_DIA || soAsMinhasEntregas(perfil)),
  )
}

/** SESSAO-87: as áreas de Configurações desta pessoa, na ordem — a área sem tela liberada some. */
export function areasDeConfiguracoes(perfil: Perfil | null): { area: AreaDeConfiguracoes; telas: Tela[] }[] {
  const telas = telasDoMenu(perfil).filter((t) => t.menu?.grupo === 'configuracoes')
  return AREAS_DE_CONFIGURACOES.map((area) => ({ area, telas: telas.filter((t) => t.menu?.secao === area) })).filter(
    (a) => a.telas.length > 0,
  )
}
