/**
 * O chat interno (SESSAO-26 → Chat 2.0, SESSAO-60) como o front o enxerga. Os
 * nomes espelham as portas plt_fn_chat_* — o banco é a fonte (M-04).
 */
export type TipoConversa = 'canal' | 'particular' | 'avisos'
export type PapelNoChat = 'membro' | 'administrador' | 'escritor'

/**
 * Os tipos de mensagem do Chat 2.0 (o vocabulário da fundação). Texto,
 * sistema, aniversário e menção do card são desenhados aqui; anexo e áudio
 * pela frente de arquivos, figurinha pela de emojis, enquete pela de grupos,
 * chamada pela de chamadas — cada uma troca o seu desenho no registro `porTipo`.
 */
export type TipoMensagem =
  | 'texto'
  | 'aniversario'
  | 'mencao'
  | 'sistema'
  | 'anexo'
  | 'audio'
  | 'figurinha'
  | 'enquete'
  | 'chamada'
  // SESSAO-70: o contato (da plataforma ou de fora) e o evento, pelo clipe
  | 'contato'
  | 'evento'

/** Os filtros rápidos da lista (as pílulas). */
export type FiltroConversas =
  | 'todas'
  | 'nao_lidas'
  | 'grupos'
  | 'canais'
  | 'particulares'
  | 'mencoes'
  | 'arquivadas'
  /** SESSAO-71: a pasta dos grupos vazios — só o super admin (o banco confere). */
  | 'excluidos'

/** O pouco dos dados que a prévia usa ("🎤 Áudio 0:42", "📄 relatorio.pdf"). */
export interface PreviaDados {
  nome?: string
  mime?: string
  duracao_s?: number
  imagem?: boolean
  video?: boolean
  situacao?: string
  acao?: string
}

/** Uma linha da lista de conversas (plt_fn_chat_conversas_v2). */
export interface ConversaResumo {
  conversa_id: number
  tipo: TipoConversa
  /** Canal/avisos: o nome. Particular: o nome da OUTRA pessoa. */
  titulo: string | null
  /** Particular: a foto da outra pessoa. */
  foto_caminho: string | null
  outro_id: string | null
  outro_ativo: boolean | null
  papel: PapelNoChat
  pode_escrever: boolean
  administra: boolean
  membros: number
  atividade_em: string
  ultima_id: number | null
  /** Nula quando a última foi apagada (ultima_apagada) ou ainda não há mensagem. */
  ultima_previa: string | null
  ultima_autor_id: string | null
  ultima_autor_nome: string | null
  ultima_tipo?: TipoMensagem | null
  ultima_previa_dados?: PreviaDados | null
  ultima_apagada?: boolean
  ultima_lida_id: number
  /** Teto de 100 no banco — a interface mostra "99+". */
  nao_lidas: number
  /** Das não lidas, quantas mencionam você (contam no badge mesmo silenciada). */
  mencoes_nao_lidas?: number
  /** Fixada no topo (P3): a hora de fixar é a ordem. */
  fixada_em?: string | null
  arquivada?: boolean
  /** Silenciada até ('infinity' = sempre). */
  silenciada_ate?: string | null
  marcada_nao_lida?: boolean
  /** Só na 1ª página: o total de não lidas (o badge). */
  total_nao_lidas: number | null
  /** Só na 1ª página: quantas conversas estão arquivadas. */
  arquivadas?: number | null
  /** SESSAO-68: só na 1ª página — quantas arquivadas têm mensagem não lida (a pasta). */
  arquivadas_nao_lidas?: number | null
  /** SESSAO-65: grupo em que só quem administra envia. */
  so_admins_enviam?: boolean
  /** SESSAO-65: canal de avisos obrigatório (não sai; silencia até 8 h). */
  obrigatorio?: boolean
  /** SESSAO-68: quem inicia chamada no grupo (todos · só administradores · desligadas). */
  chamadas?: ChamadasDoGrupo
  /** SESSAO-68: EU posso começar uma chamada aqui (a regra mora no banco). */
  pode_ligar?: boolean
  /**
   * SESSAO-71 (o dono, 03/12): o grupo foi EXCLUÍDO por quem criou — na lista
   * de quem estava, sem mensagem nem contagem, até a pessoa apagar.
   */
  excluida_em?: string | null
  excluida_por_nome?: string | null
  /** SESSAO-71: grupo VAZIO aberto pelo super admin — só leitura (a pasta "Grupos excluídos"). */
  so_leitura?: boolean
}

/** SESSAO-68 (o dono, 02/12): a configuração "Chamadas" do grupo. */
export type ChamadasDoGrupo = 'todos' | 'admins' | 'desligadas'

/** Cursor da lista: a atividade e o id da última conversa NÃO fixada da página. */
export interface CursorConversas {
  em: string
  id: number
}

export interface PaginaConversas {
  itens: ConversaResumo[]
  /** Só a 1ª página carrega o total (é ela que acende o badge). */
  totalNaoLidas: number | null
  /** Só a 1ª página: quantas estão arquivadas (a linha "Arquivadas"). */
  arquivadas: number | null
  /** SESSAO-68: só a 1ª página — quantas arquivadas têm mensagem não lida. */
  arquivadasNaoLidas?: number | null
  /** Cursor da próxima página; null = acabou. */
  proximo: CursorConversas | null
}

/** A citada, como ela aparece em cima da resposta. */
export interface CitacaoChat {
  id: number
  autor_id: string | null
  autor_nome: string
  tipo: TipoMensagem
  texto: string | null
  previa_dados: PreviaDados | null
  apagada: boolean
}

/** As reações agregadas de uma mensagem (P5). */
export interface ReacaoAgregada {
  emoji: string
  qtd: number
  minha: boolean
}

export interface MensagemChat {
  id: number
  conversa_id: number
  /** null = o Sistema (aniversário, aviso automático). */
  autor_id: string | null
  autor_nome: string
  autor_foto: string | null
  tipo: TipoMensagem
  /** Nulo na apagada (SESSAO-68: apagar é apagar de verdade — ninguém vê, nem o admin). */
  texto: string | null
  criada_em: string
  card_id?: number | null
  editada_em?: string | null
  apagada_em?: string | null
  editada_vezes?: number
  /** SESSAO-60: o que varia por tipo (formato no handoff da fundação). */
  dados?: Record<string, unknown> | null
  encaminhada?: boolean
  /** Só nas minhas: o id que o aparelho gerou (o reenvio não duplica). */
  cliente_id?: string | null
  resposta?: CitacaoChat | null
  reacoes?: ReacaoAgregada[]
  favorita?: boolean
  /**
   * SESSAO-65: o resultado da enquete (só no tipo enquete). SESSAO-70: no
   * evento, as respostas no MESMO formato (contagem [Vou, Talvez, Não vou]) —
   * o evento ao vivo "voto" serve para os dois.
   */
  enquete?: { contagem: number[]; votantes: number; minhas: number[] }
  /** SESSAO-65: o aviso que pede ciência — quantos confirmaram e se eu confirmei. */
  ciencia?: { qtd: number; minha: boolean }
  /** SESSAO-65: canal de avisos — quantas pessoas já viram (pelo ponteiro de leitura). */
  vistos?: number
  /**
   * SESSAO-61 (só nos áudios): meu áudio — alguém já ouviu (o microfone
   * azul); áudio dos outros — EU já ouvi.
   */
  ouvido?: boolean | null
  /** SESSAO-70: o cartão do contato da plataforma (do cadastro, na mesma leitura da página). */
  contato?: CartaoContato | null
  /** SESSAO-66: na mensagem de chamada, o que EU fiz (atendeu, recusou, perdeu…). */
  minha_resposta?: string | null
  /**
   * Só no aparelho: o envio ainda não voltou do servidor ("enviando") ou
   * falhou ("falhou" — "Não enviada — tocar para reenviar").
   */
  local?: 'enviando' | 'falhou'
}

/** A faixa das mensagens fixadas no topo da conversa (P4: até 3). */
export interface MensagemFixada {
  mensagem_id: number
  autor_nome: string
  tipo: TipoMensagem
  texto: string | null
  previa_dados: PreviaDados | null
  fixada_por_nome: string | null
  fixada_em: string
}

/** Uma página de mensagens (plt_fn_chat_mensagens_v2). */
export interface PaginaMensagens {
  /** Da mais nova para a mais antiga. */
  mensagens: MensagemChat[]
  /** Só na 1ª página: a faixa das fixadas. */
  fixadas: MensagemFixada[] | null
  /** Mensagem MINHA com id <= min_lida está lida por todos (✓✓). */
  min_lida: number
  /** O meu ponteiro de leitura quando a página foi lida (a divisória "não lidas"). */
  ponteiro: number
  marcada_nao_lida?: boolean
  /** Só no aparelho: o trecho trazido por "ir até a mensagem" — pode haver mais antigas. */
  continua?: boolean
}

/** O sinal pequeno do canal da pessoa: chegou mensagem numa conversa dela. */
export interface SinalMensagem {
  conversa_id: number
  tipo_conversa: TipoConversa
  nome_conversa: string | null
  mensagem_id: number
  autor_id: string | null
  autor_nome: string
  autor_foto: string | null
  previa: string
  criada_em: string
  tipo?: TipoMensagem
  previa_dados?: PreviaDados | null
  /** A mensagem menciona ESTA pessoa (conta no badge mesmo silenciada). */
  menciona?: boolean
  /**
   * SESSAO-67 (auditoria): a situação DESTA pessoa na conversa, carimbada pelo
   * banco no sinal — decide o som e a lista quando a conversa não está nas
   * páginas carregadas (a arquivada e silenciada não relê nada nem toca).
   */
  arquivada?: boolean
  silenciada?: boolean
}

/** SESSAO-70: o cartão do contato da plataforma (plt_privado.fn_chat_contato_cartao). */
export interface CartaoContato {
  usuario_id: string
  nome: string
  foto_caminho: string | null
  /** Falso = a pessoa saiu da plataforma (o cartão fica sem botões). */
  ativo: boolean
  /** O setor (até dois) ou o papel. */
  funcao: string | null
}

export interface Pessoa {
  id: string
  nome: string
  foto_caminho: string | null
}

export interface MembroChat extends Pessoa {
  papel: PapelNoChat
  ativo: boolean
}

/** Uma mensagem favorita (a tela "Mensagens favoritas"). */
export interface MensagemFavorita {
  mensagem_id: number
  conversa_id: number
  conversa_tipo: TipoConversa
  conversa_titulo: string | null
  autor_id: string | null
  autor_nome: string
  autor_foto: string | null
  tipo: TipoMensagem
  texto: string | null
  previa_dados: PreviaDados | null
  apagada: boolean
  criada_em: string
}

/** Um resultado da busca de mensagens. */
export interface ResultadoBusca {
  mensagem_id: number
  conversa_id: number
  conversa_tipo: TipoConversa
  conversa_titulo: string | null
  autor_id: string | null
  autor_nome: string
  tipo: TipoMensagem
  texto: string
  criada_em: string
}
