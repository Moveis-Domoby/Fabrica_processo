/**
 * SESSAO-71: excluir grupo e a pasta "Grupos excluídos" do super admin.
 *   ?papel=super = o dono (super admin) · ?papel=admin = admin comum (não vê a pasta)
 *   O grupo 11 ("Escala e folgas") foi criado por você: dá para excluir. O 2 é da Ana.
 *   O 14 ("Pintura — mutirão de sábado") já foi excluído pela Ana e está na sua lista.
 *   window.vitrine.excluirAoVivo(2) = a Ana exclui o grupo 2 enquanto você olha;
 *   window.vitrine.outrosApagam(id) = os outros apagam da lista (o grupo vira vazio,
 *   guardado na aba para o ?papel=super ver).
 *
 * SESSAO-68: a vitrine das decisões do dono — páginas de 10 mensagens e 7
 * conversas, apagar de verdade, o criador do grupo, as chamadas do grupo, a
 * arquivada que fica arquivada e as três chaves de Configurações → Chat.
 * Na URL: ?recursos=ligados (as três chaves ligadas) · ?contas=ok (a "função
 * do servidor" confere e liga; sem isso, ela responde que a conta não existe).
 *
 * O banco de MENTIRA da vitrine do Chat 2.0 (SESSAO-60): responde as portas
 * do chat com os dados de `dados.ts`, guarda o que a tela grava (só na
 * memória da aba) e simula o websocket — outra pessoa digitando, mensagem e
 * reação chegando, o "lida" (✓✓). Nenhuma chamada sai do navegador.
 *
 * Na URL: ?cena=vazia | erro | lento | uma | cinquenta — para os estados de tela vazia, erro e
 * carregando. `window.vitrine.*` dispara os eventos à mão (para os prints).
 */
import { ARQUIVADAS, CONVERSAS, EU, FAVORITAS, FIXADAS, mensagensDoGrupo, PESSOAS } from './dados'
import {
  CONVERSAS_GRUPOS,
  EXPLORAR,
  EXPLORAR_CANAIS,
  extrasDoGrupo,
  MEMBROS,
  mensagensArquivado,
  mensagensDaSecc,
  mensagensDosAvisos,
  mensagensSoAdmins,
} from './dadosGrupos'
// SESSAO-68 (portão): as figurinhas da vitrine da SESSAO-62 (armário privado, links assinados)
import { armazenamento, dadosDaFigurinha, respostasFigurinhas } from '../vitrine-s62/figurinhasFalsas'
// e o armário de mentira da vitrine dos arquivos (SESSAO-61): o que a tela envia fica na memória da aba
import { arquivoFalso, guardarArquivo } from '../vitrine-s61/armarioFalso'

type Dados = Record<string, unknown>
type Ouvinte = (m: { event: string; payload: unknown }) => void

const cena = new URLSearchParams(location.search).get('cena')
// SESSAO-65: ?papel=admin mostra o que só o administrador vê (novo canal de avisos)
// SESSAO-68: ?papel=operador = um funcionário (cria grupo com a configuração "todos")
const papelUrl = new URLSearchParams(location.search).get('papel')
export const papel = papelUrl === 'admin' || papelUrl === 'super' ? 'admin' : papelUrl === 'operador' ? 'operador' : 'lider'
export const superAdmin = papelUrl === 'super'
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ?cena=uma (1 conversa) | cinquenta (50 conversas, 4 páginas)
function conversasDaCena(): Dados[] {
  const base = structuredClone(CONVERSAS) as Dados[]
  if (cena === 'uma') return [{ ...base[1], fixada_em: null }]
  // SESSAO-65: os grupos e canais desta frente entram na lista
  for (const c of CONVERSAS_GRUPOS) base.splice(3, 0, structuredClone(c) as Dados)
  if (cena !== 'cinquenta') return base
  const extras = Array.from({ length: 50 - base.length }, (_, i) => ({
    ...base[base.length - 1],
    conversa_id: 300 + i,
    titulo: 'Conversa de volume ' + (i + 1),
    atividade_em: new Date(Date.now() - (30 + i) * 86_400_000).toISOString(),
  }))
  return [...base, ...extras]
}
let semRede = false
const url68 = new URLSearchParams(location.search)
export const recursosIniciais = url68.get('recursos') === 'ligados'
  ? { chamadas: true, gravacao: true, avisos: true }
  : { chamadas: false, gravacao: false, avisos: false }
const contasOk = url68.get('contas') === 'ok'
const linksFalham = url68.get('links') === 'falham'

const estado = {
  aparelhos: [
    { id: 4, aparelho: 'Chrome no Windows', criada_em: new Date(Date.now() - 86_400_000).toISOString(), usada_em: new Date(Date.now() - 600_000).toISOString(), endpoint_fim: 'vitrine-este-aparelho-24' },
    { id: 3, aparelho: 'Chrome no Android', criada_em: new Date(Date.now() - 5 * 86_400_000).toISOString(), usada_em: new Date(Date.now() - 3_600_000).toISOString(), endpoint_fim: 'aparelho-de-outra-pessoa' },
  ] as { id: number; aparelho: unknown; criada_em: string; usada_em: string | null; endpoint_fim: string }[],
  conversas: conversasDaCena(),
  arquivadas: structuredClone(ARQUIVADAS) as Dados[],
  mensagens: [...extrasDoGrupo(), ...mensagensDoGrupo()] as Dados[],
  // SESSAO-65: as outras conversas que a vitrine abre
  outras: {
    1: mensagensDosAvisos(),
    10: mensagensDaSecc(),
    11: mensagensSoAdmins(),
    12: mensagensArquivado(),
  } as Record<number, Dados[]>,
  config: 'todos' as 'lideres' | 'todos',
  recursos: { ...recursosIniciais },
  chamadasDoGrupo: {} as Record<number, string>,
  fixadas: structuredClone(FIXADAS) as Dados[],
  favoritas: structuredClone(FAVORITAS) as Dados[],
  proximoId: 5000,
  falharProximoEnvio: false,
}

// SESSAO-71: o grupo já excluído pela Ana que ainda está na sua lista
const AGORA71 = Date.now()
estado.conversas.splice(2, 0, {
  conversa_id: 14, tipo: 'canal', titulo: 'Pintura — mutirão de sábado', foto_caminho: null, outro_id: null, outro_ativo: null, papel: 'membro',
  pode_escrever: false, administra: false, membros: 0, atividade_em: new Date(AGORA71 - 3 * 3_600_000).toISOString(),
  ultima_id: null, ultima_previa: null, ultima_tipo: null, ultima_previa_dados: null, ultima_apagada: false, ultima_autor_id: null,
  ultima_autor_nome: null, ultima_lida_id: 0, nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null,
  marcada_nao_lida: false, total_nao_lidas: null, arquivadas: null, so_admins_enviam: false, obrigatorio: false,
  excluida_em: new Date(AGORA71 - 3 * 3_600_000).toISOString(), excluida_por_nome: 'Ana Souza', so_leitura: false,
})
// o grupo 11 foi criado por você (o botão "Excluir grupo" aparece para você)
for (const c of estado.conversas) if (c.conversa_id === 11) Object.assign(c, { administra: true, pode_escrever: true, papel: 'administrador' })

/** SESSAO-71: os grupos VAZIOS (só o super admin vê) — os de sempre + os que ficaram vazios nesta aba. */
const VAZIOS_BASE: Dados[] = [
  {
    conversa_id: 60, tipo: 'canal', titulo: 'Montagem — turno da noite (antigo)', foto_caminho: null, outro_id: null, outro_ativo: null, papel: null,
    pode_escrever: false, administra: false, membros: 0, atividade_em: new Date(AGORA71 - 2 * 86_400_000).toISOString(), ultima_id: 6003,
    ultima_previa: 'Combinado, até amanhã.', ultima_tipo: 'texto', ultima_previa_dados: null, ultima_apagada: false, ultima_autor_id: PESSOAS.bruno.id,
    ultima_autor_nome: 'Bruno Lima', ultima_lida_id: 0, nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null,
    marcada_nao_lida: false, so_admins_enviam: false, obrigatorio: false,
    excluida_em: new Date(AGORA71 - 2 * 86_400_000).toISOString(), excluida_por_nome: 'Ana Souza', so_leitura: true,
  },
  {
    conversa_id: 61, tipo: 'canal', titulo: 'Grupo de teste', foto_caminho: null, outro_id: null, outro_ativo: null, papel: null,
    pode_escrever: false, administra: false, membros: 0, atividade_em: new Date(AGORA71 - 40 * 86_400_000).toISOString(), ultima_id: null,
    ultima_previa: null, ultima_tipo: null, ultima_previa_dados: null, ultima_apagada: false, ultima_autor_id: null, ultima_autor_nome: null,
    ultima_lida_id: 0, nao_lidas: 0, mencoes_nao_lidas: 0, fixada_em: null, arquivada: false, silenciada_ate: null, marcada_nao_lida: false,
    so_admins_enviam: false, obrigatorio: false, excluida_em: null, excluida_por_nome: null, so_leitura: true,
  },
]
const CHAVE_VAZIOS = 'vitrine71-vazios'
function vaziosDaAba(): Dados[] {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_VAZIOS) ?? '[]') as Dados[]
  } catch {
    return []
  }
}
function guardarVazio(c: Dados) {
  const lista = vaziosDaAba().filter((x) => x.conversa_id !== c.conversa_id)
  sessionStorage.setItem(CHAVE_VAZIOS, JSON.stringify([{ ...c, so_leitura: true }, ...lista]))
}
const vazios = () => [...vaziosDaAba(), ...VAZIOS_BASE]
/** quem ainda tem o grupo excluído na lista (além de você) — a vitrine tem uma pessoa só */
const outrosNaLista: Record<number, number> = { 14: 2 }
const mensagensDoVazio = (id: number): Dados[] => {
  const base = id === 60
    ? [
        { id: 6003, conversa_id: 60, autor_id: PESSOAS.bruno.id, autor_nome: 'Bruno Lima', autor_foto: null, tipo: 'texto', texto: 'Combinado, até amanhã.', criada_em: new Date(AGORA71 - 2 * 86_400_000 - 600_000).toISOString(), reacoes: [{ emoji: '👍', qtd: 2, minha: false }] },
        { id: 6002, conversa_id: 60, autor_id: PESSOAS.ana.id, autor_nome: 'Ana Souza', autor_foto: null, tipo: 'texto', texto: 'O turno da noite acaba na sexta. A partir de segunda, todo mundo no turno da manhã.', criada_em: new Date(AGORA71 - 2 * 86_400_000 - 3_600_000).toISOString(), reacoes: [] },
        { id: 6001, conversa_id: 60, autor_id: null, autor_nome: 'Sistema', autor_foto: null, tipo: 'sistema', texto: 'Atualização do grupo', dados: { acao: 'criou', nome: 'Montagem — turno da noite' }, criada_em: new Date(AGORA71 - 60 * 86_400_000).toISOString(), reacoes: [] },
      ]
    : (estado.outras[id] ?? [])
  return base
}

const canais = new Map<string, { ouvintes: Ouvinte[]; status: ((s: string) => void) | null; presenca: (() => void) | null }>()

function emitir(topico: string, evento: string, payload: unknown) {
  const c = canais.get(topico)
  c?.ouvintes.forEach((o) => o({ event: evento, payload }))
}

function previaDe(c: Dados) {
  return c
}
/** SESSAO-68: as chamadas do grupo e o "posso ligar" (a regra do banco, em miniatura). */
function comChamadas(c: Dados): Dados {
  const id = Number(c.conversa_id)
  const chamadas = estado.chamadasDoGrupo[id] ?? 'todos'
  const tipoOk = c.tipo === 'particular' || c.tipo === 'canal'
  const pode = estado.recursos.chamadas && tipoOk && c.outro_ativo !== false
    && (c.tipo === 'particular' || chamadas === 'todos' || (chamadas === 'admins' && c.administra === true))
  return { ...c, chamadas, pode_ligar: pode }
}

/** SESSAO-65 (revisão r1): ?grupos=lento|erro|vazia|cinquenta — os estados das telas desta frente (a lista e a conversa seguem normais). */
const cenaG = new URLSearchParams(location.search).get('grupos')
async function cenaDosGrupos() {
  if (cenaG === 'lento') await espera(60_000)
  if (cenaG === 'erro') throw new Error('Não deu para carregar. Confira a internet e tente de novo.')
}
/** ?cena=cinquenta: 50 pessoas no grupo (uma com nome comprido) */
function membrosDaCena(): Dados[] {
  if (cenaG !== 'cinquenta') return MEMBROS
  return [
    ...MEMBROS,
    ...Array.from({ length: 44 }, (_, i) => ({
      usuario_id: '00000000-0000-4000-8000-0000000002' + String(i).padStart(2, '0'),
      nome: i === 0 ? 'Maria Aparecida dos Santos Oliveira de Albuquerque Figueiredo Neta' : `Pessoa da fábrica ${String(i + 1).padStart(2, '0')}`,
      foto_caminho: null,
      papel: 'membro',
      ativo: true,
      entrou_em: new Date().toISOString(),
      ordem: 2,
    })),
  ]
}
function exploraveisDaCena(base: Dados[]): Dados[] {
  if (cenaG !== 'cinquenta') return base
  return [
    ...base,
    ...Array.from({ length: 50 - base.length }, (_, i) => ({
      conversa_id: 500 + i,
      tipo: base[0]?.tipo ?? 'canal',
      nome: i === 0 ? 'Grupo com um nome bem comprido para ver como a linha quebra' : `Grupo aberto ${String(i + 1).padStart(2, '0')}`,
      descricao: i === 0 ? 'Uma descrição comprida também: combinados do turno, escala da semana, conferência do esquadro e o que mais o grupo precisar.' : null,
      foto_caminho: null,
      membros: 3 + i,
    })),
  ]
}

const respostas: Record<string, (a: Dados) => unknown> = {
  // SESSAO-69: a casca de verdade registra a navegação (a vitrine só aceita)
  plt_fn_registrar_log: () => null,
  ...respostasFigurinhas,
  // SESSAO-66: a tela da frente de arquivos (copiado da vitrine dela)
  async plt_fn_chat_midia(a) {
    await espera(250)
    const aba = String(a.p_aba)
    const antes = a.p_antes_id ? Number(a.p_antes_id) : Infinity
    const msgs = estado.mensagens.filter((m) => !m.apagada_em && Number(m.id) < antes)
    if (aba === 'link') {
      return msgs
        .filter((m) => /https?:\/\//.test(String(m.texto ?? '')))
        .slice(0, 30)
        .map((m) => ({ mensagem_id: m.id, autor_id: m.autor_id, autor_nome: m.autor_nome, criada_em: m.criada_em, texto: m.texto, links: String(m.texto).match(/https?:\/\/[^\s<>"]+/g) }))
    }
    const itens: Dados[] = []
    for (const m of msgs) {
      if (m.tipo !== 'anexo') continue
      const arquivos = ((m.dados as Dados)?.arquivos as Dados[]) ?? []
      arquivos.forEach((arq, ordem) => {
        const midia = !arq.documento && /^(image|video)\//.test(String(arq.mime))
        if ((aba === 'midia') === midia) itens.push({ mensagem_id: m.id, ordem, autor_id: m.autor_id, autor_nome: m.autor_nome, criada_em: m.criada_em, arquivo: arq })
      })
    }
    return itens.slice(0, 30)
  },
  // SESSAO-66: os avisos do chat (Meu Perfil → meus aparelhos; ligar/desligar)
  async plt_fn_chat_push_meus() {
    return estado.aparelhos
  },
  async plt_fn_chat_push_assinar(a) {
    estado.aparelhos = [{ id: 9, aparelho: a.p_aparelho, criada_em: new Date().toISOString(), usada_em: null, endpoint_fim: String(a.p_endpoint).slice(-24) }, ...estado.aparelhos.filter((x) => x.id !== 9)]
    return { id: 9 }
  },
  async plt_fn_chat_push_cancelar(a) {
    const antes = estado.aparelhos.length
    estado.aparelhos = estado.aparelhos.filter((x) => (a.p_id ? x.id !== a.p_id : !String(a.p_endpoint).endsWith(x.endpoint_fim)))
    return antes - estado.aparelhos.length
  },
  async plt_fn_chat_conversas_v2(a) {
    if (cena === 'erro') throw new Error('Não deu para carregar as conversas. Confira a internet e tente de novo.')
    if (cena === 'lento') await espera(60_000)
    if (cena === 'vazia') return []
    if (a.p_conversa_id) {
      const daLista = [...estado.conversas, ...estado.arquivadas].filter((c) => c.conversa_id === a.p_conversa_id).map(comChamadas)
      if (daLista.length > 0 || !superAdmin) return daLista
      return vazios().filter((c) => c.conversa_id === a.p_conversa_id)
    }
    const filtro = String(a.p_filtro ?? 'todas')
    // SESSAO-71: a pasta dos vazios — o banco recusa quem não é o super admin
    if (filtro === 'excluidos') {
      if (!superAdmin) throw new Error('Só o super administrador vê os grupos excluídos.')
      await espera(200)
      const antes = a.p_antes_em ? Date.parse(String(a.p_antes_em)) : Infinity
      return vazios()
        .filter((c) => Date.parse(String(c.atividade_em)) < antes)
        .sort((x, y) => Date.parse(String(y.atividade_em)) - Date.parse(String(x.atividade_em)))
        .slice(0, 7)
    }
    const busca = String(a.p_busca ?? '').toLowerCase()
    let lista = filtro === 'arquivadas' ? estado.arquivadas : estado.conversas
    if (busca) lista = lista.filter((c) => String(c.titulo).toLowerCase().includes(busca))
    const filtros: Record<string, (c: Dados) => boolean> = {
      todas: () => true,
      arquivadas: () => true,
      nao_lidas: (c) => Number(c.nao_lidas) > 0 || c.marcada_nao_lida === true,
      grupos: (c) => c.tipo === 'canal',
      canais: (c) => c.tipo === 'avisos',
      particulares: (c) => c.tipo === 'particular',
      mencoes: (c) => Number(c.mencoes_nao_lidas) > 0,
    }
    lista = lista.filter(filtros[filtro])
    const fixadas = lista.filter((c) => c.fixada_em).sort((x, y) => Date.parse(String(x.fixada_em)) - Date.parse(String(y.fixada_em)))
    const normais = lista.filter((c) => !c.fixada_em).sort((x, y) => Date.parse(String(y.atividade_em)) - Date.parse(String(x.atividade_em)))
    const total = estado.conversas.reduce((s, c) => s + (c.silenciada_ate ? Number(c.mencoes_nao_lidas) : Number(c.nao_lidas)) + (c.marcada_nao_lida && !Number(c.nao_lidas) ? 1 : 0), 0)
    const depois = a.p_antes_em
      ? normais.filter((c) => Date.parse(String(c.atividade_em)) < Date.parse(String(a.p_antes_em)))
      : normais
    const arqNl = estado.arquivadas.filter((c) => Number(c.nao_lidas) > 0 || c.marcada_nao_lida === true).length
    return [...(a.p_antes_em ? [] : fixadas), ...depois.slice(0, 7)].map((c) => comChamadas({ ...previaDe(c), total_nao_lidas: total, arquivadas: estado.arquivadas.length, arquivadas_nao_lidas: arqNl }))
  },
  async plt_fn_chat_mensagens_v2(a) {
    if (cena === 'lento') await espera(60_000)
    const conversa = Number(a.p_conversa_id)
    // SESSAO-71: como o banco — o grupo excluído não se lê mais (nem o vazio, fora da porta do super admin)
    if (estado.conversas.some((c) => c.conversa_id === conversa && c.excluida_em) || vazios().some((c) => c.conversa_id === conversa)) {
      throw new Error('Você não participa desta conversa.')
    }
    const todas = conversa === 2 ? estado.mensagens : (estado.outras[conversa] ?? [])
    // SESSAO-68: como o banco — da mais nova para a mais antiga (a página de 10 mostra a ordem certa)
    let lista = [...todas].sort((x, y) => Number(y.id) - Number(x.id)).filter((m) => !a.p_antes_id || Number(m.id) < Number(a.p_antes_id))
    lista = lista.slice(0, 10)
    return {
      mensagens: lista,
      fixadas: a.p_antes_id ? null : conversa === 2 ? estado.fixadas : [],
      min_lida: conversa === 2 ? 2036 : 0,
      ponteiro: 2037,
    }
  },
  plt_fn_chat_marcar_lida: (a) => a.p_ate_id,
  async plt_fn_chat_enviar_v2(a) {
    await espera(350)
    if (estado.falharProximoEnvio) {
      estado.falharProximoEnvio = false
      throw new Error('Sem conexão com a internet.')
    }
    const nova = {
      id: estado.proximoId++,
      conversa_id: a.p_conversa_id,
      autor_id: EU,
      autor_nome: PESSOAS.eu.nome,
      autor_foto: null,
      tipo: a.p_tipo,
      texto: a.p_texto,
      dados: a.p_tipo === 'figurinha' ? dadosDaFigurinha(a.p_dados as Dados) : a.p_dados,
      criada_em: new Date().toISOString(),
      cliente_id: a.p_cliente_id,
      encaminhada: false,
      reacoes: [],
      favorita: false,
      editada_vezes: 0,
      resposta: a.p_resposta_a
        ? (() => {
            const r = estado.mensagens.find((m) => m.id === a.p_resposta_a)
            return r ? { id: r.id, autor_id: r.autor_id, autor_nome: r.autor_nome, tipo: r.tipo, texto: r.texto, previa_dados: null, apagada: false } : null
          })()
        : null,
    }
    estado.mensagens.unshift(nova)
    // a outra pessoa lê depois de 2 s: o ✓✓
    setTimeout(() => emitir('plt-chat-c:2', 'lida', { conversa_id: 2, min_lida: nova.id }), 2000)
    return nova
  },
  plt_fn_chat_reagir: (a) => a.p_emoji,
  plt_fn_chat_favoritar: (a) => a.p_favorita,
  async plt_fn_chat_fixar_mensagem(a) {
    if (a.p_fixar && estado.fixadas.length >= 3) {
      throw new Error('Esta conversa já tem 3 mensagens fixadas. Desafixe uma para fixar esta.')
    }
    const m = estado.mensagens.find((x) => x.id === a.p_mensagem_id)
    if (a.p_fixar && m) {
      const f = { mensagem_id: m.id, autor_nome: m.autor_nome, tipo: m.tipo, texto: m.texto, previa_dados: null, fixada_por_nome: PESSOAS.eu.nome, fixada_em: new Date().toISOString() }
      estado.fixadas.push(f)
      emitir('plt-chat-c:2', 'fixada', { ...f, fixada: true, conversa_id: 2 })
    } else {
      estado.fixadas = estado.fixadas.filter((f) => f.mensagem_id !== a.p_mensagem_id)
      emitir('plt-chat-c:2', 'fixada', { mensagem_id: a.p_mensagem_id, fixada: false, conversa_id: 2 })
    }
    return null
  },
  async plt_fn_chat_preferir(a) {
    const c = estado.conversas.find((x) => x.conversa_id === a.p_conversa_id) ?? estado.arquivadas.find((x) => x.conversa_id === a.p_conversa_id)
    if (!c) throw new Error('Você não participa desta conversa.')
    switch (a.p_acao) {
      case 'fixar':
        if (estado.conversas.filter((x) => x.fixada_em).length >= 5) throw new Error('Você já tem 5 conversas fixadas. Desafixe uma para fixar esta.')
        c.fixada_em = new Date().toISOString()
        break
      case 'desafixar':
        c.fixada_em = null
        break
      case 'silenciar':
        c.silenciada_ate = a.p_ate
        break
      case 'dessilenciar':
        c.silenciada_ate = null
        break
      case 'nao_lida':
        c.marcada_nao_lida = true
        break
      case 'lida':
        c.marcada_nao_lida = false
        break
      case 'arquivar':
        if (c.tipo === 'avisos') throw new Error('Os Avisos gerais não se arquivam.')
        estado.conversas = estado.conversas.filter((x) => x !== c)
        estado.arquivadas.push(c)
        c.arquivada = true
        c.fixada_em = null
        break
      case 'desarquivar':
        estado.arquivadas = estado.arquivadas.filter((x) => x !== c)
        estado.conversas.push(c)
        c.arquivada = false
        break
    }
    return { conversa_id: c.conversa_id, fixada_em: c.fixada_em, arquivada: c.arquivada === true, silenciada_ate: c.silenciada_ate, marcada_nao_lida: c.marcada_nao_lida === true }
  },
  plt_fn_chat_leitores: (a) =>
    (a.p_lida
      ? [PESSOAS.ana, PESSOAS.bruno, PESSOAS.davi]
      : [PESSOAS.carla, PESSOAS.elisa]
    ).map((p, _i, l) => ({ usuario_id: p.id, nome: p.nome, foto_caminho: null, total: l.length })),
  plt_fn_chat_reacoes: () => [
    { usuario_id: PESSOAS.ana.id, nome: 'Ana Souza', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: PESSOAS.bruno.id, nome: 'Bruno Lima', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: PESSOAS.davi.id, nome: 'Davi Rocha', foto_caminho: null, emoji: '🙏', total: 4 },
    { usuario_id: EU, nome: 'Wellington Prado', foto_caminho: null, emoji: '😂', total: 4 },
  ],
  plt_fn_chat_favoritas: (a) => (cena === 'vazia' ? [] : a.p_antes_id ? [] : estado.favoritas),
  async plt_fn_chat_buscar(a) {
    const termo = String(a.p_termo).toLowerCase()
    return estado.mensagens
      .filter((m) => String(m.texto ?? '').toLowerCase().includes(termo))
      .filter((m) => !a.p_antes_id || Number(m.id) < Number(a.p_antes_id))
      .slice(0, 20)
      .map((m) => ({ mensagem_id: m.id, conversa_id: 2, conversa_tipo: 'canal', conversa_titulo: 'Montagem — turno da manhã', autor_id: m.autor_id, autor_nome: m.autor_nome, tipo: m.tipo, texto: m.texto, criada_em: m.criada_em }))
  },
  plt_fn_chat_encaminhar: (a) => (a.p_conversas as number[]).map((c, i) => ({ conversa_id: c, mensagem_id: 9000 + i })),
  plt_fn_chat_editar: () => null,
  plt_fn_chat_apagar: () => null,
  async plt_fn_chat_apagar_v2(a) {
    await espera(200)
    const m = [...estado.mensagens, ...Object.values(estado.outras).flat()].find((x) => x.id === a.p_mensagem_id) as Dados | undefined
    if (!m) throw new Error('Mensagem não encontrada.')
    if (m.autor_id !== EU) throw new Error('Cada um apaga só a própria mensagem.')
    const caminhos = (((m.dados as Dados)?.arquivos as Dados[]) ?? []).map((x) => x.caminho).filter(Boolean)
    m.texto = null
    m.dados = null
    m.reacoes = []
    m.favorita = false
    m.apagada_em = new Date().toISOString()
    estado.fixadas = estado.fixadas.filter((f) => f.mensagem_id !== m.id)
    estado.favoritas = estado.favoritas.filter((f) => f.mensagem_id !== m.id)
    for (const outra of estado.mensagens) {
      const r = outra.resposta as Dados | null
      if (r && r.id === m.id) outra.resposta = { ...r, texto: null, previa_dados: null, apagada: true }
    }
    setTimeout(() => emitir(`plt-chat-c:${m.conversa_id}`, 'mensagem_mudou', { id: m.id, conversa_id: m.conversa_id, texto: null, dados: null, editada_em: null, apagada_em: m.apagada_em }), 30)
    // como o banco: sendo a última da conversa, o sinal pessoal troca a prévia da lista
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'mensagem_mudou', { conversa_id: m.conversa_id, mensagem_id: m.id, apagada: true, previa: null, previa_dados: null }), 40)
    return { mensagem_id: m.id, caminhos }
  },
  // as três chaves (Configurações → Chat): desligar direto; ligar só pela "função"
  plt_fn_chat_recurso_desligar: (a) => {
    const r = String(a.p_recurso) as 'chamadas' | 'gravacao' | 'avisos'
    estado.recursos[r] = false
    if (r === 'chamadas') estado.recursos.gravacao = false
    return { ...estado.recursos }
  },
  plt_fn_chat_membros: () => [],
  // --- SESSAO-65: grupos, canais de avisos e enquetes
  plt_fn_chat_config: async () => (await cenaDosGrupos(), { criar_grupos: estado.config, pode_criar_grupo: estado.config === 'todos' || papel !== 'operador', sou_admin: papel === 'admin', recursos: { ...estado.recursos } }),
  plt_fn_chat_definir_config: (a) => {
    estado.config = a.p_criar_grupos as 'lideres' | 'todos'
    return { criar_grupos: estado.config, pode_criar_grupo: true, sou_admin: true, recursos: { ...estado.recursos } }
  },
  async plt_fn_chat_dados_conversa(a) {
    await espera(150)
    await cenaDosGrupos()
    const id = Number(a.p_conversa_id)
    const c = [...estado.conversas, ...estado.arquivadas].find((x) => x.conversa_id === id) ?? {}
    const avisos = c.tipo === 'avisos'
    return {
      conversa_id: id,
      tipo: c.tipo,
      nome: c.titulo,
      descricao: id === 2 ? 'Combinados do turno da manhã: chegada às 7h, conferência do esquadro antes de fixar, EPI sempre.' : avisos ? 'Avisos de segurança e rotina.' : null,
      foto_caminho: c.foto_caminho ?? null,
      visibilidade: id === 2 ? 'privado' : 'aberto',
      so_admins_enviam: c.so_admins_enviam === true,
      so_admins_editam: true,
      obrigatorio: c.obrigatorio === true || id === 1,
      padrao: id === 1,
      chamadas: estado.chamadasDoGrupo[id] ?? 'todos',
      criada_por: c.tipo === 'canal' ? (id === 2 ? PESSOAS.ana.id : EU) : null,
      criada_em: new Date(Date.now() - 40 * 86_400_000).toISOString(),
      membros: cenaG === 'cinquenta' ? membrosDaCena().length : Number(c.membros ?? MEMBROS.length),
      administradores: 2,
      membros_pagina: membrosDaCena().slice(0, 20).map((m) => ({ ...m, total: membrosDaCena().length })),
      publico_setores: avisos ? (id === 10 ? [{ id: 1, nome: 'SECC' }] : []) : null,
      eu: {
        papel: c.papel ?? 'membro',
        administra: c.administra === true,
        pode_editar: c.administra === true,
        criador: c.tipo === 'canal' && id !== 2,
        // SESSAO-71: só quem criou exclui; nunca o canal obrigatório
        pode_excluir: c.tipo === 'canal' && id !== 2 && !c.excluida_em,
        pode_ligar: comChamadas(c).pode_ligar === true,
        pode_escrever: c.pode_escrever === true,
        pode_sair: c.tipo === 'canal' || (avisos && c.obrigatorio !== true && id !== 1),
        admin_plataforma: papel === 'admin',
      },
    }
  },
  plt_fn_chat_membros_v2: async (a) => {
    await cenaDosGrupos()
    const busca = String(a.p_busca ?? '').toLowerCase()
    const lista = membrosDaCena().filter((m) => !busca || String(m.nome).toLowerCase().includes(busca))
    const ini = a.p_depois_nome ? lista.findIndex((m) => m.usuario_id === a.p_depois_id) + 1 : 0
    return lista.slice(ini, ini + 20).map((m) => ({ ...m, total: lista.length }))
  },
  plt_fn_chat_editar_conversa: async (a) => {
    const c = estado.conversas.find((x) => x.conversa_id === a.p_conversa_id)
    const campos = a.p_campos as Dados
    if (c && typeof campos.nome === 'string') c.titulo = campos.nome
    if (c && 'foto_caminho' in campos) c.foto_caminho = campos.foto_caminho
    if (c && typeof campos.so_admins_enviam === 'boolean') c.so_admins_enviam = campos.so_admins_enviam
    if (typeof campos.chamadas === 'string') {
      estado.chamadasDoGrupo[Number(a.p_conversa_id)] = campos.chamadas
      const sist = { id: estado.proximoId++, conversa_id: a.p_conversa_id, autor_id: EU, autor_nome: PESSOAS.eu.nome, autor_foto: null, tipo: 'sistema', texto: 'Atualização do grupo', dados: { acao: 'chamadas', valor: campos.chamadas }, criada_em: new Date().toISOString(), reacoes: [] }
      if (Number(a.p_conversa_id) === 2) estado.mensagens.unshift(sist)
      setTimeout(() => emitir(`plt-chat-c:${a.p_conversa_id}`, 'mensagem', sist), 30)
      // como o banco: a conversa mudou (todos que a têm aberta) e a permissão de cada um (o botão de ligar)
      setTimeout(() => emitir(`plt-chat-c:${a.p_conversa_id}`, 'conversa_alterada', { conversa_id: a.p_conversa_id, chamadas: campos.chamadas }), 40)
      setTimeout(() => emitir(`plt-chat-u:${EU}`, 'permissao', { conversa_id: a.p_conversa_id, pode_escrever: true, pode_ligar: estado.recursos.chamadas && campos.chamadas !== 'desligadas' }), 50)
    }
    return respostas.plt_fn_chat_dados_conversa({ p_conversa_id: a.p_conversa_id })
  },
  plt_fn_chat_adicionar_membros: (a) => (a.p_usuarios as unknown[]).length,
  plt_fn_chat_remover_membro: () => null,
  plt_fn_chat_definir_papel: (a) => {
    if (a.p_usuario === PESSOAS.ana.id && Number(a.p_conversa_id) === 2 && a.p_papel !== 'administrador') {
      throw new Error('Quem criou o grupo é administrador para sempre.')
    }
    return null
  },
  plt_fn_chat_sair: () => null,
  // SESSAO-71: excluir (só quem criou — o banco confere), apagar da lista e a leitura do super admin
  async plt_fn_chat_excluir_grupo(a) {
    await espera(300)
    const id = Number(a.p_conversa_id)
    if (id === 2) throw new Error('Só quem criou o grupo pode excluí-lo.')
    const c = estado.conversas.find((x) => x.conversa_id === id)
    if (!c || c.excluida_em) throw new Error('Este grupo já foi excluído.')
    const excluida_em = new Date().toISOString()
    outrosNaLista[id] = Math.max(0, Number(c.membros ?? 1) - 1)
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'conversa_alterada', { conversa_id: id, excluida_em, excluida_por_nome: PESSOAS.eu.nome }), 30)
    setTimeout(() => emitir(`plt-chat-c:${id}`, 'membros', { conversa_id: id, membros: 0 }), 40)
    Object.assign(c, { excluida_em, excluida_por_nome: PESSOAS.eu.nome, pode_escrever: false, administra: false, membros: 0, nao_lidas: 0, ultima_id: null, ultima_previa: null, foto_caminho: null })
    return { conversa_id: id, excluida_em, excluida_por_nome: PESSOAS.eu.nome, pessoas: 14 }
  },
  async plt_fn_chat_apagar_da_lista(a) {
    await espera(200)
    const id = Number(a.p_conversa_id)
    const c = estado.conversas.find((x) => x.conversa_id === id && x.excluida_em)
    if (!c) throw new Error('Este grupo não está mais na sua lista.')
    estado.conversas = estado.conversas.filter((x) => x.conversa_id !== id)
    if (!outrosNaLista[id]) guardarVazio({ ...c, membros: 0 })
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'saiu', { conversa_id: id }), 30)
    return null
  },
  async plt_fn_chat_vazia_mensagens(a) {
    if (!superAdmin) throw new Error('Só o super administrador vê os grupos excluídos.')
    await espera(200)
    const id = Number(a.p_conversa_id)
    if (!vazios().some((c) => c.conversa_id === id)) throw new Error('Este grupo não está vazio — só quem participa o vê.')
    const lista = mensagensDoVazio(id).filter((m) => !a.p_antes_id || Number(m.id) < Number(a.p_antes_id)).slice(0, 10)
    return { mensagens: lista, fixadas: [], min_lida: 0, ponteiro: 999999 }
  },
  async plt_fn_chat_vazia_midia(a) {
    if (!superAdmin) throw new Error('Só o super administrador vê os grupos excluídos.')
    return respostas.plt_fn_chat_midia({ ...a, p_conversa_id: 2 })
  },
  async plt_fn_chat_vazia_dados(a) {
    if (!superAdmin) throw new Error('Só o super administrador vê os grupos excluídos.')
    await espera(150)
    const c = vazios().find((x) => x.conversa_id === Number(a.p_conversa_id))
    if (!c) throw new Error('Este grupo não está vazio — só quem participa o vê.')
    const membros = c.conversa_id === 61 ? [] : MEMBROS.map((m) => ({ usuario_id: m.usuario_id, nome: m.nome, papel: m.papel, saiu_em: c.excluida_em }))
    return {
      conversa_id: c.conversa_id, tipo: c.tipo, nome: c.titulo, descricao: null,
      criada_em: new Date(AGORA71 - 60 * 86_400_000).toISOString(),
      criada_por_nome: c.conversa_id === 61 ? null : 'Ana Souza',
      excluida_em: c.excluida_em ?? null, excluida_por_nome: c.excluida_por_nome ?? null,
      membros_total: membros.length, membros,
    }
  },
  // revisão r1: entrar pelo "Explorar" põe a conversa na lista (como no banco)
  async plt_fn_chat_entrar(a) {
    await espera(200)
    const id = Number(a.p_conversa_id)
    if (estado.conversas.some((c) => c.conversa_id === id)) return null
    const e = [...EXPLORAR, ...EXPLORAR_CANAIS].find((x) => x.conversa_id === id) as Dados | undefined
    if (!e) throw new Error('Este grupo não está aberto para entrar.')
    const agoraIso = new Date().toISOString()
    const ehCanal = e.tipo === 'avisos'
    estado.conversas.unshift({
      ...structuredClone(CONVERSAS[1]),
      conversa_id: id,
      tipo: e.tipo,
      titulo: e.nome,
      foto_caminho: e.foto_caminho ?? null,
      papel: 'membro',
      administra: false,
      pode_escrever: !ehCanal,
      membros: Number(e.membros) + 1,
      fixada_em: null,
      nao_lidas: 0,
      mencoes_nao_lidas: 0,
      atividade_em: agoraIso,
      ultima_id: estado.proximoId,
      ultima_previa: 'Atualização do grupo',
      ultima_tipo: 'sistema',
      ultima_previa_dados: { acao: 'entrou' },
      ultima_autor_id: EU,
      ultima_autor_nome: PESSOAS.eu.nome,
      so_admins_enviam: false,
      obrigatorio: false,
    })
    estado.outras[id] = ehCanal
      ? []
      : [{ id: estado.proximoId++, conversa_id: id, autor_id: EU, autor_nome: PESSOAS.eu.nome, autor_foto: null, tipo: 'sistema', texto: 'Atualização do grupo', dados: { acao: 'entrou' }, criada_em: agoraIso, reacoes: [] }]
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'entrou', { conversa_id: id }), 50)
    return null
  },
  plt_fn_chat_explorar: async (a) => {
    await cenaDosGrupos()
    if (cena === 'vazia' || cenaG === 'vazia') return []
    const base = exploraveisDaCena(a.p_tipo === 'canais' ? EXPLORAR_CANAIS : EXPLORAR)
    const busca = String(a.p_busca ?? '').toLowerCase()
    const lista = base.filter((c) => !busca || String(c.nome).toLowerCase().includes(busca))
    const ini = a.p_depois_nome ? lista.findIndex((c) => c.conversa_id === a.p_depois_id) + 1 : 0
    return lista.slice(ini, ini + 20)
  },
  plt_fn_chat_favoritas_conversa: (a) => (Number(a.p_conversa_id) === 2 && !a.p_antes_id ? estado.favoritas.filter((f) => f.conversa_id === 2) : []),
  async plt_fn_chat_criar_grupo(a) {
    await espera(300)
    const id = 700 + estado.proximoId++ % 100
    estado.conversas.unshift({ ...structuredClone(CONVERSAS[1]), conversa_id: id, titulo: a.p_nome, fixada_em: null, nao_lidas: 0, membros: (a.p_membros as unknown[]).length + 1, atividade_em: new Date().toISOString(), ultima_previa: 'Atualização do grupo', ultima_tipo: 'sistema', ultima_previa_dados: { acao: 'criou' } })
    estado.outras[id] = [{ id: estado.proximoId++, conversa_id: id, autor_id: EU, autor_nome: PESSOAS.eu.nome, autor_foto: null, tipo: 'sistema', texto: 'Atualização do grupo', dados: { acao: 'criou', nome: a.p_nome, alvos: [], qtd: (a.p_membros as unknown[]).length }, criada_em: new Date().toISOString(), reacoes: [] }]
    // como no banco: o sinal 'entrou' faz a lista reler a 1ª página
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'entrou', { conversa_id: id }), 50)
    return id
  },
  // revisão r2: o canal novo entra no topo da lista e abre (como o grupo novo)
  async plt_fn_chat_criar_canal_avisos(a) {
    await espera(300)
    const id = 800 + (estado.proximoId++ % 100)
    const agoraIso = new Date().toISOString()
    estado.conversas.unshift({
      ...structuredClone(CONVERSAS[0]),
      conversa_id: id,
      tipo: 'avisos',
      titulo: a.p_nome,
      foto_caminho: null,
      papel: 'administrador',
      administra: true,
      pode_escrever: true,
      fixada_em: null,
      nao_lidas: 0,
      mencoes_nao_lidas: 0,
      membros: 31,
      atividade_em: agoraIso,
      ultima_id: estado.proximoId,
      ultima_previa: 'Atualização do canal',
      ultima_tipo: 'sistema',
      ultima_previa_dados: { acao: 'criou' },
      ultima_autor_id: EU,
      ultima_autor_nome: PESSOAS.eu.nome,
      so_admins_enviam: false,
      obrigatorio: a.p_obrigatorio === true,
    })
    estado.outras[id] = [{ id: estado.proximoId++, conversa_id: id, autor_id: EU, autor_nome: PESSOAS.eu.nome, autor_foto: null, tipo: 'sistema', texto: 'Atualização do canal', dados: { acao: 'criou', nome: a.p_nome }, criada_em: agoraIso, reacoes: [] }]
    // como no banco: o sinal 'entrou' faz a lista reler a 1ª página
    setTimeout(() => emitir(`plt-chat-u:${EU}`, 'entrou', { conversa_id: id }), 50)
    return id
  },
  async plt_fn_chat_votar(a) {
    await espera(200)
    const m = [...estado.mensagens, ...Object.values(estado.outras).flat()].find((x) => x.id === a.p_mensagem_id) as Dados
    const e = (m.enquete ?? { contagem: [], votantes: 0, minhas: [] }) as { contagem: number[]; votantes: number; minhas: number[] }
    const novas = (a.p_opcoes as number[]) ?? []
    const contagem = [...e.contagem]
    for (const o of e.minhas) contagem[o]--
    for (const o of novas) contagem[o] = (contagem[o] ?? 0) + 1
    const res = { contagem, votantes: e.votantes + (novas.length ? 1 : 0) - (e.minhas.length ? 1 : 0), minhas: novas }
    m.enquete = res
    return res
  },
  plt_fn_chat_encerrar_enquete: () => null,
  plt_fn_chat_votos: async (a) => {
    await cenaDosGrupos()
    const nomes = [PESSOAS.ana, PESSOAS.bruno, PESSOAS.carla, PESSOAS.davi, PESSOAS.elisa]
    const lista = nomes.map((p, i) => ({ usuario_id: p.id, nome: p.nome, foto_caminho: null, opcao: i % 2, total: 5 }))
    return a.p_depois_nome ? [] : lista.filter((v) => a.p_opcao === null || a.p_opcao === undefined || v.opcao === a.p_opcao)
  },
  plt_fn_chat_ciente: async (a) => {
    await espera(200)
    const m = Object.values(estado.outras).flat().find((x) => x.id === a.p_mensagem_id) as Dados
    const qtd = Number((m.ciencia as { qtd: number }).qtd) + 1
    m.ciencia = { qtd, minha: true }
    return { mensagem_id: a.p_mensagem_id, qtd, minha: true }
  },
  plt_fn_chat_ciencias: async (a) => {
    await cenaDosGrupos()
    if (a.p_depois_nome) return []
    if (cenaG === 'vazia') return []
    const sim = [PESSOAS.ana, PESSOAS.bruno, PESSOAS.davi]
    const nao = [PESSOAS.carla, PESSOAS.elisa]
    return (a.p_confirmaram ? sim : nao).map((p) => ({ usuario_id: p.id, nome: p.nome, foto_caminho: null, ciente_em: a.p_confirmaram ? new Date().toISOString() : null, confirmaram: 12, faltam: 6 }))
  },
  plt_fn_chat_lembrar_ciencia: () => 6,
  plt_fn_chat_versoes: () => [{ texto: 'Segue o procedimento novo (versão antiga)', trocada_por: 'Wellington Prado', trocada_em: new Date().toISOString() }],
}

function consultaPessoas() {
  const todos = Object.values(PESSOAS).filter((p) => p.id !== EU)
  const corrente = {
    select: () => corrente,
    eq: () => corrente,
    neq: () => corrente,
    order: () => corrente,
    range: () => corrente,
    ilike: () => corrente,
    then: (ok: (r: unknown) => void) => ok({ data: todos, error: null, count: todos.length }),
  }
  return corrente
}

export const supabase = {
  async rpc(fn: string, args: Dados) {
    // SESSAO-68 (portão): a vitrine conta as idas ao "banco" (window.__idas) para provar as requisições
    ;((window as unknown as { __idas?: string[] }).__idas ??= []).push(fn + (args?.p_antes_id ? "@" + String(args.p_antes_id) : ""))
    if (semRede) return { data: null, error: { message: 'TypeError: Failed to fetch' } }
    try {
      const r = respostas[fn]
      if (!r) return { data: null, error: { message: `A vitrine não conhece ${fn}.` } }
      return { data: await r(args ?? {}), error: null }
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e) } }
    }
  },
  channel(topico: string) {
    const entrada = { ouvintes: [] as Ouvinte[], status: null as ((s: string) => void) | null, presenca: null as (() => void) | null }
    canais.set(topico, entrada)
    const api = {
      topic: `realtime:${topico}`,
      on(tipo: string, _f: unknown, cb: (m: unknown) => void) {
        if (tipo === 'broadcast') entrada.ouvintes.push(cb as Ouvinte)
        if (tipo === 'presence') entrada.presenca = cb as () => void
        return api
      },
      subscribe(cb: (s: string) => void) {
        entrada.status = cb
        setTimeout(() => {
          cb('SUBSCRIBED')
          entrada.presenca?.()
        }, 50)
        return api
      },
      send: async () => 'ok',
      track: async () => 'ok',
      presenceState: () => ({ [PESSOAS.bruno.id]: [{ estado: 'online' }], [PESSOAS.carla.id]: [{ estado: 'ausente' }], [EU]: [{ estado: 'online' }] }),
    }
    return api
  },
  async removeChannel(api: { topic: string }) {
    canais.delete(api.topic.replace('realtime:', ''))
    return 'ok'
  },
  getChannels: () => [],
  functions: {
    async invoke(nome: string, op: { body?: Dados }) {
      await espera(400)
      const acao = String(op?.body?.acao ?? '')
      const recurso = nome === 'chat-chamada' ? 'chamadas' : nome === 'chat-gravacao' ? 'gravacao' : nome === 'chat-push' ? 'avisos' : null
      if (recurso && (acao === 'conferir' || acao === 'conferir_chave')) {
        if (!contasOk) {
          const frase = recurso === 'chamadas' ? 'A conta das chamadas ainda não foi criada. Veja o passo a passo com quem cuida do sistema.'
            : recurso === 'gravacao' ? 'A automação da gravação ainda não foi ligada. Veja o passo a passo com quem cuida do sistema.'
            : 'As chaves dos avisos com o sistema fechado ainda não foram criadas. Veja o passo a passo com quem cuida do sistema.'
          return { data: null, error: { message: frase, context: new Response(JSON.stringify({ erro: frase }), { status: 503 }) } }
        }
        if (recurso === 'gravacao' && !estado.recursos.chamadas) {
          const frase = 'Ligue as chamadas antes da gravação.'
          return { data: null, error: { message: frase, context: new Response(JSON.stringify({ erro: frase }), { status: 409 }) } }
        }
        estado.recursos[recurso] = true
        return { data: { recursos: { ...estado.recursos } }, error: null }
      }
      return { data: null, error: { message: 'A vitrine não fala com a função ' + nome + '.' } }
    },
  },
  from: (tabela: string) => {
    if (tabela === 'plt_usuarios') return consultaPessoas()
    if (tabela === 'plt_setores') {
      const setores = ['SECC', 'FITAMENTO', 'FURAÇÃO', 'MONTAGEM', 'PINTURA', 'EMBALAGEM', 'EXPEDIÇÃO'].map((nome, i) => ({ id: i + 1, nome }))
      const c = { select: () => c, eq: () => c, order: () => c, limit: () => c, then: (ok: (r: unknown) => void) => ok({ data: setores, error: null }) }
      return c
    }
    throw new Error(`A vitrine não lê ${tabela}.`)
  },
  auth: { getSession: async () => ({ data: { session: { access_token: 'vitrine' } } }) },
  storage: {
    async subirComProgresso(caminho: string, arquivo: Blob, _tipo: string, aoAndar: (f: number) => void, sinal: AbortSignal) {
      for (let i = 1; i <= 4; i++) {
        if (sinal.aborted) throw Object.assign(new Error('Envio cancelado.'), { cancelado: true })
        await espera(100)
        aoAndar(i / 4)
      }
      guardarArquivo(caminho, arquivo)
      // SESSAO-69: o teste do áudio decodifica o arquivo que de fato saiu
      ;(window as unknown as { ultimoEnvio?: unknown }).ultimoEnvio = { caminho, arquivo }
    },
    from: (balde?: string) => balde === 'plt-figurinhas' ? armazenamento.from() : ({
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
      upload: async () => ({ data: { path: 'ok' }, error: null }),
      remove: async (caminhos: string[]) => (console.info('[vitrine] armário: tirados', caminhos.length, 'arquivo(s)'), { data: caminhos.map((name) => ({ name })), error: null }),
      // SESSAO-69: ?links=falham — o armário recusa os links (o incidente de 03/12), para ver a bolha
      createSignedUrls: async (caminhos: string[]) => linksFalham ? { data: null, error: { message: 'permission denied for function fn_chat_figurinha_pode_ler' } } : ({
        data: await Promise.all(caminhos.map(async (path) => ({ path, signedUrl: path.includes('/40/') || path.startsWith('40/') ? FOTO_FALSA(path) : await arquivoFalso(path), error: null }))),
        error: null,
      }),
      createSignedUrl: async (c: string) => ({ data: { signedUrl: await arquivoFalso(c) }, error: null }),
    }),
  },
}

/** Os eventos à mão (para os prints): window.vitrine.digitando() etc. */
const vitrine = {
  digitando: (quem = PESSOAS.ana) => emitir('plt-chat-e:2', 'digitando', { usuario_id: quem.id, nome: quem.nome }),
  gravando: (quem = PESSOAS.bruno) => emitir('plt-chat-e:2', 'gravando_audio', { usuario_id: quem.id, nome: quem.nome }),
  chega: (texto = 'Acabei de conferir o tampo 👍') => {
    const nova = { id: estado.proximoId++, conversa_id: 2, autor_id: PESSOAS.davi.id, autor_nome: 'Davi Rocha', autor_foto: null, tipo: 'texto', texto, criada_em: new Date().toISOString(), reacoes: [], favorita: false, editada_vezes: 0 }
    emitir('plt-chat-c:2', 'mensagem', nova)
    emitir(`plt-chat-u:${EU}`, 'mensagem', { conversa_id: 2, tipo_conversa: 'canal', nome_conversa: 'Montagem — turno da manhã', mensagem_id: nova.id, autor_id: nova.autor_id, autor_nome: nova.autor_nome, autor_foto: null, tipo: 'texto', previa: texto, criada_em: nova.criada_em })
  },
  chegaArquivada: (texto = 'Contagem do inventário fechada') => {
    const c = estado.arquivadas[0]
    if (!c) return
    c.nao_lidas = Number(c.nao_lidas ?? 0) + 1
    emitir(`plt-chat-u:${EU}`, 'mensagem', { conversa_id: c.conversa_id, tipo_conversa: c.tipo, nome_conversa: c.titulo, mensagem_id: estado.proximoId++, autor_id: PESSOAS.davi.id, autor_nome: 'Davi Rocha', autor_foto: null, tipo: 'texto', previa: texto, criada_em: new Date().toISOString(), arquivada: true, silenciada: false, menciona: false })
  },
  reacao: (emoji = '🙏') => emitir('plt-chat-c:2', 'reacao', { conversa_id: 2, mensagem_id: 2037, usuario_id: PESSOAS.davi.id, emoji, anterior: null }),
  /** a internet cai: o navegador avisa "offline" e toda chamada falha como no navegador de verdade */
  cairRede: () => {
    semRede = true
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
    window.dispatchEvent(new Event('offline'))
  },
  voltarRede: () => {
    semRede = false
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true })
    window.dispatchEvent(new Event('online'))
  },
  falharProximo: () => {
    estado.falharProximoEnvio = true
  },
}
;(window as unknown as { vitrine: typeof vitrine }).vitrine = vitrine

function FOTO_FALSA(caminho: string): string {
  const cor = caminho.startsWith('40/') ? '#2f855a' : '#2b6cb0'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${cor}"/><circle cx="32" cy="26" r="12" fill="#fff" opacity=".85"/><rect x="14" y="42" width="36" height="14" rx="7" fill="#fff" opacity=".85"/></svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}
/** SESSAO-65: chega um voto de outra pessoa / alguém confirma o aviso (ao vivo). */
;(window as unknown as { vitrine: Record<string, unknown> }).vitrine.voto = () =>
  emitir('plt-chat-c:2', 'voto', { conversa_id: 2, mensagem_id: 2046, usuario_id: PESSOAS.davi.id, opcoes: [2], contagem: [2, 4, 2, 0], votantes: 8 })
;(window as unknown as { vitrine: Record<string, unknown> }).vitrine.ciencia = () =>
  emitir('plt-chat-c:1', 'ciencia', { conversa_id: 1, mensagem_id: 905, usuario_id: PESSOAS.davi.id, qtd: 13 })

/** SESSAO-71: a Ana exclui o grupo enquanto você olha (o aviso ao vivo, carga mínima). */
;(window as unknown as { vitrine: Record<string, unknown> }).vitrine.excluirAoVivo = (id = 2) => {
  const c = estado.conversas.find((x) => x.conversa_id === id)
  const excluida_em = new Date().toISOString()
  if (c) Object.assign(c, { excluida_em, excluida_por_nome: 'Ana Souza', pode_escrever: false, administra: false, membros: 0, nao_lidas: 0, ultima_id: null, ultima_previa: null, foto_caminho: null })
  outrosNaLista[id] = 5
  emitir(`plt-chat-u:${EU}`, 'conversa_alterada', { conversa_id: id, excluida_em, excluida_por_nome: 'Ana Souza' })
  emitir(`plt-chat-c:${id}`, 'membros', { conversa_id: id, membros: 0 })
}
/** SESSAO-71: os outros apagam da lista — se você já apagou, o grupo vira vazio (guardado na aba). */
;(window as unknown as { vitrine: Record<string, unknown> }).vitrine.outrosApagam = (id = 14) => {
  outrosNaLista[id] = 0
  const c = estado.conversas.find((x) => x.conversa_id === id)
  if (!c) {
    const nome = id === 14 ? 'Pintura — mutirão de sábado' : id === 11 ? 'Escala e folgas' : `Grupo ${id}`
    guardarVazio({ ...VAZIOS_BASE[0], conversa_id: id, titulo: nome, excluida_em: new Date().toISOString(), excluida_por_nome: id === 14 ? 'Ana Souza' : PESSOAS.eu.nome, ultima_previa: null, ultima_id: null })
  }
}
