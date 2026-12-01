/**
 * Os dados de MENTIRA desta frente (SESSAO-65) por cima dos da fundação:
 * mensagens de sistema no formato novo, enquetes, o canal de avisos com
 * "pedir ciência" e "visto por N", um grupo em que só administradores
 * enviam e um grupo arquivado. Nomes inventados.
 */
import { EU, iso, PESSOAS } from './dados'

const MIN = 60_000
const HORA = 60 * MIN
type Linha = Record<string, unknown>
const { ana, bruno, carla, davi, elisa } = PESSOAS

function msg(conversa: number, id: number, autor: { id: string; nome: string } | null, texto: string, msAtras: number, extra: Linha = {}): Linha {
  return {
    id,
    conversa_id: conversa,
    autor_id: autor?.id ?? null,
    autor_nome: autor?.nome ?? 'Sistema',
    autor_foto: null,
    tipo: 'texto',
    texto,
    dados: null,
    criada_em: iso(msAtras),
    card_id: null,
    editada_em: null,
    apagada_em: null,
    editada_vezes: 0,
    encaminhada: false,
    cliente_id: null,
    resposta: null,
    reacoes: [],
    favorita: false,
    ...extra,
  }
}
const sistema = (conversa: number, id: number, autor: { id: string; nome: string } | null, msAtras: number, dados: Linha) =>
  msg(conversa, id, autor, 'Atualização do grupo', msAtras, { tipo: 'sistema', dados })

/** As do grupo da Montagem (conversa 2) que esta frente acrescenta (as mais novas). */
export function extrasDoGrupo(): Linha[] {
  return [
    msg(2, 2046, eu(), 'Almoço amanhã: qual horário fica melhor para a equipe?', 1 * MIN, {
      tipo: 'enquete',
      dados: { opcoes: ['11h', '11h30', '12h', 'Tanto faz'], multipla: false },
      enquete: { contagem: [2, 4, 1, 0], votantes: 7, minhas: [1] },
    }),
    msg(2, 2045, bruno, 'Que dias vocês podem fazer hora extra?', 1.5 * MIN, {
      tipo: 'enquete',
      dados: { opcoes: ['Segunda', 'Quarta', 'Sexta'], multipla: true },
      enquete: { contagem: [3, 1, 2], votantes: 4, minhas: [] },
    }),
    msg(2, 2044, ana, '@Wellington Prado e @todos: amanhã tem conferência do esquadro às 8h', 1.8 * MIN, { dados: { mencoes: [EU], todos: true } }),
    sistema(2, 2043, ana, 1.9 * MIN, { acao: 'admin_promovido', alvos: [{ id: EU, nome: 'Wellington Prado' }] }),
    sistema(2, 2042, ana, 1.95 * MIN, { acao: 'membro_adicionado', alvos: [{ id: carla.id, nome: carla.nome }, { id: elisa.id, nome: 'Elisa Fontes' }], qtd: 2 }),
    sistema(2, 2041, ana, 1.98 * MIN, { acao: 'nome', nome: 'Montagem — turno da manhã' }),
  ]
}
function eu() {
  return PESSOAS.eu
}

/** Avisos gerais (conversa 1): eu publico — o meu aviso com ciência e um da Ana que eu ainda não confirmei. */
export function mensagensDosAvisos(): Linha[] {
  return [
    msg(1, 905, eu(), 'A partir de segunda, o uso de *protetor auricular* é obrigatório na SECC e na FURAÇÃO.', 20 * MIN, {
      dados: { pedir_ciencia: true },
      ciencia: { qtd: 12, minha: false },
      vistos: 18,
      reacoes: [{ emoji: '👍', qtd: 6, minha: false }],
    }),
    msg(1, 904, ana, 'Novo horário do refeitório: 11h30 às 13h. Confirme que leu.', 2 * HORA, {
      dados: { pedir_ciencia: true },
      ciencia: { qtd: 20, minha: false },
      vistos: 25,
    }),
    msg(1, 903, ana, 'Amanhã a fábrica abre às 7h — tragam o EPI.', 3 * HORA, { vistos: 29 }),
    msg(1, 902, null, '🎉 Hoje é aniversário de Davi Rocha! Parabéns — toda a Domoby deseja um ótimo dia.', 5 * HORA, { tipo: 'aniversario' }),
  ]
}

/** Canal da SECC (conversa 10): eu só leio — o aviso pede ciência e eu ainda não confirmei. */
export function mensagensDaSecc(): Linha[] {
  return [
    msg(10, 1003, davi, 'Troca das serras na quinta às 14h. A SECC para 30 minutos.', 30 * MIN, {
      dados: { pedir_ciencia: true },
      ciencia: { qtd: 3, minha: false },
      vistos: 5,
    }),
    msg(10, 1002, davi, 'Lembrete: a área da seccionadora é só para quem está escalado.', 1 * HORA, { vistos: 7, reacoes: [{ emoji: '👍', qtd: 4, minha: true }] }),
    sistema(10, 1001, PESSOAS.ana, 2 * HORA, { acao: 'criou', nome: 'Segurança da SECC' }),
  ]
}

export function mensagensSoAdmins(): Linha[] {
  return [
    msg(11, 1102, ana, 'Escala da semana publicada no quadro.', 2 * HORA),
    sistema(11, 1101, ana, 3 * HORA, { acao: 'so_admins_enviam', ligado: true }),
  ]
}

export function mensagensArquivado(): Linha[] {
  return [
    sistema(12, 1203, bruno, 5 * HORA, { acao: 'arquivou' }),
    msg(12, 1202, bruno, 'Inventário encerrado. Obrigado a todos!', 6 * HORA),
    sistema(12, 1201, bruno, 30 * HORA, { acao: 'saiu' }),
  ]
}

export const CONVERSAS_GRUPOS: Linha[] = [
  {
    conversa_id: 10, tipo: 'avisos', titulo: 'Segurança da SECC', foto_caminho: null, outro_id: null, outro_ativo: null, papel: 'membro',
    pode_escrever: false, administra: false, membros: 9, atividade_em: iso(30 * MIN), ultima_id: 1003, ultima_previa: 'Troca das serras na quinta às 14h.',
    ultima_tipo: 'texto', ultima_previa_dados: null, ultima_apagada: false, ultima_autor_id: davi.id, ultima_autor_nome: 'Davi Rocha', ultima_lida_id: 1002,
    nao_lidas: 1, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null, marcada_nao_lida: false, total_nao_lidas: null, arquivadas: null,
    so_admins_enviam: false, conversa_arquivada: false, obrigatorio: true,
  },
  {
    conversa_id: 11, tipo: 'canal', titulo: 'Escala e folgas', foto_caminho: '11/grupo/00000000-0000-4000-8000-000000000011.webp', outro_id: null, outro_ativo: null,
    papel: 'membro', pode_escrever: false, administra: false, membros: 14, atividade_em: iso(2 * HORA), ultima_id: 1102, ultima_previa: 'Escala da semana publicada no quadro.',
    ultima_tipo: 'texto', ultima_previa_dados: null, ultima_apagada: false, ultima_autor_id: ana.id, ultima_autor_nome: 'Ana Souza', ultima_lida_id: 1102,
    nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null, marcada_nao_lida: false, total_nao_lidas: null, arquivadas: null,
    so_admins_enviam: true, conversa_arquivada: false, obrigatorio: false,
  },
  {
    conversa_id: 12, tipo: 'canal', titulo: 'Inventário de novembro', foto_caminho: null, outro_id: null, outro_ativo: null, papel: 'membro',
    pode_escrever: false, administra: false, membros: 5, atividade_em: iso(5 * HORA), ultima_id: 1203, ultima_previa: 'Atualização do grupo',
    ultima_tipo: 'sistema', ultima_previa_dados: { acao: 'arquivou' }, ultima_apagada: false, ultima_autor_id: bruno.id, ultima_autor_nome: 'Bruno Lima',
    ultima_lida_id: 1203, nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null, marcada_nao_lida: false,
    total_nao_lidas: null, arquivadas: null, so_admins_enviam: false, conversa_arquivada: true, obrigatorio: false,
  },
]

export const MEMBROS: Linha[] = [
  { usuario_id: ana.id, nome: 'Ana Souza', foto_caminho: null, papel: 'administrador', ativo: true, entrou_em: iso(40 * 86_400_000), ordem: 0 },
  { usuario_id: EU, nome: 'Wellington Prado', foto_caminho: null, papel: 'administrador', ativo: true, entrou_em: iso(30 * 86_400_000), ordem: 0 },
  { usuario_id: bruno.id, nome: 'Bruno Lima', foto_caminho: null, papel: 'membro', ativo: true, entrou_em: iso(20 * 86_400_000), ordem: 2 },
  { usuario_id: carla.id, nome: carla.nome, foto_caminho: null, papel: 'membro', ativo: true, entrou_em: iso(10 * 86_400_000), ordem: 2 },
  { usuario_id: davi.id, nome: 'Davi Rocha', foto_caminho: null, papel: 'membro', ativo: true, entrou_em: iso(5 * 86_400_000), ordem: 2 },
  { usuario_id: elisa.id, nome: 'Elisa Fontes', foto_caminho: null, papel: 'membro', ativo: false, entrou_em: iso(2 * 86_400_000), ordem: 2 },
]

export const EXPLORAR: Linha[] = [
  { conversa_id: 40, tipo: 'canal', nome: 'Futebol de sexta', descricao: 'Quem joga na sexta depois do expediente. Traga a chuteira!', foto_caminho: '40/grupo/00000000-0000-4000-8000-000000000040.webp', membros: 12 },
  { conversa_id: 41, tipo: 'canal', nome: 'Ideias para a fábrica', descricao: 'Sugestões de melhoria no galpão, organização e segurança.', foto_caminho: null, membros: 23 },
  { conversa_id: 42, tipo: 'canal', nome: 'Caronas — zona norte', descricao: null, foto_caminho: null, membros: 6 },
]
export const EXPLORAR_CANAIS: Linha[] = [
  { conversa_id: 43, tipo: 'avisos', nome: 'Festas e eventos', descricao: 'Confraternizações, aniversários do mês e campanhas.', foto_caminho: null, membros: 31 },
]
