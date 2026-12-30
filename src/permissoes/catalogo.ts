/**
 * O CATÁLOGO DAS PERMISSÕES — SESSAO-74. A fonte única: Área › Tela › Ação.
 *
 * Toda tela, todo botão e toda porta do banco nasce AQUI, com a área e o nível.
 * O banco tem um espelho (plt_privado.fn_catalogo), gerado por
 * `node scripts/permissoes/gerar.mjs`; um teste reprova se os dois divergirem.
 *
 * `hoje` é HISTÓRIA: o retrato de 08/12/2026 (quem tinha isto antes da troca).
 * Serviu à conversão e à prova "ninguém perdeu nada"; desde a SESSAO-81 (a limpeza
 * das colunas antigas) nada mais lê. Permissão nova usa `''`.
 */

export type Nivel = 'super_admin' | 'admin' | 'gestor' | 'administrativo' | 'operador'

/** De cima para baixo. O número compara "acima" e "abaixo". */
export const ORDEM_NIVEL: Record<Nivel, number> = {
  super_admin: 5,
  admin: 4,
  gestor: 3,
  administrativo: 2,
  operador: 1,
}

export const ROTULO_NIVEL: Record<Nivel, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  gestor: 'Gestor',
  administrativo: 'Administrativo',
  operador: 'Operador',
}

/** As áreas com que a plataforma nasce. A lista viva é do banco (o super admin edita). */
export const AREAS_INICIAIS = {
  producao: 'Produção',
  pcp_pedidos: 'PCP e Pedidos',
  logistica: 'Logística',
  rotas: 'Rotas',
  loja: 'Loja',
  financeiro: 'Financeiro',
  comercial: 'Comercial',
  administrativo: 'Administrativo',
} as const
export type Area = keyof typeof AREAS_INICIAIS

/** O primeiro degrau da árvore que a tela de cargos mostra. */
export const GRUPOS = {
  producao: 'Produção',
  pcp: 'PCP e Pedidos',
  logistica: 'Logística',
  rotas: 'Rotas',
  comercial: 'Comercial',
  // SESSAO-88: Fábrica › Produtos (os modelos do FACTORY)
  produtos: 'Produtos',
  dashboards: 'Dashboards',
  chat: 'Chat',
  inicio: 'Afazeres e sugestões',
  configuracoes: 'Configurações',
  avisos: 'Avisos',
  modos: 'Modos de tela',
  super: 'Reservado ao dono',
} as const
export type Grupo = keyof typeof GRUPOS

/**
 * Quem tinha a permissão antes da troca:
 * admin · super · lider (papel ou marca no setor) · fila (líder que não é da
 * logística) · logistica (o nível, ou um setor de entrada/fim de linha) ·
 * executor (quem não é do nível logística) · pessoa (gente, não aparelho) ·
 * todos · fabrica · comercial · entregas · auxiliar · pcp (o setor de entrada)
 * · tv · nivel_logistica · nivel_producao (a "linha de produção") · tablet · so_tv · so_entregas.
 */
export type RegraDeHoje =
  | 'admin'
  | 'super'
  | 'lider'
  | 'fila'
  | 'logistica'
  | 'executor'
  | 'pessoa'
  | 'todos'
  | 'fabrica'
  | 'comercial'
  | 'entregas'
  | 'auxiliar'
  | 'pcp'
  | 'tv'
  | 'nivel_logistica'
  | 'nivel_producao'
  | 'tablet'
  | 'so_tv'
  | 'so_entregas'

export interface Permissao {
  codigo: string
  grupo: Grupo
  area: Area
  tela: string
  acao: string
  /** O que libera, em uma frase. */
  descricao: string
  /** O nível a partir do qual faz sentido dar. */
  nivel: Nivel
  hoje: readonly RegraDeHoje[]
  /** Só o super admin tem; não aparece para mais ninguém. */
  soSuper?: true
  /** Fica fora do "tudo" do Admin: só quem recebe com todas as letras. */
  explicita?: true
  /** Prende a conta nesta tela (só dentro de um cargo de modo). */
  modo?: 'tablet' | 'tv' | 'entregador'
  /** Já existe no catálogo, mas a porta vem numa sessão seguinte. */
  reservada?: true
  /** Só a tela decide (o dado por trás já é de todos ou tem outra permissão). */
  soTela?: true
}

type Opcoes = Pick<Permissao, 'soSuper' | 'explicita' | 'modo' | 'reservada' | 'soTela'>
const N = { S: 'super_admin', A: 'admin', G: 'gestor', D: 'administrativo', O: 'operador' } as const

/** Cada linha: código, ação, descrição, nível sugerido, quem tinha antes, opções. */
type Linha = [string, string, string, keyof typeof N, string, Opcoes?]

function tela(grupo: Grupo, area: Area, nome: string, acoes: Linha[]): Permissao[] {
  return acoes.map(([codigo, acao, descricao, nivel, hoje, opcoes]) => ({
    codigo,
    grupo,
    area,
    tela: nome,
    acao,
    descricao,
    nivel: N[nivel],
    hoje: (hoje ? hoje.split(' ') : []) as RegraDeHoje[],
    ...opcoes,
  }))
}

// prettier-ignore
export const CATALOGO: readonly Permissao[] = [
  // ------------------------------------------------------------- PRODUÇÃO
  ...tela('producao', 'producao', 'Quadro do setor', [
    ['producao.quadro.ver', 'Pode ver o quadro dos setores dela', 'Abre o quadro e os cards dos setores em que a pessoa trabalha.', 'O', 'todos'],
    ['producao.quadro.ver_todos', 'Pode ver o quadro de qualquer setor', 'Acompanha a produção inteira, mesmo sem trabalhar no setor.', 'D', 'admin logistica'],
    ['producao.quadro.espiar_pin', 'Pode abrir outro setor com o PIN dele', 'Digita o PIN do setor e espia o quadro.', 'O', 'nivel_producao'],
    ['producao.setor.qualquer', 'Pode agir em qualquer setor', 'As ações valem em todos os setores, sem precisar do vínculo.', 'A', 'admin'],
  ]),
  // SESSAO-96: as chapas do FACTORY na SECC e na CNC. Ver e marcar "chapa cortada" é de quem
  // está no setor (vem do quadro e do PIN); ligar o projeto ao pedido é de quem libera no PCP,
  // dos admins e de quem recebe esta (D-807 ⏳).
  ...tela('producao', 'producao', 'Chapas do corte', [
    ['producao.chapas.ligar', 'Pode ligar o projeto de corte ao pedido', 'Liga e desliga o projeto do FACTORY a um pedido, diz qual móvel do projeto é qual card e aceita o que ficou fora do sistema.', 'D', ''],
  ]),
  ...tela('producao', 'producao', 'Trabalho no card', [
    ['producao.card.executar', 'Pode iniciar, pausar e finalizar trabalho', 'Executa os cards nos setores dela.', 'O', 'executor admin'],
    ['producao.card.mover', 'Pode mover card', 'Move e conclui cards que saem ou chegam nos setores dela.', 'O', 'executor admin'],
    ['producao.card.mover_para_fila', 'Pode mover para a fila de outro setor', 'Manda o card para a fila de qualquer setor da produção, com motivo.', 'G', 'admin fila'],
    ['producao.card.montar_juntos', 'Pode montar juntos', 'Trabalha vários cards de uma vez.', 'O', 'executor admin'],
    ['producao.qualidade.parecer', 'Pode marcar a qualidade e dar o parecer', 'Confirma o estado da peça que chega no setor dela.', 'O', 'todos'],
    ['producao.card.pausar_outros', 'Pode pausar e retomar o trabalho dos outros', 'Vale nos setores em que é gestor.', 'G', 'admin lider'],
    ['producao.card.estornar', 'Pode estornar', 'Desfaz o último iniciar ou finalizar, nos setores em que é gestor.', 'G', 'admin lider'],
    ['producao.auxiliar', 'Pode auxiliar em outro setor', 'Entra como ajudante em card de setor que não é dela.', 'O', 'admin auxiliar'],
  ]),
  ...tela('producao', 'producao', 'Produção pelo PIN', [
    ['producao.pin.qualquer_setor', 'Pode agir em qualquer setor da produção pelo PIN', 'Identificada no tablet, executa, pausa e conclui fora dos setores dela.', 'O', 'admin auxiliar'],
    ['producao.pin.mover_logistica', 'Pode mover e concluir nos setores dela, mesmo sendo da logística', 'Para quem só acompanha a produção, mas precisa dar saída nas peças (e trabalhar com o próprio PIN).', 'D', 'nivel_logistica', { explicita: true }],
  ]),
  ...tela('producao', 'producao', 'Dentro do card', [
    ['producao.card.editar', 'Pode editar o card', 'Muda datas, descrição e campos dos cards que ela alcança.', 'O', 'todos'],
    ['producao.card.editar_todos', 'Alcança os cards de todos os setores', 'Editar, etiquetar e priorizar valem em qualquer card de pedido ou peça.', 'D', 'admin logistica'],
    ['producao.card.priorizar', 'Pode priorizar', 'Muda a prioridade dos cards que ela alcança.', 'G', 'todos'],
    ['producao.card.etiquetar', 'Pode pôr e tirar etiquetas', 'Nos cards que ela alcança.', 'O', 'todos'],
    // SESSAO-94: a etiqueta da peça (o desenho do Parizot, com o QR do 3D) — dos cards de móvel que ela vê
    ['producao.card.imprimir_etiquetas', 'Pode imprimir as etiquetas das peças', 'Dos cards de móvel que ela vê, um de cada vez ou vários marcados no quadro.', 'O', ''],
    ['producao.card.responsavel', 'Pode definir o responsável do setor', 'Escolhe quem faz, nos cards que ela alcança.', 'O', 'todos'],
    ['producao.card.delegar', 'Pode entregar o card a uma pessoa', 'Delega nos setores em que é gestor.', 'G', 'admin lider'],
    ['producao.card.capa', 'Pode escolher a capa', 'A capa do card; segue a regra de anexar.', 'O', 'todos'],
    ['producao.card.arquivar', 'Pode arquivar', 'Tira o card do quadro.', 'A', 'admin'],
    ['producao.card.desarquivar', 'Pode desarquivar', 'Traz de volta um card arquivado.', 'A', 'admin'],
    ['producao.card.voltar_pcp', 'Pode mover a peça para o PCP', 'A peça em produção volta como vaga do pedido ou reposição.', 'A', 'admin'],
    ['producao.card.trocar_pecas', 'Pode trocar peças entre pedidos', 'Troca a peça de um pedido pela de outro.', 'D', 'admin logistica'],
    ['producao.card.recuperar', 'Pode recuperar peça cancelada', 'Traz de volta a peça que saiu da coluna de cancelados.', 'A', 'admin'],
  ]),
  ...tela('producao', 'producao', 'Conversa e anexos do card', [
    ['producao.card.comentar', 'Pode comentar', 'Escreve nos cards que ela vê.', 'O', 'todos'],
    ['producao.card.mensagem_propria', 'Pode editar e apagar a própria mensagem', 'Só o que ela mesma escreveu.', 'O', 'todos'],
    ['producao.card.mensagem_outros', 'Pode apagar mensagem dos outros', 'Tira do card a mensagem de qualquer pessoa.', 'A', '', { reservada: true }],
    ['producao.card.mensagem_historico', 'Pode ver mensagem apagada e versões antigas', 'O que foi escrito antes de editar ou apagar.', 'A', 'admin'],
    ['producao.anexo.enviar', 'Pode anexar', 'Envia foto e arquivo nos cards que ela vê.', 'O', 'todos'],
    ['producao.anexo.tirar', 'Pode tirar anexo', 'Os que ela enviou e os dos cards que ela edita.', 'O', 'todos'],
    ['producao.anexo.ver_tirado', 'Pode ver anexo tirado', 'Abre o que já foi removido do card.', 'A', 'admin'],
  ]),
  ...tela('producao', 'producao', 'Cards avulsos', [
    ['producao.avulso.criar', 'Pode criar card avulso', 'Cria trabalho que não vem de pedido.', 'G', 'admin logistica lider'],
    ['producao.avulso.editar', 'Pode editar avulso (todos)', 'Alcança qualquer card avulso.', 'A', 'admin'],
    ['producao.avulso.editar_meus', 'Pode editar avulso (meus)', 'Só os que criou ou em que é responsável.', 'O', 'todos'],
    ['producao.avulso.concluir', 'Pode concluir avulso', 'Encerra o avulso que ela edita ou que está no setor dela.', 'O', 'todos'],
    ['producao.avulso.lancar', 'Pode lançar avulso na produção', 'Manda o avulso que ela alcança para um setor.', 'O', 'todos'],
    ['producao.avulso.lancar_todos', 'Pode lançar qualquer avulso na produção', 'Mesmo os que ela não edita.', 'D', 'admin logistica'],
  ]),

  // --------------------------------------------------------- PCP E PEDIDOS
  ...tela('pcp', 'pcp_pedidos', 'PCP', [
    ['pcp.quadro.ver', 'Pode ver o PCP', 'Abre o PCP: reabastecimento, pedidos aguardando e todos os pedidos.', 'D', 'admin logistica'],
    ['pcp.pedido.liberar', 'Pode liberar pedido', 'Manda o pedido para a produção.', 'D', 'admin logistica'],
    ['pcp.pedido.liberar_parcial', 'Pode fazer liberação parcial', 'Libera só parte das peças do pedido.', 'D', 'admin logistica'],
    // SESSAO-76c: o líder nunca alcançou o card do pedido (ele mora no PCP) — o "lider" saiu do "hoje"
    ['pcp.pedido.standby', 'Pode pôr em standby', 'Segura e solta o pedido que ela alcança.', 'D', 'admin logistica'],
    ['pcp.pedido.ocultar', 'Pode ocultar do PCP', 'Tira o pedido da lista sem cancelar.', 'D', 'admin logistica'],
    ['pcp.pedido.remover', 'Pode remover do PCP', 'O jeito antigo de tirar o pedido da lista.', 'D', 'admin logistica'],
    ['pcp.pedido.cancelar', 'Pode cancelar a fabricação', 'Cancela a fabricação do pedido.', 'D', 'admin logistica'],
    ['pcp.pedido.devolver', 'Pode devolver ao PCP o que foi tirado', 'O pedido oculto volta para a lista.', 'D', 'admin logistica'],
    ['pcp.pedido.ajustar', 'Pode ajustar pedidos em massa', 'Muda a situação e arquiva vários pedidos.', 'S', 'super', { soSuper: true }],
    ['pcp.pedido.incluir', 'Pode fazer lançamento manual', 'Inclui no PCP um pedido que não entrou sozinho.', 'D', 'admin logistica'],
    ['pcp.avisos.resolver', 'Pode resolver os avisos do PCP', 'Vê e decide os avisos de mudança no pedido.', 'D', 'admin logistica'],
    ['pcp.ajuste.abrir', 'Pode abrir ajuste de peça', 'Manda a peça pronta de volta para um conserto.', 'D', 'admin logistica'],
    ['pcp.producao.definir_id', 'Pode definir o número de produção', 'Muda o número de produção do card.', 'D', 'admin logistica'],
  ]),
  ...tela('pcp', 'pcp_pedidos', 'Pedidos', [
    ['pedidos.todos.ver', 'Pode ver todos os pedidos', 'A lista de pedidos e o andamento de cada um.', 'D', 'admin logistica'],
    ['pedidos.cancelados.ver', 'Pode ver cancelados', 'A lista dos pedidos cancelados.', 'D', 'admin logistica'],
    ['pedidos.entrega.mudar_data', 'Pode mudar a data da entrega', 'Corrige o prazo do pedido.', 'D', 'admin logistica'],
    ['pedidos.endereco.editar', 'Pode editar o endereço', 'Muda o endereço de entrega do pedido.', 'D', 'admin logistica'],
    ['pedidos.endereco.editar_entregue', 'Pode editar o endereço do que já foi entregue', 'Mesmo depois da entrega.', 'A', 'admin'],
    ['pedidos.pedido.voltar_pcp', 'Pode voltar o pedido ao PCP', 'O pedido volta para a lista do PCP.', 'D', 'admin logistica'],
    ['pedidos.pedido.devolver', 'Pode devolver o pedido', 'Registra a devolução do pedido.', 'D', 'admin logistica'],
    ['pedidos.tiny.ver', 'Pode ver os dados do Tiny no pedido', 'Pagamento, nota e observações que vêm do Tiny.', 'D', 'admin logistica'],
    ['pedidos.campos.preencher', 'Pode preencher os campos do pedido', 'Os campos criados em Configurações.', 'D', 'admin logistica'],
  ]),

  // --------------------------------------------------------------- PRODUTOS
  // SESSAO-88: os modelos que o FACTORY manda. Nascem só no Admin completo (o "tudo") e no Super admin.
  ...tela('produtos', 'producao', 'Modelos', [
    ['produtos.modelos.ver', 'Pode ver os modelos', 'A lista dos modelos do FACTORY, as versões e os produtos do Tiny ligados.', 'A', ''],
    ['produtos.modelos.aprovar', 'Pode aprovar e recusar modelos', 'Aprova ou recusa a versão que chegou e une um código novo a um modelo que já existe.', 'A', ''],
    ['produtos.modelos.ligar', 'Pode ligar e desligar produtos', 'Liga os produtos do Tiny (as cores) ao modelo e desfaz a ligação.', 'A', ''],
  ]),

  // -------------------------------------------------------------- LOGÍSTICA
  ...tela('logistica', 'logistica', 'Expedição', [
    ['logistica.expedicao.ver', 'Pode ver a expedição', 'As peças prontas e os pedidos em aguardo.', 'D', 'admin logistica'],
    ['logistica.peca.alocar', 'Pode dar uma peça a um pedido', 'Liga a peça do estoque ou sem dono ao pedido.', 'D', 'admin logistica'],
    ['logistica.peca.liberar', 'Pode liberar peça', 'Solta a peça de um pedido para outro destino.', 'D', 'admin logistica'],
    ['logistica.destino.decidir', 'Pode decidir o destino das peças', 'O que fazer com a peça de pedido cancelado.', 'D', 'admin logistica'],
  ]),
  ...tela('logistica', 'logistica', 'Estoque', [
    ['logistica.estoque.ver', 'Pode ver o estoque', 'Saldos, reservas e produtos.', 'D', 'admin logistica'],
    ['logistica.estoque.movimentar', 'Pode movimentar o estoque', 'Entrada, baixa e acerto de contagem.', 'D', 'admin logistica'],
    ['logistica.estoque.repor', 'Pode lançar reposição', 'Pede à produção mais peças de um produto.', 'D', 'admin logistica'],
    ['logistica.estoque.minimos', 'Pode definir os mínimos', 'O mínimo de cada produto e os mais vendidos.', 'D', 'admin logistica'],
    ['logistica.estoque.cobertura', 'Pode definir a cobertura', 'Para quantos dias o estoque deve durar.', 'D', 'admin logistica'],
    ['logistica.estoque.imagem', 'Pode trocar a foto do produto', 'A foto que aparece no estoque.', 'D', 'admin logistica'],
  ]),
  ...tela('logistica', 'logistica', 'Danificados e devoluções', [
    ['logistica.danificados.ver', 'Pode ver os danificados', 'As peças marcadas como danificadas.', 'D', 'admin logistica'],
    ['logistica.danificados.resolver', 'Pode resolver os danificados', 'Decide o que acontece com a peça.', 'D', 'admin logistica'],
    ['logistica.devolucao.ver', 'Pode ver a decisão pós devolução', 'Os pedidos que voltaram e esperam decisão.', 'D', 'admin logistica'],
    ['logistica.devolucao.decidir', 'Pode decidir a devolução', 'Escolhe o destino de cada peça devolvida.', 'D', 'admin logistica'],
  ]),

  // ------------------------------------------------------------------ ROTAS
  ...tela('rotas', 'rotas', 'Programação', [
    ['rotas.programacao.ver', 'Pode ver a programação', 'O calendário, o mapa e as rotas.', 'D', 'admin logistica'],
    ['rotas.programacao.programar', 'Pode programar um pedido', 'Escolhe o dia, o caminhão e a rota.', 'D', 'admin logistica'],
    ['rotas.programacao.desprogramar', 'Pode desprogramar', 'Tira o pedido da rota.', 'D', 'admin logistica'],
    // SESSAO-86 (o dono, 17/12): recebe com urgência e remarca SÓ o pedido que saiu da rota pela resposta do
    // cliente. Explícita: fora do "tudo" do Admin — nasce só para João Lucas e Guilherme, por ajuste de pessoa.
    ['rotas.programacao.remarcar', 'Recebe e pode remarcar rota de um pedido com entrega reagendada', 'Recebe com urgência o cliente que respondeu à mensagem da entrega e põe de volta na rota o pedido que saiu por pedido dele.', 'O', '', { explicita: true }],
    ['rotas.rota.montar', 'Pode montar e ordenar a rota', 'Define a ordem das paradas.', 'D', 'admin logistica'],
    ['rotas.rota.equipe', 'Pode escolher a equipe do caminhão', 'Quem vai em cada rota.', 'D', 'admin logistica'],
    ['rotas.rota.lancar', 'Pode lançar rotas', 'Manda os pedidos prontos para Rotas.', 'D', 'admin logistica'],
    ['rotas.parada.salvar', 'Pode criar e editar parada avulsa', 'Uma parada na rota que não é pedido.', 'D', 'admin logistica'],
    ['rotas.parada.concluir', 'Pode concluir parada avulsa', 'Marca a parada como feita ou não feita.', 'O', 'admin logistica'],
    ['rotas.parada.remover', 'Pode tirar parada avulsa', 'Remove a parada da rota.', 'D', 'admin logistica'],
    ['rotas.mapa.marcar', 'Pode marcar o ponto no mapa', 'Corrige onde fica o endereço.', 'D', 'admin logistica'],
  ]),
  ...tela('rotas', 'rotas', 'Entregas', [
    ['rotas.entregas.ver', 'Pode ver as entregas', 'A lista de Rotas: a entregar e entregues.', 'D', 'admin logistica'],
    ['rotas.entregas_do_dia.ver', 'Pode ver as entregas do dia (todas)', 'As rotas de todos os caminhões.', 'O', 'admin logistica'],
    ['rotas.entregas_do_dia.ver_minhas', 'Pode ver as entregas do dia (das minhas rotas)', 'Só as rotas em que está na equipe.', 'O', 'entregas'],
    ['rotas.entrega.confirmar', 'Pode confirmar entrega (todas)', 'Registra a entrega de qualquer pedido programado.', 'O', 'admin logistica'],
    ['rotas.entrega.confirmar_minhas', 'Pode confirmar entrega (das minhas rotas)', 'Só onde a pessoa está na equipe da rota.', 'O', 'todos'],
    ['rotas.entrega.parcial', 'Pode fazer entrega parcial', 'Entrega parte do pedido, nas entregas que ela alcança.', 'O', 'todos'],
    ['rotas.entrega.parcial_ver', 'Pode ver as entregas parciais', 'A lista dos pedidos entregues em parte.', 'D', 'admin logistica'],
    ['rotas.entrega.parcial_revogar', 'Pode revogar entrega parcial', 'Desfaz a decisão da entrega parcial.', 'D', 'admin logistica'],
    ['rotas.entrega.nao_realizada', 'Pode marcar entrega não realizada', 'Com o motivo, nas entregas que ela alcança.', 'O', 'todos'],
    ['rotas.entrega.desfazer', 'Pode desfazer entrega', 'Volta atrás numa entrega que ela alcança.', 'O', 'todos'],
    ['rotas.entrega.desfazer_antiga', 'Pode desfazer entrega fora do prazo', 'Mesmo quando o prazo normal já passou.', 'A', 'admin'],
    ['rotas.entrega.corrigir_dia', 'Pode corrigir o dia da entrega', 'Muda o dia em que a entrega aconteceu.', 'A', 'admin'],
  ]),
  // SESSAO-82 (o dono, 14/12/2026): os vendedores pedem vaga no caminhão e a logística
  // responde. SESSAO-82b: as portas dos pedidos de vaga chegaram (deixaram de ser reservadas).
  ...tela('rotas', 'rotas', 'Pedidos de vaga', [
    ['rotas.vagas.ver', 'Pode ver os pedidos de vaga', 'Os pedidos de vaga dos vendedores, com a saída e os móveis.', 'D', ''],
    ['rotas.vagas.responder', 'Pode responder os pedidos de vaga', 'Aprova, recusa, sugere outra data e desfaz a reserva.', 'D', ''],
  ]),
  ...tela('rotas', 'rotas', 'Capacidade dos caminhões', [
    ['rotas.capacidade.definir', 'Pode definir a capacidade dos caminhões', 'O limite de volumes, as saídas por dia, quem vê e fechar um dia ou uma saída.', 'D', ''],
  ]),

  // -------------------------------------------------------------- COMERCIAL
  // SESSAO-82 (o dono, 14/12/2026): a tela dos vendedores — as vagas nos caminhões sem os
  // dados dos outros vendedores. SESSAO-82b: pedir vaga ganhou a porta.
  ...tela('comercial', 'comercial', 'Painel do vendedor', [
    ['comercial.painel_vendedor.ver', 'Pode ver o painel do vendedor', 'As vagas nos caminhões e a simulação; dos outros vendedores, só bairro, cidade e volumes.', 'O', ''],
    ['comercial.painel_vendedor.ver_todos', 'Pode ver o painel de qualquer vendedor', 'Escolhe o vendedor no topo; sem escolher, vê tudo aberto.', 'A', ''],
    ['comercial.painel_vendedor.pedir_vaga', 'Pode pedir vaga no caminhão', 'Manda a simulação para a logística avaliar.', 'O', ''],
  ]),
  // SESSAO-75: a área inteira, botão a botão (o painel, o dashboard e as listas de
  // disparo com o que a 77 e a 78 trouxeram). Hoje quem tem o Comercial tem tudo.
  ...tela('comercial', 'comercial', 'Painel de recompra', [
    ['comercial.recompra.ver', 'Pode ver o painel de recompra', 'Os clientes e o histórico de compras.', 'D', 'admin comercial'],
    ['comercial.recompra.exportar', 'Pode exportar o resumo do painel', 'Baixa o resumo diário dos clientes.', 'D', 'admin comercial', { soTela: true }],
  ]),
  ...tela('comercial', 'comercial', 'Dashboard comercial', [
    ['comercial.dashboard.ver', 'Pode ver o dashboard comercial', 'Faturamento, itens e transições.', 'D', 'admin comercial'],
  ]),
  ...tela('comercial', 'comercial', 'Listas de disparo', [
    ['comercial.listas.ver', 'Pode ver as listas de disparo', 'As listas, os clientes de cada uma e o andamento.', 'D', 'admin comercial'],
    ['comercial.listas.exportar', 'Pode exportar a lista', 'Baixa os clientes da lista em planilha.', 'D', 'admin comercial', { soTela: true }],
    ['comercial.listas.criar', 'Pode criar listas de disparo', 'Monta uma lista nova a partir do painel.', 'D', 'admin comercial'],
    ['comercial.listas.renomear', 'Pode renomear a lista', 'Muda o nome de uma lista.', 'D', 'admin comercial'],
    ['comercial.listas.apagar', 'Pode apagar a lista', 'Exclui a lista inteira.', 'D', 'admin comercial'],
    ['comercial.listas.membros', 'Pode pôr e tirar clientes da lista', 'Acrescenta clientes e remove os que não devem receber.', 'D', 'admin comercial'],
    ['comercial.listas.corrigir_nome', 'Pode corrigir o nome do cliente na lista', 'O aviso de cliente sem nome de pessoa (o cadastro não muda).', 'D', 'admin comercial'],
    ['comercial.listas.mensagem', 'Pode escolher a mensagem e o atendimento', 'O modelo, as variáveis (inclusive as do pedido), quem atende e as etiquetas.', 'D', 'admin comercial'],
    ['comercial.listas.custo', 'Pode mudar o custo por mensagem', 'O valor de cada mensagem, na hora de disparar.', 'D', 'admin comercial'],
    ['comercial.listas.enviar_membro', 'Pode enviar para um cliente', 'O "Enviar" na linha de um cliente da lista.', 'D', 'admin comercial'],
    ['comercial.listas.disparar', 'Pode iniciar, pausar e encerrar o disparo', 'Liga e para a fila de envio e encerra a lista.', 'D', 'admin comercial'],
  ]),

  // ------------------------------------------------------------- DASHBOARDS
  ...tela('dashboards', 'producao', 'Dashboards', [
    ['dashboards.meu_desempenho.ver', 'Pode ver o próprio desempenho', 'O painel particular de cada um.', 'O', 'fabrica'],
    ['dashboards.tempos_pessoas.ver', 'Pode ver os próprios tempos', 'Tempos por pessoa, só os dela.', 'O', 'fabrica'],
    ['dashboards.tempos_pessoas.ver_todos', 'Pode ver os tempos de todos', 'Tempos por pessoa, da equipe inteira.', 'G', 'admin lider'],
    ['dashboards.tempos_producao.ver', 'Pode ver os tempos de produção', 'Só o que ela mesma produziu.', 'O', 'fabrica'],
    ['dashboards.tempos_producao.ver_setor', 'Pode ver os tempos de produção do setor', 'De todos, nos setores em que é gestor.', 'G', 'admin lider'],
    ['dashboards.tempos_painel.configurar', 'Pode configurar o painel de tempos', 'Quem aparece, as metas e a TV.', 'A', 'admin'],
    ['dashboards.visao_do_dia.ver', 'Pode ver a visão do dia', 'O resumo do dia dos setores em que é gestor.', 'G', 'admin lider'],
    ['dashboards.pessoas.ver', 'Pode ver o painel de pessoas', 'Quem está fazendo o quê nos setores dela.', 'G', 'admin lider'],
    ['dashboards.qualidade.ver', 'Pode ver o painel de qualidade', 'Danificados e pareceres dos setores dela.', 'G', 'admin lider'],
    ['dashboards.motivos.ver', 'Pode ver o painel de motivos', 'Os motivos de pausa e de movimento.', 'G', 'admin lider'],
    ['dashboards.metas.gerir', 'Pode criar metas para a equipe', 'Nos setores em que é gestor.', 'G', 'admin lider'],
    ['dashboards.metas.ver_todas', 'Pode ver e editar as metas de todos', 'De qualquer setor e pessoa.', 'A', 'admin'],
  ]),

  // ------------------------------------------------------------------- CHAT
  ...tela('chat', 'administrativo', 'Chat', [
    ['chat.conversar', 'Pode conversar', 'Abre o chat, lê e escreve.', 'O', 'todos'],
    ['chat.grupo.criar', 'Pode criar grupo', 'Vale quando a empresa deixa todos criarem grupos.', 'O', 'todos'],
    ['chat.grupo.criar_sempre', 'Pode criar grupo mesmo com a criação fechada', 'Também cria canais.', 'G', 'admin lider'],
    ['chat.canal_avisos.criar', 'Pode criar canal de avisos', 'E escolher o público dele.', 'A', 'admin'],
    ['chat.mencionar_todos', 'Pode mencionar todos', 'Chama o grupo inteiro numa mensagem.', 'O', 'todos'],
    ['chat.ligar', 'Pode ligar', 'Faz chamada de voz e vídeo.', 'O', 'todos'],
    ['chat.gravar', 'Pode gravar a chamada', 'Quando a gravação está ligada na empresa.', 'O', 'todos'],
    ['chat.mensagem.fixar', 'Pode fixar mensagem', 'No alto da conversa.', 'O', 'todos'],
    ['chat.mensagem.apagar_outros', 'Pode apagar mensagem dos outros', 'Nos grupos que ela administra.', 'A', '', { reservada: true }],
    ['chat.mensagem.historico', 'Pode ver mensagem apagada e versões antigas', 'Nas conversas de que participa.', 'A', 'admin'],
    ['chat.grupos.administrar', 'Pode administrar os grupos de que participa', 'Mesmo sem ser administrador do grupo.', 'A', 'admin'],
    ['chat.figurinhas.empresa', 'Pode cuidar das figurinhas da empresa', 'Cria e edita o pacote que todos usam.', 'A', 'admin'],
    ['chat.grupos_excluidos.ver', 'Pode ver os grupos excluídos', 'As conversas apagadas por todos.', 'S', 'super', { soSuper: true }],
  ]),

  // --------------------------------------------------- AFAZERES E SUGESTÕES
  ...tela('inicio', 'administrativo', 'Afazeres do time', [
    ['inicio.afazeres.time', 'Pode cuidar dos afazeres do time', 'Cria e acompanha tarefas nos setores em que é gestor.', 'G', 'admin lider'],
    ['inicio.afazeres.todos', 'Pode cuidar dos afazeres de todos', 'Tarefas de qualquer setor.', 'A', 'admin'],
  ]),
  ...tela('inicio', 'administrativo', 'Sugestões de melhoria', [
    ['inicio.sugestoes.enviar', 'Pode enviar sugestão', 'Manda uma ideia e acompanha o quadro.', 'O', 'todos'],
    ['inicio.sugestoes.mover', 'Pode aprovar e mover as sugestões', 'Cuida do quadro de sugestões.', 'S', 'super', { soSuper: true }],
  ]),

  // ---------------------------------------------------------- CONFIGURAÇÕES
  ...tela('configuracoes', 'administrativo', 'Equipe', [
    ['configuracoes.equipe.ver', 'Pode ver a equipe', 'O gestor vê só o time dele.', 'G', 'admin lider'],
    ['configuracoes.equipe.cadastrar', 'Pode cadastrar pessoa', 'Sempre em nível abaixo do dela.', 'G', 'admin lider'],
    ['configuracoes.equipe.editar', 'Pode editar o cadastro', 'Nome, login, e-mail, telefone e setores.', 'A', 'admin'],
    ['configuracoes.equipe.vinculos', 'Pode pôr e tirar gente dos setores', 'Nos setores em que é gestor.', 'G', 'admin lider'],
    ['configuracoes.equipe.arquivar', 'Pode arquivar e reativar', 'A pessoa perde o acesso e a história fica.', 'A', 'admin'],
    ['configuracoes.equipe.excluir', 'Pode excluir', 'Só quem ainda não tem história na plataforma.', 'A', 'admin'],
    ['configuracoes.equipe.resetar_senha', 'Pode liberar a troca de senha', 'Decide os pedidos de "Esqueci minha senha".', 'A', 'admin'],
    ['configuracoes.equipe.pin', 'Pode definir o PIN', 'O PIN do tablet de quem é do time dela.', 'G', 'admin lider'],
    ['configuracoes.equipe.nascimento', 'Pode ver e mudar a data de nascimento', 'De quem é do time dela.', 'A', 'admin'],
  ]),
  ...tela('configuracoes', 'administrativo', 'Cargos e permissões', [
    ['configuracoes.cargos.ver', 'Pode ver os cargos', 'A lista de cargos e o que cada um libera.', 'A', 'admin'],
    ['configuracoes.cargos.gerir', 'Pode criar e editar cargos', 'Só de níveis abaixo do dela.', 'A', 'admin'],
    ['configuracoes.permissoes.ajustar', 'Pode trocar o cargo e ajustar por pessoa', 'Só no time dela e só com o que ela mesma tem.', 'G', 'admin lider'],
  ]),
  ...tela('configuracoes', 'producao', 'Setores e etapas', [
    ['configuracoes.setores.ver', 'Pode abrir Setores e etapas', 'A estrutura da produção.', 'G', 'admin lider', { soTela: true }],
    ['configuracoes.setores.editar', 'Pode criar e editar setores', 'O cadastro dos setores.', 'A', 'admin'],
    ['configuracoes.setores.etapas', 'Pode editar as etapas', 'Nos setores em que é gestor.', 'G', 'admin lider'],
    ['configuracoes.setores.limite', 'Pode mudar o limite de trabalhos por pessoa', 'Nos setores em que é gestor.', 'G', 'admin lider'],
    ['configuracoes.setores.qualidade', 'Pode ligar o estado da peça', 'Quais setores pedem a marcação da qualidade.', 'A', 'admin'],
    ['configuracoes.setores.pin', 'Pode definir o PIN do setor', 'A entrada do tablet de cada setor.', 'A', 'admin'],
    ['configuracoes.imagens.enviar', 'Pode enviar imagens do cadastro', 'As fotos de produtos, caminhões e setores.', 'G', 'admin lider'],
  ]),
  ...tela('configuracoes', 'administrativo', 'Avisos', [
    ['configuracoes.avisos.ver', 'Pode abrir a tela de avisos', 'Escolhe os avisos que ela mesma recebe.', 'G', 'admin lider', { soTela: true }],
    ['configuracoes.avisos.dos_outros', 'Pode escolher os avisos dos outros', 'O que cada pessoa recebe.', 'A', 'admin'],
  ]),
  ...tela('configuracoes', 'producao', 'Controle de tempo', [
    ['configuracoes.tempo.regras', 'Pode mudar as regras de tempo', 'Expediente, calendário, pausas e modelos.', 'A', 'admin'],
    ['configuracoes.tempo.hora_extra', 'Pode registrar hora extra', 'Nos setores em que é gestor.', 'G', 'admin lider'],
    ['configuracoes.tempo.decidir', 'Pode decidir os tempos duvidosos', 'Nos setores em que é gestor.', 'G', 'admin lider'],
  ]),
  ...tela('configuracoes', 'logistica', 'Estoque, produtos e caminhões', [
    ['configuracoes.estoque.gerir', 'Pode configurar o estoque', 'Reposição automática, corte e a ligação do saldo com o Tiny.', 'A', 'admin'],
    ['configuracoes.produtos.gerir', 'Pode classificar os produtos', 'Móvel, insumo ou peça.', 'A', 'admin'],
    ['configuracoes.caminhoes.gerir', 'Pode cuidar dos caminhões', 'Cadastra, edita e arquiva.', 'A', 'admin'],
  ]),
  ...tela('configuracoes', 'administrativo', 'Utilitários', [
    ['configuracoes.motivos.gerir', 'Pode cuidar dos motivos', 'As listas de motivos que as telas pedem.', 'A', 'admin'],
    ['configuracoes.etiquetas.criar', 'Pode criar etiqueta', 'Uma etiqueta nova para os cards.', 'G', 'admin lider'],
    ['configuracoes.etiquetas.gerir', 'Pode editar e apagar etiquetas', 'As que já existem.', 'A', 'admin'],
    ['configuracoes.campos.gerir', 'Pode cuidar dos campos', 'Os campos a mais dos cards e pedidos.', 'A', 'admin'],
    ['configuracoes.pcp.prazo_ocultos', 'Pode mudar o prazo dos pedidos ocultos', 'Quantos dias eles ficam na lista.', 'A', 'admin'],
  ]),
  ...tela('configuracoes', 'administrativo', 'Chat, API e arquivos', [
    ['configuracoes.chat.gerir', 'Pode configurar o chat', 'Quem cria grupos, as chamadas e a gravação.', 'A', 'admin'],
    ['configuracoes.api.gerir', 'Pode cuidar da API', 'As chaves e os avisos para outros sistemas.', 'A', 'admin'],
    ['configuracoes.interleads.ver', 'Pode ver a ligação com a Interleads', 'Se a chave está certa e se as respostas estão ligadas.', 'A', 'admin'],
    ['configuracoes.interleads.ligar', 'Pode ligar e desligar as respostas da Interleads', 'As respostas dos clientes voltando para a lista.', 'A', 'admin'],
    // SESSAO-80 (trazida na 76c): a mensagem da véspera para o cliente da rota — a tela é só de admin
    ['configuracoes.mensagens_entrega.gerir', 'Pode cuidar das mensagens de entrega', 'A mensagem da véspera para o cliente da rota: o horário, o modelo e o teste.', 'A', 'admin'],
    ['configuracoes.espaco.ver', 'Pode ver o espaço dos arquivos', 'Quanto os arquivos ocupam.', 'A', 'admin'],
  ]),

  // ----------------------------------------------------------------- AVISOS
  ...tela('avisos', 'administrativo', 'Receber avisos', [
    ['avisos.pcp', 'Recebe os avisos do PCP', 'O que muda nos pedidos do PCP.', 'D', 'admin pcp'],
    ['avisos.logistica', 'Recebe os avisos da logística', 'Devolução e pedido cancelado com móveis.', 'D', 'admin logistica'],
    ['avisos.lideranca', 'Recebe os avisos da liderança', 'Qualidade e tempo dos setores dela.', 'G', 'admin lider'],
    ['avisos.admin', 'Recebe os avisos de admin', 'Pedidos de senha e o que precisa de decisão.', 'A', 'admin'],
    // SESSAO-81 (o dono, 14/12/2026): o aviso "Peça pronta na Expedição" ganha um público próprio — quem cuida da Expedição recebe sem receber os outros avisos de admin
    ['avisos.peca_pronta', 'Recebe o aviso de peça pronta na Expedição', 'Cada peça de pedido que fica pronta e chega à Expedição.', 'D', 'admin'],
    ['avisos.sistema', 'Recebe os erros das automações sem precisar ligar', 'Já nasce ligado.', 'S', 'super', { soSuper: true }],
  ]),

  // ---------------------------------------------------------- MODOS DE TELA
  ...tela('modos', 'producao', 'Modo tablet', [
    ['modos.tablet.so', 'Conta de aparelho: vive só no modo tablet', 'O tablet do setor. Cada gesto pede o PIN de uma pessoa.', 'O', 'tablet', { explicita: true, modo: 'tablet' }],
    ['modos.tablet.abrir', 'Pode abrir o modo tablet', 'Abre o modo tablet na própria conta.', 'O', 'todos', { soTela: true }],
  ]),
  ...tela('modos', 'producao', 'Modo TV', [
    ['modos.tv.so', 'Conta da TV: vive só no modo TV', 'A conta que fica ligada na TV do galpão.', 'O', 'so_tv', { explicita: true, modo: 'tv' }],
    ['modos.tv.abrir', 'Pode abrir o modo TV', 'Abre a TV pelo endereço.', 'O', 'admin tv'],
    ['modos.tv.botao', 'Tem o botão do modo TV', 'O botão ▶ Modo TV aparece para ela.', 'O', 'tv', { explicita: true, soTela: true }],
  ]),
  ...tela('modos', 'rotas', 'Modo entregador', [
    ['modos.entregador.so', 'Conta de entregador: vive só nas Entregas do dia', 'Não abre o resto da plataforma.', 'O', 'so_entregas', { explicita: true, modo: 'entregador' }],
  ]),

  // ------------------------------------------------------ SÓ O SUPER ADMIN
  ...tela('super', 'administrativo', 'Plataforma', [
    ['super.automacoes', 'Automações', 'Cria, liga e apaga as automações.', 'S', 'super', { soSuper: true }],
    ['super.auditoria', 'Auditoria', 'Tudo o que cada pessoa fez.', 'S', 'super', { soSuper: true }],
    ['super.tiny', 'Integração com o Tiny', 'Liga, desliga, autoriza e faz as cargas.', 'S', 'super', { soSuper: true }],
    ['super.areas', 'Áreas da empresa', 'Cria e renomeia as áreas.', 'S', '', { soSuper: true }],
    ['super.cargos_admin', 'Cargos de nível Admin', 'Cria e edita cargos de Admin.', 'S', '', { soSuper: true }],
    ['super.espiao', 'Modo espião', 'O mundo à parte para testar.', 'S', '', { soSuper: true }],
    ['super.convidados', 'Convidados de teste', 'Quem entra no mundo à parte.', 'S', '', { soSuper: true }],
  ]),
]

export const POR_CODIGO: ReadonlyMap<string, Permissao> = new Map(CATALOGO.map((p) => [p.codigo, p]))
