/**
 * As chamadas de voz e vídeo do chat (SESSAO-63) como o navegador as enxerga.
 * Os nomes espelham a migration 20261201140000 e a função `chat-chamada`.
 */
export type SituacaoChamada = 'tocando' | 'em_andamento' | 'encerrada' | 'perdida' | 'recusada' | 'cancelada'
export type RespostaParticipante = 'ligou' | 'tocando' | 'atendeu' | 'recusou' | 'perdeu'
export type AcaoSinal = 'tocar' | 'atendida' | 'recusou' | 'saiu' | 'encerrar'

/** O evento 'chamada' do canal pessoal (plt-chat-u:{pessoa}). */
export interface SinalChamada {
  acao: AcaoSinal
  chamada_id: number
  conversa_id: number
  video: boolean
  situacao: SituacaoChamada
  /** tocar: quem liga. */
  de_id?: string
  de_nome?: string
  de_foto?: string | null
  tipo_conversa?: string
  nome_conversa?: string | null
  /** atendida/recusou/saiu: quem fez. */
  por?: string
  /** atendida: o aparelho (aba) que atendeu. */
  aparelho?: string | null
  /**
   * SESSAO-85: o aviso veio de REPRISE do canal (reconexão), não agora. O
   * "tocar" de reprise nunca abre a janela direto: o banco confere antes.
   */
  reprise?: boolean
}

/** A chamada como a função devolve (iniciar/entrar). */
export interface ChamadaDaFuncao {
  chamada_id: number
  conversa_id: number
  sala: string
  video: boolean
  situacao: SituacaoChamada
  nova: boolean
  iniciada_por: string
  criada_em: string
  atendida_em: string | null
  eu_id: string
  eu_nome: string
}

export interface ConexaoSala {
  servidor: string
  credencial: string
}

/** Uma linha do histórico (plt_fn_chat_chamadas / plt_fn_chat_minhas_chamadas). */
export interface LinhaHistorico {
  chamada_id: number
  video: boolean
  situacao: SituacaoChamada
  iniciada_por: string
  iniciada_nome: string
  criada_em: string
  atendida_em: string | null
  encerrada_em: string | null
  duracao_s: number | null
  minha_resposta: RespostaParticipante | null
  participantes?: number
  conversa_id?: number
  tipo_conversa?: string
  titulo?: string | null
}

/** A conversa de onde se liga (o cabeçalho passa o que já tem — zero leitura). */
export interface ConversaParaLigar extends RegrasDaConversa {
  conversa_id: number
  tipo: string
  titulo: string
  foto_caminho: string | null
}

/**
 * SESSAO-68 (o dono, 02/12): quem inicia chamada no grupo — todos (padrão) ·
 * só os administradores · desligadas (ninguém liga nem entra).
 */
export type ChamadasDoGrupo = 'todos' | 'admins' | 'desligadas'

/** SESSAO-68: o que a conversa já sabe da chamada (vem do banco na lista e no sinal 'permissao'). */
export interface RegrasDaConversa {
  /** O banco diz se EU posso começar uma chamada aqui (empresa, grupo, tablet). */
  pode_ligar?: boolean
  chamadas?: ChamadasDoGrupo
}
