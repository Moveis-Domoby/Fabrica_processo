/**
 * AS TELAS E A PERMISSÃO DE CADA UMA — SESSAO-74. Uma lista só: o guarda de rota
 * e o menu saem daqui. Toda rota do App.tsx está nesta lista (um teste reprova a
 * que faltar); tela nova nasce com a permissão dela.
 */
import { matchPath } from 'react-router'
import type { Perfil } from '@/autenticacao/tipos'
import { podeAlguma } from './motor'

export type GrupoMenuId =
  | 'inicio'
  | 'entregas'
  | 'fabrica'
  | 'comercial'
  | 'dashboards'
  | 'configuracoes'
  | 'super-admin'
  | 'tech'

export interface Tela {
  rota: string
  /** Basta UMA destas. */
  permissao?: readonly string[]
  /** Tela que é da própria pessoa: por que não pede permissão. */
  livre?: string
  menu?: { grupo: GrupoMenuId; secao?: string; rotulo: string }
}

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
  { rota: '/fabrica/logistica/estoque', permissao: ['logistica.estoque.ver'], menu: { grupo: 'fabrica', secao: 'Logística', rotulo: 'Estoque' } },
  { rota: '/fabrica/logistica/danificados', permissao: ['logistica.danificados.ver'], menu: { grupo: 'fabrica', secao: 'Logística', rotulo: 'Danificados' } },
  { rota: '/fabrica/rotas/entregas', permissao: ['rotas.entregas.ver'], menu: { grupo: 'fabrica', secao: 'Rotas', rotulo: 'Entregas' } },
  { rota: '/fabrica/rotas/programacao', permissao: ['rotas.programacao.ver'], menu: { grupo: 'fabrica', secao: 'Rotas', rotulo: 'Programação' } },
  { rota: '/fabrica/pedidos/todos', permissao: ['pedidos.todos.ver'], menu: { grupo: 'fabrica', secao: 'Pedidos', rotulo: 'Todos os pedidos' } },
  { rota: '/fabrica/pedidos/cancelados', permissao: ['pedidos.cancelados.ver'], menu: { grupo: 'fabrica', secao: 'Pedidos', rotulo: 'Cancelados' } },
  // SESSAO-88: os modelos do FACTORY (as abas vão no endereço: ?aba=tiny)
  { rota: '/fabrica/produtos/modelos', permissao: ['produtos.modelos.ver'], menu: { grupo: 'fabrica', secao: 'Produtos', rotulo: 'Modelos' } },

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

  { rota: '/configuracoes/equipe', permissao: ['configuracoes.equipe.ver'], menu: { grupo: 'configuracoes', rotulo: 'Gestão da equipe' } },
  { rota: '/configuracoes/cargos', permissao: ['configuracoes.cargos.ver'], menu: { grupo: 'configuracoes', rotulo: 'Cargos e permissões' } },
  { rota: '/configuracoes/setores-e-etapas', permissao: ['configuracoes.setores.ver'], menu: { grupo: 'configuracoes', rotulo: 'Setores e etapas' } },
  { rota: '/configuracoes/avisos', permissao: ['configuracoes.avisos.ver'], menu: { grupo: 'configuracoes', rotulo: 'Avisos' } },
  { rota: '/configuracoes/tempo', permissao: ['configuracoes.tempo.regras', 'configuracoes.tempo.hora_extra'], menu: { grupo: 'configuracoes', rotulo: 'Controle de tempo' } },
  { rota: '/configuracoes/estoque', permissao: ['configuracoes.estoque.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Estoque' } },
  { rota: '/configuracoes/produtos', permissao: ['configuracoes.produtos.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Móveis, insumos e peças' } },
  { rota: '/configuracoes/caminhoes', permissao: ['configuracoes.caminhoes.gerir', 'rotas.capacidade.definir'], menu: { grupo: 'configuracoes', rotulo: 'Caminhões' } },
  { rota: '/configuracoes/utilitarios', permissao: ['configuracoes.motivos.gerir', 'configuracoes.etiquetas.gerir', 'configuracoes.campos.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Utilitários' } },
  { rota: '/configuracoes/chat', permissao: ['configuracoes.chat.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Chat' } },
  { rota: '/configuracoes/chamadas', permissao: ['configuracoes.chat.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Chamadas' } },
  { rota: '/configuracoes/api', permissao: ['configuracoes.api.gerir'], menu: { grupo: 'configuracoes', rotulo: 'API e integrações' } },
  // SESSAO-77: a ligação do disparo com o WhatsApp oficial
  { rota: '/configuracoes/interleads', permissao: ['configuracoes.interleads.ver'], menu: { grupo: 'configuracoes', rotulo: 'Interleads' } },
  { rota: '/configuracoes/mensagens-entrega', permissao: ['configuracoes.mensagens_entrega.gerir'], menu: { grupo: 'configuracoes', rotulo: 'Mensagens de entrega' } },
  { rota: '/configuracoes/espaco', permissao: ['configuracoes.espaco.ver'], menu: { grupo: 'configuracoes', rotulo: 'Espaço dos arquivos' } },

  { rota: '/super-admin/automacoes', permissao: ['super.automacoes'], menu: { grupo: 'super-admin', rotulo: 'Automações' } },
  { rota: '/super-admin/auditoria', permissao: ['super.auditoria'], menu: { grupo: 'super-admin', rotulo: 'Auditoria' } },
  // SESSAO-75: o mundo à parte para testar na produção
  { rota: '/super-admin/modo-espiao', permissao: ['super.espiao'], menu: { grupo: 'super-admin', rotulo: 'Modo espião' } },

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
      // quem tem Rotas vê as entregas do dia como aba de lá, não como item próprio
      (t.rota !== ROTA_ENTREGAS_DO_DIA || soAsMinhasEntregas(perfil)),
  )
}
