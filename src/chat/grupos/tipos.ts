import type { ChamadasDoGrupo, PapelNoChat, TipoConversa } from '../tipos'

/**
 * Grupos, canais de avisos e enquetes (SESSAO-65) como o front os enxerga — os
 * nomes espelham as portas plt_fn_chat_* desta frente. Na TELA: "grupo" é a
 * conversa de várias pessoas (no banco, `canal`); "canal de avisos" é o de
 * comunicar (no banco, `avisos`).
 */
export type Visibilidade = 'privado' | 'aberto'

/** O painel "Dados do grupo" (plt_fn_chat_dados_conversa — só no clique). */
export interface DadosConversa {
  conversa_id: number
  tipo: TipoConversa
  nome: string | null
  descricao: string | null
  foto_caminho: string | null
  visibilidade: Visibilidade
  so_admins_enviam: boolean
  so_admins_editam: boolean
  obrigatorio: boolean
  /** O canal padrão (os Avisos gerais). */
  padrao: boolean
  /** SESSAO-68 (o dono, 02/12): quem inicia chamada no grupo. */
  chamadas?: ChamadasDoGrupo
  /** SESSAO-68: quem criou o grupo — administrador para sempre (nulo nos de antes e nos canais). */
  criada_por?: string | null
  criada_em: string
  membros: number
  administradores: number
  /** A 1ª página dos membros (abrir o painel = uma leitura só). */
  membros_pagina: MembroGrupo[]
  /** Canal de avisos: os setores do público (vazio = a empresa toda). */
  publico_setores: { id: number; nome: string }[] | null
  eu: {
    papel: PapelNoChat | null
    administra: boolean
    pode_editar: boolean
    pode_escrever: boolean
    /** SESSAO-68: eu criei este grupo. */
    criador?: boolean
    /** SESSAO-68: EU posso começar chamada aqui (a regra mora no banco). */
    pode_ligar?: boolean
    /** SESSAO-71: excluir o grupo/canal — só quem criou, nunca o canal obrigatório (o banco confere). */
    pode_excluir?: boolean
    pode_sair: boolean
    admin_plataforma: boolean
  }
}

/** Um membro na lista paginada (plt_fn_chat_membros_v2). */
export interface MembroGrupo {
  usuario_id: string
  nome: string
  foto_caminho: string | null
  papel: PapelNoChat
  ativo: boolean
  entrou_em: string
  /** 0 = administra, 1 = publica, 2 = membro (a ordem da lista e o cursor). */
  ordem: number
  /** Só na 1ª página. */
  total: number | null
}

/** Um grupo aberto (ou canal opcional) em "Explorar". */
export interface ConversaExplorada {
  conversa_id: number
  tipo: TipoConversa
  nome: string
  descricao: string | null
  foto_caminho: string | null
  membros: number
}

/** O resultado de uma enquete, como a página e o websocket trazem. */
export interface ResultadoEnquete {
  contagem: number[]
  votantes: number
  minhas: number[]
}

/** Os dados de uma mensagem do tipo enquete (o contrato da fundação). */
export interface DadosEnquete {
  opcoes: string[]
  multipla: boolean
  encerrada?: boolean
}

/** A ciência de um aviso, como a página traz. */
export interface CienciaAviso {
  qtd: number
  minha: boolean
}

/** Uma pessoa na lista "Confirmaram / Faltam". */
export interface PessoaCiencia {
  usuario_id: string
  nome: string
  foto_caminho: string | null
  ciente_em: string | null
  confirmaram: number
  faltam: number
}

/** Quem votou em quê. */
export interface Voto {
  usuario_id: string
  nome: string
  foto_caminho: string | null
  opcao: number
  total: number
}

export interface ConfigChat {
  criar_grupos: 'lideres' | 'todos'
  pode_criar_grupo: boolean
  sou_admin: boolean
}

/** O que muda em "Dados do grupo" (a porta aceita só os campos enviados). */
export interface CamposDaConversa {
  nome?: string
  descricao?: string | null
  foto_caminho?: string | null
  so_admins_enviam?: boolean
  so_admins_editam?: boolean
  visibilidade?: Visibilidade
  obrigatorio?: boolean
  publico_setores?: number[] | null
  /** SESSAO-68: quem inicia chamada no grupo. */
  chamadas?: ChamadasDoGrupo
}

/** Os dados de uma mensagem de sistema (a tela monta a frase). */
export interface DadosSistema {
  acao: string
  alvos?: { id: string; nome: string }[]
  qtd?: number
  nome?: string
  ligado?: boolean
  valor?: string
  apagada?: boolean
  /** SESSAO-66: a gravação de uma chamada (acao 'gravou_chamada'). */
  video?: boolean
  destino?: string
  duracao_s?: number
}

/** SESSAO-71: a resposta de "Excluir grupo". */
export interface GrupoExcluido {
  conversa_id: number
  excluida_em: string
  excluida_por_nome: string
  pessoas: number
}

/** SESSAO-71: o grupo VAZIO, para o super admin (só no clique). */
export interface DadosGrupoVazio {
  conversa_id: number
  tipo: 'canal' | 'avisos'
  nome: string | null
  descricao: string | null
  criada_em: string
  criada_por_nome: string | null
  excluida_em: string | null
  excluida_por_nome: string | null
  membros_total: number
  membros: { usuario_id: string; nome: string; papel: string; saiu_em: string | null }[]
}
