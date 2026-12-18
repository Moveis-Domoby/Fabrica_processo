import type { AbaDaTela } from './telas'

/**
 * SESSAO-87: o que a página de Configurações mostra e busca de cada tela — a linha do
 * que ela faz, as palavras de dentro dela e as abas que a busca alcança. Uma entrada
 * por tela do catálogo (`telas.ts`), pela rota; um teste reprova a tela de
 * Configurações sem entrada e a entrada sem tela. Mora num arquivo ao lado do
 * catálogo só por causa do teto do pacote inicial (Lei §9): o menu e o guarda de
 * rota (que vêm na abertura do app) não precisam destes textos; só a página de
 * Configurações os baixa, no pedaço dela.
 */
export interface PalavrasDaTela {
  descricao: string
  palavras: readonly string[]
  abas?: readonly AbaDaTela[]
}

// prettier-ignore
export const PALAVRAS_DAS_TELAS: Record<string, PalavrasDaTela> = {
  '/configuracoes/equipe': {
    descricao: 'Quem trabalha aqui: cadastro, setores, PIN e senha.',
    palavras: ['gestão da equipe', 'pessoa', 'funcionário', 'cadastro', 'PIN', 'senha', 'setores da pessoa', 'matrícula', 'convite', 'arquivar', 'nascimento', 'ver como esta pessoa vê'],
  },
  '/configuracoes/cargos': {
    descricao: 'O que cada cargo libera e os ajustes por pessoa.',
    palavras: ['cargo', 'permissão', 'acesso', 'nível', 'área'],
  },
  '/configuracoes/avisos': {
    descricao: 'Os avisos do sino que cada pessoa recebe.',
    palavras: ['aviso', 'sino', 'notificação', 'receber'],
  },
  '/configuracoes/caminhoes': {
    descricao: 'Os caminhões e a capacidade de cada saída.',
    palavras: ['caminhão', 'placa', 'foto do caminhão', 'capacidade', 'vagas', 'saída', 'fechar o dia', 'limite', 'entregue vai ao Tiny'],
  },
  '/configuracoes/mensagens-entrega': {
    descricao: 'A mensagem da véspera: horário, modelo, janela de chegada e teste.',
    palavras: ['véspera', 'WhatsApp', 'mensagem', 'janela de chegada', 'modelo', 'cliente', 'confirmação', 'contatos de teste'],
  },
  '/configuracoes/setores-e-etapas': {
    descricao: 'Os setores, as etapas e o PIN de cada tablet.',
    palavras: ['setor', 'etapa', 'PIN', 'tablet', 'limite de trabalhos', 'qualidade', 'estado da peça'],
  },
  '/configuracoes/tempo': {
    descricao: 'Expediente, calendário, pausas sozinhas e hora extra.',
    palavras: ['expediente', 'calendário', 'feriado', 'almoço', 'hora extra', 'tempo', 'fim do expediente'],
  },
  '/configuracoes/motivos': {
    descricao: 'As listas de motivos que as telas pedem.',
    palavras: ['motivo', 'utilitários'],
    abas: [
      { valor: 'entrega', rotulo: 'Da entrega', palavras: ['não entregue', 'desfazer a entrega', 'devolvido', 'devolução', 'entrega parcial', 'recusa', 'pedido de vaga'] },
      { valor: 'pausa', rotulo: 'De pausa', palavras: ['pausa', 'pausar', 'especial', 'etapa de parada'] },
      { valor: 'saida', rotulo: 'De saída', palavras: ['saída do setor', 'sair do setor'] },
      { valor: 'standby', rotulo: 'De stand-by', palavras: ['stand-by', 'standby', 'segurar o pedido'] },
      { valor: 'mover', rotulo: 'Do Mover', palavras: ['mover', 'fila de outro setor'] },
      { valor: 'conferencia', rotulo: 'De conferência', palavras: ['conferência', 'considerar um tempo', 'descartar um tempo'] },
    ],
  },
  '/configuracoes/etiquetas-e-campos': {
    descricao: 'As etiquetas dos cards e os campos a mais.',
    palavras: ['utilitários'],
    abas: [
      { valor: 'etiquetas', rotulo: 'Etiquetas', palavras: ['etiqueta', 'cor', 'marca colorida'] },
      { valor: 'campos', rotulo: 'Campos customizados', palavras: ['campo', 'customizado', 'informação a mais'] },
    ],
  },
  '/configuracoes/integracoes': {
    descricao: 'Tudo o que se liga e desliga: Tiny, WhatsApp, chat e outros programas.',
    palavras: ['ligar', 'desligar', 'chave', 'integração'],
    // os blocos de Integrações (`?aba=` leva ao bloco)
    abas: [
      { valor: 'tiny', rotulo: 'Tiny', palavras: ['Tiny', 'saldo do estoque', 'entregue vai ao Tiny', 'hora em hora', 'autorizar', 'API nova', 'produtos parados'] },
      { valor: 'whatsapp', rotulo: 'WhatsApp', palavras: ['WhatsApp', 'Interleads', 'respostas dos clientes', 'mensagem da véspera'] },
      { valor: 'sozinho', rotulo: 'O sistema faz sozinho', palavras: ['reposição automática', 'sozinho'] },
      { valor: 'chat', rotulo: 'Chat e chamadas', palavras: ['chat', 'chamada', 'ligação', 'vídeo', 'gravação', 'gravar', 'e-mail das gravações', 'avisos com o sistema fechado', 'criar grupos'] },
      { valor: 'outros', rotulo: 'Outros programas', palavras: ['outros programas', 'webhook', 'chave de acesso', 'API', 'n8n'] },
      { valor: 'espaco', rotulo: 'Espaço usado', palavras: ['espaço', 'arquivos', 'armazenamento', 'plano', 'banco de dados'] },
    ],
  },
  '/configuracoes/minimos-e-reposicao': {
    descricao: 'O Top X, o pedido fora do comum, a cobertura e os mínimos.',
    palavras: ['Top X', 'mínimo', 'cobertura', 'corte', 'pedido fora do comum', 'estoque'],
  },
  '/configuracoes/produtos': {
    descricao: 'O tipo de cada produto: móvel, insumo ou peça.',
    palavras: ['produto', 'móvel', 'insumo', 'peça', 'classificar', 'tipo'],
  },
  '/configuracoes/automacoes': {
    descricao: 'Cria, liga e apaga as automações.',
    palavras: ['automação', 'regra', 'gatilho'],
  },
  '/configuracoes/auditoria': {
    descricao: 'Tudo o que cada pessoa fez, e a carga do Tiny.',
    palavras: ['registro', 'histórico', 'atividade', 'quem fez', 'carga do Tiny'],
  },
  '/configuracoes/modo-espiao': {
    descricao: 'O mundo à parte para testar na produção.',
    palavras: ['espião', 'teste', 'convidado'],
  },
}
