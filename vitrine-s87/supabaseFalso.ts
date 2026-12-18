/**
 * O servidor de mentira da vitrine 87: responde às portas que Integrações e a aba
 * "Mínimos e reposição" usam, com o retrato de 17/12 (o pedido). Os gestos de
 * ligar e desligar mudam só a memória desta aba — nada sai do computador.
 */
const eu = new URLSearchParams(location.search).get('eu') ?? 'adm'
export const QUEM = eu

const estado = {
  estoque: { ligado_desde: '2026-09-30T15:00:00Z', na_fila: 2, parados: 6, ultima_leitura_em: '2026-12-17T21:40:00Z' },
  reposicao: false,
  entrega: { ligado_desde: '2026-10-19T13:00:00Z', ultimo_ok_em: '2026-12-17T22:10:00Z', pausado: false, esperando: 0, parados: 0 },
  consulta: true,
  acesso: { ligado: true, renovado_em: '2026-12-17T20:00:00Z' },
  respostas: { respostas_ligadas: true, ligado_em: '2026-12-09T14:00:00Z' },
  vespera: 'teste',
  chat: { criar_grupos: 'todos', recursos: { chamadas: true, gravacao: true, avisos: true } },
  gravacao: { email_padrao: 'gravacoes@empresa.teste', dominio_empresa: 'empresa.teste', permitir_externo: false, atualizado_em: '2026-12-02T10:00:00Z' },
  outros: { avisos: 7, avisos_ligados: 7, chaves_ativas: 0 },
}

/** O que cada pessoa vê (a permissão de ver de hoje — a mesma regra da porta do banco). */
function abrir() {
  const dono = eu === 'dono'
  const admin = eu === 'adm' || dono
  const joao = eu === 'joao'
  return {
    tiny_estoque: admin ? estado.estoque : null,
    reposicao: admin ? { ligada: estado.reposicao } : null,
    tiny_entrega: admin || joao ? estado.entrega : null,
    tiny_consulta: dono ? { ligada: estado.consulta, ultima: '2026-12-17T23:17:00Z' } : null,
    tiny_acesso: dono ? estado.acesso : null,
    interleads: admin ? estado.respostas : null,
    vespera: admin ? { situacao: estado.vespera, respostas_ligadas: estado.respostas.respostas_ligadas } : null,
    chat: admin ? estado.chat : null,
    gravacao: admin ? estado.gravacao : null,
    outros: admin ? estado.outros : null,
    espaco: admin ? {} : null,
  }
}

const atraso = (ms: number) => new Promise((r) => setTimeout(r, ms))
export const contagem: Record<string, number> = {}
;(window as unknown as { contagem: typeof contagem }).contagem = contagem

const configVespera = {
  situacao: 'teste',
  horario: '18:00',
  modelo: null,
  mensagens: {},
  janelas: { '1': { inicio: '08:00', fim: '12:00' }, '2': { inicio: '13:00', fim: '17:00' } },
  conversa: { etiquetas_envio: [] },
  contatos_teste: [{ telefone: '84999990000', nome: 'Contato de teste' }],
  atualizado_em: '2026-12-16T10:00:00Z',
}

async function rpc(fn: string) {
  contagem[fn] = (contagem[fn] ?? 0) + 1
  await atraso(150)
  switch (fn) {
    case 'plt_fn_integracoes_abrir':
      return { data: abrir(), error: null }
    case 'plt_fn_tiny_estoque_situacao':
      return {
        data: {
          ligado_desde: estado.estoque.ligado_desde,
          na_fila: 2,
          ultima_leitura_em: '2026-12-17T21:40:00Z',
          parados: [1, 2, 3, 4, 5, 6].map((n) => ({ sku: `VT${n}0`, descricao: `Produto de exemplo ${n}`, erro: 'Campo quantidade inválido', desde: '2026-12-17T09:00:00Z' })),
          ultimos_ajustes: [],
        },
        error: null,
      }
    case 'plt_fn_estoque_config':
      return { data: { top_x: 20, corte_pedido_grande: 10, cobertura_semanas: 2 }, error: null }
    case 'plt_fn_api_abertura':
      return {
        data: {
          chaves: [],
          webhooks: Array.from({ length: 7 }, (_, i) => ({ id: i + 1, nome: `Aviso ${i + 1} (exemplo)`, url: 'https://exemplo.teste/aviso', eventos: ['card_criado'], ativo: true, criado_em: '2026-11-01T10:00:00Z' })),
          entregas: [],
        },
        error: null,
      }
    case 'plt_fn_chat_espaco':
      return { data: { total_bytes: 180_000_000, limite_bytes: 1_073_741_824, banco_bytes: 210_000_000, banco_limite_bytes: 524_288_000, baldes: [{ balde: 'plt-chat', arquivos: 420, bytes: 150_000_000 }], medido_em: new Date().toISOString() }, error: null }
    case 'plt_fn_aviso_entrega_config':
      return { data: { config: { ...configVespera, situacao: estado.vespera }, respostas_ligadas: true, proxima_rota: null, ultimo_teste: [], ultima_rodada: null }, error: null }
    case 'plt_fn_estoque_reposicao_ligar':
      estado.reposicao = true
      return { data: null, error: null }
    case 'plt_fn_estoque_reposicao_desligar':
      estado.reposicao = false
      return { data: null, error: null }
    case 'plt_fn_listar_reservas_presas_tiny':
      return { data: [], error: null }
    default:
      return { data: null, error: null }
  }
}

export const supabase = {
  rpc,
  functions: {
    async invoke(nome: string, { body }: { body: { acao?: string } }) {
      contagem[`funcao:${nome}`] = (contagem[`funcao:${nome}`] ?? 0) + 1
      await atraso(900) // a Interleads demora: a tela não pode esperar por ela
      if (nome === 'interleads') return { data: { chave: true, chave_ok: true, chave_problema: null, ...estado.respostas }, error: null }
      return { data: null, error: { message: `${nome}/${body?.acao ?? ''} não sai da vitrine` } }
    },
  },
  // os setores do cadastro (o Estoque pergunta): a vitrine não tem nenhum
  from(tabela: string) {
    contagem[`tabela:${tabela}`] = (contagem[`tabela:${tabela}`] ?? 0) + 1
    const resposta = Promise.resolve({ data: [], error: null })
    const cadeia: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'order', 'in', 'is', 'limit', 'neq']) cadeia[m] = () => cadeia
    cadeia.then = resposta.then.bind(resposta)
    return cadeia
  },
  storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
  channel() {
    return { on() { return this }, subscribe() { return this }, unsubscribe() {} }
  },
  removeChannel() {},
  getChannels() {
    return []
  },
  realtime: { setAuth() {} },
  auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
}
