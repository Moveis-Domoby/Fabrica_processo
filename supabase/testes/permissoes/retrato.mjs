/**
 * SESSAO-74 · O RETRATO das 26 contas em 08/12/2026 (a investigação de uso): o
 * que cada uma tinha ANTES da troca. Sem CPF, telefone, e-mail ou PIN de ninguém.
 */
const TODOS = 'pcp secc cnc fitamento furacao montagem limpeza_embalagem estoque aguardo devolucao rotas'
const SETORES = { pcp: 1, secc: 2, cnc: 3, fitamento: 4, furacao: 5, montagem: 6, limpeza_embalagem: 7, estoque: 8, rotas: 9, aguardo: 235, devolucao: 239 }

const p = (id, usuario, papel, modulos, setores, o = {}) => ({
  id, usuario, papel, modulos: modulos.split(' '), super_admin: false, conta_tablet: false, pode_auxiliar: false, ativo: true, ...o,
  setores: setores ? setores.split(' ').map((s) => ({ codigo: s.replace('*', ''), id: SETORES[s.replace('*', '')], gestor: s.endsWith('*') })) : [],
})
const aux = { pode_auxiliar: true }
const tab = { conta_tablet: true }

export const RETRATO = [
  p('f7b6de24-ffb5-4539-94f7-bbc42647f5d0', 'wallace', 'admin', 'fabrica comercial tv', '', { super_admin: true }),
  p('ac679f3b-c1c3-4be2-80be-fa8244a63fb4', 'guilherme', 'admin', 'fabrica tv', TODOS.replace(/\w+/g, '$&*'), aux),
  p('78c5576c-ee70-459a-9f8e-2eee85c180d6', 'anderson', 'admin', 'fabrica', TODOS.replace(' devolucao', '')),
  p('73eda6b6-862d-46d3-9117-927324fe161b', 'augusto', 'admin', 'fabrica', TODOS),
  p('8129ca4c-cb3c-4496-be46-2eb89effe5a7', 'parizot', 'admin', 'fabrica', TODOS),
  p('fd47dd26-b50e-4e40-9bd5-d46a20c0d3de', 'testes', 'admin', 'fabrica', TODOS),
  p('36017059-a6db-4e41-901e-f07302d5a51e', 'danielfelipe', 'operador', 'fabrica', 'secc* cnc fitamento furacao montagem', aux),
  p('85730622-a62d-40b0-b1de-93ca5b8bce65', 'alissonhanyell', 'operador', 'fabrica', 'secc cnc fitamento furacao montagem', aux),
  p('0476c587-ace3-48d5-b6e2-41fe3167c13b', 'franklinmarcel', 'operador', 'fabrica', 'montagem', aux),
  p('ae4bb85a-55a6-485c-8228-39c5d672c806', 'franklinildo', 'operador', 'fabrica', 'montagem', aux),
  p('fb3a5c03-1e7d-47d6-be95-5b39a877a06a', 'geovanemarcos', 'operador', 'entregas', 'cnc fitamento furacao limpeza_embalagem rotas', aux),
  p('ce1a845c-4c7c-4d2a-8541-46143087a2c3', 'joaopedro', 'operador', 'entregas', 'fitamento montagem limpeza_embalagem estoque rotas', aux),
  p('1f0ac333-01cc-4ef8-9f92-04033221203c', 'klebercosta', 'operador', 'entregas', 'fitamento furacao limpeza_embalagem estoque rotas', aux),
  p('036f5561-bfeb-4fb6-a733-965ec24c5702', 'viniciusmarcolino', 'operador', 'fabrica', 'fitamento limpeza_embalagem rotas', aux),
  p('280ab52e-aa24-4def-8f93-dee7525ab35c', 'joaolucas', 'operador', 'fabrica', TODOS, aux),
  p('30c8e29a-ebce-4103-9b4b-b17d71e5b41c', 'andsonfabio', 'logistica', 'fabrica', 'limpeza_embalagem rotas', aux),
  // SESSAO-82c: os dois vendedores com o nome do cadastro real (a atualização que os liga ao Tiny acha pelo nome)
  p('325039f2-61ac-47a6-bccc-35c1051f420f', 'gabrielmorais', 'logistica', 'fabrica', 'estoque rotas', { nome: 'Gabriel Ferreira de Morais' }),
  p('13b8a602-fa8a-4222-aecb-8901054f6e9a', 'gessica', 'logistica', 'fabrica', 'estoque rotas', { nome: 'Lisandra Gessica' }),
  p('712cad40-a3d0-4ae6-941c-351ae6cf07d8', 'tablet-s2', 'operador', 'fabrica', 'secc', tab),
  p('2809df6d-55a6-4453-85a4-9c8dad4879d6', 'tablet-s3', 'operador', 'fabrica', 'cnc', tab),
  p('337c2854-9f46-4efd-8bea-be57ae6af0b5', 'tablet-s4', 'operador', 'fabrica', 'fitamento', tab),
  p('b87a7cd9-8330-49e5-9e39-58bffc89e7d6', 'tablet-s5', 'operador', 'fabrica', 'furacao', tab),
  p('bcc6d730-9454-4ce6-943a-ff46aa2aa020', 'tablet-s6', 'operador', 'fabrica', 'montagem', tab),
  p('c9bedf34-ec6e-45bb-8f4c-d8a479d601e2', 'tablet-s7', 'operador', 'fabrica', 'limpeza_embalagem', tab),
  p('65658ad4-c9be-45c3-9c8d-57dc7bc027dc', 'felipe', 'admin', 'fabrica', 'estoque', { ativo: false }),
  p('dd92ea82-fb9c-4356-b334-d04fb3c2c351', 'teste21', 'operador', 'fabrica', 'montagem', { ativo: false, ...aux }),
]

/** O id do login no teste: o próprio id da pessoa com o primeiro dígito trocado. */
export const login = (usuario) => {
  const x = RETRATO.find((r) => r.usuario === usuario)
  return `${x.id.startsWith('0') ? '1' : '0'}${x.id.slice(1)}`
}

/**
 * O acesso que só existia por acidente de regra e NUNCA foi usado (regra 3 da
 * conversão). APROVADO PELO DONO EM 10/12/2026 (D-558, vigente), com as palavras
 * dele: "pode tirar tudo da lista de acessos por acidente" — Vinícius: PCP,
 * Pedidos, Estoque, Danificados, Devolução e destino da peça (Rotas e Entregas
 * continuam); Daniel, Alisson, Franklin Marcel, Franklinildo, Geovane, João Pedro,
 * Kleber e Gabriel: abrir o tablet na própria conta; Gabriel e Géssica: mover peça
 * pela logística pelo PIN. Qualquer outra coisa que era sim e virou não reprova.
 */
const PCP_E_ESTOQUE = /^(pcp\.|logistica\.(estoque|danificados|destino|devolucao)\.|pedidos\.(todos\.ver|cancelados\.ver|pedido\.voltar_pcp))/
export const ACIDENTES = {
  viniciusmarcolino: (c) => PCP_E_ESTOQUE.test(c),
  gabrielmorais: (c) => ['modos.tablet.abrir', 'producao.pin.mover_logistica'].includes(c),
  gessica: (c) => c === 'producao.pin.mover_logistica',
  ...Object.fromEntries(
    ['danielfelipe', 'alissonhanyell', 'franklinmarcel', 'franklinildo', 'geovanemarcos', 'joaopedro', 'klebercosta']
      .map((u) => [u, (c) => c === 'modos.tablet.abrir']),
  ),
  // SESSAO-76c (B-027…B-042): a conta do tablet nunca abriu o chat nem as sugestões (a casa
  // dela é o /tablet, fora da casca com o balão e o menu): a permissão do banco era acidente
  ...Object.fromEntries(
    ['tablet-s2', 'tablet-s3', 'tablet-s4', 'tablet-s5', 'tablet-s6', 'tablet-s7']
      .map((u) => [u, (c) => c.startsWith('chat.') || c.startsWith('inicio.sugestoes.')]),
  ),
}

/** O que a investigação viu cada pessoa USAR: nunca pode virar não, nem com a lista acima. */
const PRODUCAO = ['producao.quadro.ver', 'producao.card.executar', 'producao.card.mover', 'producao.avulso.concluir', 'producao.auxiliar', 'producao.pin.qualquer_setor']
export const USADO = {
  guilherme: ['modos.tv.botao', 'modos.tv.abrir', 'modos.tablet.abrir', 'pcp.pedido.liberar', 'pcp.pedido.standby', 'producao.card.mover_para_fila', 'producao.card.priorizar',
    'configuracoes.equipe.editar', 'configuracoes.setores.pin', 'configuracoes.equipe.arquivar', 'configuracoes.tempo.decidir', 'logistica.estoque.repor', 'logistica.devolucao.decidir', 'comercial.recompra.ver'],
  anderson: ['rotas.entregas.ver', 'rotas.programacao.programar', 'rotas.programacao.desprogramar', 'pcp.quadro.ver', 'logistica.peca.alocar', 'producao.card.executar', 'rotas.entrega.confirmar'],
  augusto: ['rotas.programacao.programar', 'rotas.parada.salvar', 'pedidos.entrega.mudar_data', 'logistica.peca.alocar', 'comercial.dashboard.ver', 'inicio.afazeres.time'],
  danielfelipe: [...PRODUCAO, 'producao.card.mover_para_fila'],
  alissonhanyell: PRODUCAO,
  franklinmarcel: PRODUCAO,
  franklinildo: PRODUCAO,
  geovanemarcos: [...PRODUCAO, 'rotas.entregas_do_dia.ver_minhas'],
  joaopedro: [...PRODUCAO, 'rotas.entregas_do_dia.ver_minhas'],
  klebercosta: [...PRODUCAO, 'rotas.entregas_do_dia.ver_minhas'],
  viniciusmarcolino: [...PRODUCAO, 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver', 'rotas.entrega.confirmar', 'rotas.entrega.nao_realizada', 'rotas.entrega.desfazer',
    'producao.anexo.enviar', 'pedidos.pedido.devolver', 'rotas.programacao.ver', 'rotas.programacao.desprogramar', 'rotas.parada.concluir', 'rotas.parada.remover', 'logistica.expedicao.ver', 'avisos.logistica'],
  joaolucas: ['rotas.programacao.ver', 'rotas.programacao.programar', 'rotas.programacao.desprogramar', 'rotas.rota.montar', 'rotas.mapa.marcar', 'rotas.parada.salvar', 'rotas.parada.remover',
    'rotas.entregas.ver', 'rotas.entrega.confirmar', 'rotas.entrega.desfazer', 'pedidos.endereco.editar', 'pedidos.pedido.devolver', 'pcp.quadro.ver', 'pcp.pedido.liberar', 'pcp.pedido.cancelar',
    'pcp.pedido.standby', 'pedidos.pedido.voltar_pcp', 'pedidos.todos.ver', 'pedidos.cancelados.ver', 'logistica.expedicao.ver', 'logistica.peca.alocar', 'logistica.estoque.ver', 'logistica.danificados.ver',
    'producao.card.trocar_pecas', 'producao.card.executar', 'modos.tablet.abrir', 'inicio.sugestoes.enviar', 'avisos.pcp', 'avisos.logistica'],
  andsonfabio: ['modos.tablet.abrir', 'producao.pin.mover_logistica', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver', 'rotas.entrega.confirmar', 'rotas.entrega.nao_realizada', 'rotas.programacao.programar',
    'rotas.programacao.desprogramar', 'rotas.rota.montar', 'logistica.expedicao.ver', 'logistica.estoque.ver', 'pedidos.todos.ver', 'producao.quadro.ver_todos', 'chat.conversar'],
  gabrielmorais: ['rotas.entregas.ver', 'rotas.programacao.ver', 'logistica.estoque.ver', 'chat.conversar', 'avisos.logistica'],
  gessica: ['logistica.estoque.ver', 'modos.tablet.abrir', 'rotas.entregas.ver', 'pedidos.todos.ver', 'chat.conversar', 'avisos.logistica'],
}
