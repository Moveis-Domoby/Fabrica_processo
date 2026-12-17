// ============================================================================
// PLATAFORMA DOMOBY · A mensagem da véspera — as regras PURAS (SESSAO-80)
//
// Sem Deno, sem rede, sem banco: a função aviso-entrega, a webhook-interleads,
// a tela de Configurações › Mensagens de entrega e o `npm test` usam este MESMO
// arquivo. Os textos padrão moram AQUI (o banco guarda só o que o dono mudou).
// ============================================================================
import { FONTES, ehFonteDeNome, motivoDoNome, primeiroNome, umaLinha, variaveisDoTexto } from './interleads-puro.ts'
import type { FonteNome, ModeloDoCatalogo } from './interleads-puro.ts'
import { ROTULO_DATA_ENVIO, dataPorExtenso, diasValidos, valorDaDataDoEnvio } from './data-envio-puro.ts'

// SESSAO-84: a conta da data mora em data-envio-puro (a mesma da variável "Data")
export { dataPorExtenso }

export type SituacaoAviso = 'desligada' | 'teste' | 'producao'
/** A ação de cada botão de resposta rápida do modelo. */
export type AcaoBotao = 'confirma' | 'nao_confirma' | 'outro_assunto' | 'nenhuma'
/** O que o cliente fez (o toque num botão ou o texto). */
export type AcaoResposta = 'confirma' | 'nao_confirma' | 'outro_assunto' | 'loja' | 'logistica' | 'texto'

/** As fontes das variáveis da véspera: os dois nomes (o catálogo é o mesmo do disparo) + a entrega. */
export type FonteVespera =
  | FonteNome
  | 'entrega_numero'
  | 'entrega_data'
  | 'janela_inicio'
  | 'janela_fim'
  | 'periodo'
  | 'endereco_curto'
  /** SESSAO-84: a data D+n contada do dia em que a mensagem sai. */
  | 'data_envio'
  | 'texto'

const ROTULO_DO_NOME: Record<FonteNome, string> = {
  primeiro_nome: 'Primeiro nome do pedido',
  nome_completo: 'Nome completo do pedido',
  primeiro_nome_interleads: FONTES.find((f) => f.valor === 'primeiro_nome_interleads')!.rotulo,
  nome_completo_interleads: FONTES.find((f) => f.valor === 'nome_completo_interleads')!.rotulo,
}

/** As opções da variável, na ordem da tela. */
export const FONTES_VESPERA: { valor: FonteVespera; rotulo: string }[] = [
  { valor: 'primeiro_nome', rotulo: ROTULO_DO_NOME.primeiro_nome },
  { valor: 'nome_completo', rotulo: ROTULO_DO_NOME.nome_completo },
  { valor: 'primeiro_nome_interleads', rotulo: ROTULO_DO_NOME.primeiro_nome_interleads },
  { valor: 'nome_completo_interleads', rotulo: ROTULO_DO_NOME.nome_completo_interleads },
  { valor: 'entrega_numero', rotulo: 'Número do pedido' },
  { valor: 'entrega_data', rotulo: 'Data da entrega ("quinta-feira (11/12)")' },
  { valor: 'janela_inicio', rotulo: 'Início da janela ("8h30")' },
  { valor: 'janela_fim', rotulo: 'Fim da janela ("12h30")' },
  { valor: 'periodo', rotulo: 'Período ("manhã" ou "tarde")' },
  { valor: 'endereco_curto', rotulo: 'Endereço curto' },
  { valor: 'data_envio', rotulo: ROTULO_DATA_ENVIO },
  { valor: 'texto', rotulo: 'Texto fixo' },
]
const FONTES_VALIDAS = new Set<string>(FONTES_VESPERA.map((f) => f.valor))

export interface VariavelVespera {
  fonte: FonteVespera
  valor?: string
  /** SESSAO-84: só na 'data_envio' — 0 (D, hoje) a 30 (D+30). */
  dias?: number
}
export interface BotaoDoModelo {
  titulo: string
  acao: AcaoBotao
}
export interface ModeloVespera {
  nome: string
  idioma: string
  categoria: string
  texto: string
  variaveis: Record<string, VariavelVespera>
  botoes: BotaoDoModelo[]
}
export interface MensagensDoFluxo {
  confirma: string
  nao_confirma: string
  outro_assunto: { texto: string; botao_loja: string; botao_logistica: string }
  loja: string
  logistica: string
  lembrete: string
}
export interface JanelaDaRota {
  inicio: string
  duracao_min: number
}
export interface ConversaDoAviso {
  etiquetas_envio: string[]
  /** Quem recebe a conversa quando o cliente não confirma, escolhe a logística ou escreve depois do lembrete. Sem id = o time "Logística" lido da API. */
  logistica_time_id?: number
  logistica_time_nome?: string
  /** Quando escolhe a loja. Sem id = ninguém (a conversa volta ao atendimento normal). */
  loja_time_id?: number
  loja_time_nome?: string
}
export interface ContatoDeTeste {
  telefone: string
  nome?: string
}
export interface ConfigAviso {
  situacao: SituacaoAviso
  horario: string
  modelo: ModeloVespera | null
  mensagens: MensagensDoFluxo
  janelas: { '1': JanelaDaRota; '2': JanelaDaRota }
  conversa: ConversaDoAviso
  contatos_teste: ContatoDeTeste[]
}

/** O WhatsApp corta o título do botão de conversa em 20 letras (o emoji conta 2). */
export const LIMITE_BOTAO = 20
export const tamanhoNoWhatsApp = (t: string) => t.length
export const ETIQUETA_IA = 'agente-off'

// Textos padrão (o dono edita na tela). Nenhum faz pergunta aberta.
export const MENSAGENS_PADRAO: MensagensDoFluxo = {
  confirma: 'Obrigado, {Primeiro nome}! ✅ Sua entrega está confirmada para {Data}, entre {Início} e {Fim}. Se algo mudar, avisamos por aqui. 🚚',
  nao_confirma:
    'Tudo bem, {Primeiro nome}! 👍 Tiramos sua entrega da rota de {Data}. Assim que possível, nossa logística fala com você por aqui para alinhar os detalhes.',
  outro_assunto: {
    texto: 'Certo, {Primeiro nome}! 😊 Escolha abaixo com quem você quer falar 👇',
    botao_loja: 'Falar com a loja',
    botao_logistica: 'Falar com logística',
  },
  loja: 'Pronto, {Primeiro nome}! 🛋️ Agora é com o atendimento da loja. Pode escrever aqui que já te respondemos.',
  logistica: 'Pronto, {Primeiro nome}! 🚚 Nossa logística vai falar com você por aqui assim que possível.',
  lembrete: 'Olá, {Primeiro nome}! 👋 Para responder sobre a entrega de {Data}, é só tocar em uma das opções abaixo 👇',
}
export const JANELAS_PADRAO: ConfigAviso['janelas'] = {
  '1': { inicio: '08:30', duracao_min: 240 },
  '2': { inicio: '14:30', duracao_min: 240 },
}
export const MARCADORES = ['{Primeiro nome}', '{Pedido}', '{Data}', '{Início}', '{Fim}'] as const

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto = (v: unknown, padrao: string) => (typeof v === 'string' && v.trim() ? v : padrao)
const idValido = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/

// ----------------------------------------------------------------------------
// Horas e datas
// ----------------------------------------------------------------------------
/** '08:30' → '8h30' · '13:00' → '13h' · '' → ''. */
export function horaCurta(hhmm: string | null | undefined): string {
  const m = HORA.exec((hhmm ?? '').slice(0, 5))
  if (!m) return ''
  const h = String(Number(m[1]))
  return m[2] === '00' ? `${h}h` : `${h}h${m[2]}`
}

/** '08:30' + 240 → '12:30' (passa da meia-noite: dá a volta). */
export function somarMinutos(hhmm: string, minutos: number): string {
  const m = HORA.exec(hhmm)
  if (!m) return ''
  const total = (((Number(m[1]) * 60 + Number(m[2]) + minutos) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** A janela da rota: começa no "Sai às" (ou no início da Configuração; Rota 3 em diante = Rota 2). */
export function janelaDaRota(
  janelas: ConfigAviso['janelas'],
  rota: number,
  saiAs?: string | null,
): { inicio: string; fim: string } {
  const j = rota <= 1 ? janelas['1'] : janelas['2']
  const inicio = saiAs && HORA.test(saiAs.slice(0, 5)) ? saiAs.slice(0, 5) : j.inicio
  return { inicio, fim: somarMinutos(inicio, j.duracao_min) }
}

/** 'manhã' antes do meio-dia; 'tarde' depois. */
export const periodo = (hhmm: string) => (hhmm && hhmm < '12:00' ? 'manhã' : 'tarde')


// ----------------------------------------------------------------------------
// O modelo da véspera
// ----------------------------------------------------------------------------
/** Os botões pela ordem: 1º confirma, 2º não confirma, 3º outro assunto, o resto nenhuma. */
export function acoesPadrao(titulos: string[]): BotaoDoModelo[] {
  const ordem: AcaoBotao[] = ['confirma', 'nao_confirma', 'outro_assunto']
  return titulos.map((titulo, i) => ({ titulo, acao: ordem[i] ?? 'nenhuma' }))
}

/** null = o modelo serve para a véspera; texto = por que não serve (a tela explica). */
export function motivoModeloNaoServe(m: Pick<ModeloDoCatalogo, 'suportado' | 'motivo' | 'botoes'>): string | null {
  if (!m.suportado) return m.motivo ?? 'Este modelo ainda não dá para enviar por aqui.'
  if (!m.botoes?.length)
    return 'Este modelo não tem botão de resposta rápida. A mensagem da véspera precisa de botões, porque o cliente só responde tocando neles.'
  const grande = m.botoes.find((b) => tamanhoNoWhatsApp(b) > LIMITE_BOTAO)
  if (grande)
    return `O botão "${grande}" passa de ${LIMITE_BOTAO} letras. O lembrete repete os botões dentro da conversa, e lá o WhatsApp só aceita até ${LIMITE_BOTAO}.`
  return null
}

/** Lê o modelo gravado desconfiando (o banco aceita qualquer jsonb). */
export function lerModeloVespera(bruto: unknown): ModeloVespera | null {
  if (!objeto(bruto)) return null
  const { nome, idioma, categoria, texto: corpo, variaveis, botoes } = bruto
  if (typeof nome !== 'string' || !nome || typeof idioma !== 'string' || typeof corpo !== 'string' || !corpo.trim()) return null
  if (!objeto(variaveis) || !Array.isArray(botoes)) return null
  const lidas: Record<string, VariavelVespera> = {}
  for (const v of variaveisDoTexto(corpo)) {
    const e = Object.hasOwn(variaveis, v) ? variaveis[v] : null
    if (!objeto(e) || typeof e.fonte !== 'string' || !FONTES_VALIDAS.has(e.fonte)) return null
    if (e.fonte === 'texto' && (typeof e.valor !== 'string' || !e.valor.trim())) return null
    // SESSAO-84: o dia da data é um inteiro de 0 a 30 (e não se perde na leitura)
    if (e.fonte === 'data_envio' && !diasValidos(e.dias)) return null
    lidas[v] = {
      fonte: e.fonte as FonteVespera,
      ...(e.fonte === 'texto' ? { valor: e.valor as string } : {}),
      ...(e.fonte === 'data_envio' ? { dias: e.dias as number } : {}),
    }
  }
  const acoes: AcaoBotao[] = ['confirma', 'nao_confirma', 'outro_assunto', 'nenhuma']
  const lidos = botoes
    .filter(objeto)
    .filter((b) => typeof b.titulo === 'string' && b.titulo.trim())
    .map((b) => ({ titulo: (b.titulo as string).trim(), acao: acoes.includes(b.acao as AcaoBotao) ? (b.acao as AcaoBotao) : 'nenhuma' }))
  return { nome, idioma, categoria: typeof categoria === 'string' ? categoria : '', texto: corpo, variaveis: lidas, botoes: lidos }
}

/** A configuração como a tela e o servidor usam: o que não foi mudado vem do padrão. */
export function lerConfigAviso(bruto: unknown): ConfigAviso {
  const c = objeto(bruto) ? bruto : {}
  const m = objeto(c.mensagens) ? c.mensagens : {}
  const oa = objeto(m.outro_assunto) ? m.outro_assunto : {}
  const j = objeto(c.janelas) ? c.janelas : {}
  const janela = (v: unknown, padrao: JanelaDaRota): JanelaDaRota =>
    objeto(v) && typeof v.inicio === 'string' && HORA.test(v.inicio)
      ? { inicio: v.inicio, duracao_min: Number(v.duracao_min) > 0 ? Number(v.duracao_min) : padrao.duracao_min }
      : padrao
  const conv = objeto(c.conversa) ? c.conversa : {}
  const etiquetas = Array.isArray(conv.etiquetas_envio)
    ? [...new Set(conv.etiquetas_envio.filter((e): e is string => typeof e === 'string' && e.trim() !== ''))]
    : [ETIQUETA_IA]
  const situacao = (['teste', 'producao'] as const).find((s) => s === c.situacao) ?? 'desligada'
  return {
    situacao,
    horario: typeof c.horario === 'string' && HORA.test(c.horario.slice(0, 5)) ? c.horario.slice(0, 5) : '18:15',
    modelo: lerModeloVespera(c.modelo),
    mensagens: {
      confirma: texto(m.confirma, MENSAGENS_PADRAO.confirma),
      nao_confirma: texto(m.nao_confirma, MENSAGENS_PADRAO.nao_confirma),
      outro_assunto: {
        texto: texto(oa.texto, MENSAGENS_PADRAO.outro_assunto.texto),
        botao_loja: texto(oa.botao_loja, MENSAGENS_PADRAO.outro_assunto.botao_loja),
        botao_logistica: texto(oa.botao_logistica, MENSAGENS_PADRAO.outro_assunto.botao_logistica),
      },
      loja: texto(m.loja, MENSAGENS_PADRAO.loja),
      logistica: texto(m.logistica, MENSAGENS_PADRAO.logistica),
      lembrete: texto(m.lembrete, MENSAGENS_PADRAO.lembrete),
    },
    janelas: { '1': janela(j['1'], JANELAS_PADRAO['1']), '2': janela(j['2'], JANELAS_PADRAO['2']) },
    conversa: {
      etiquetas_envio: etiquetas,
      ...(idValido(conv.logistica_time_id) && {
        logistica_time_id: conv.logistica_time_id,
        logistica_time_nome: typeof conv.logistica_time_nome === 'string' ? conv.logistica_time_nome : undefined,
      }),
      ...(idValido(conv.loja_time_id) && {
        loja_time_id: conv.loja_time_id,
        loja_time_nome: typeof conv.loja_time_nome === 'string' ? conv.loja_time_nome : undefined,
      }),
    },
    contatos_teste: Array.isArray(c.contatos_teste)
      ? c.contatos_teste
          .filter(objeto)
          .filter((x) => typeof x.telefone === 'string')
          .slice(0, 3)
          .map((x) => ({ telefone: x.telefone as string, ...(typeof x.nome === 'string' && x.nome ? { nome: x.nome } : {}) }))
      : [],
  }
}

/** A regra do dono: nenhuma mensagem do fluxo faz pergunta aberta. */
export const fazPergunta = (t: string) => t.includes('?')

/** SESSAO-84: os dias (D+n) das variáveis de data que o texto usa ([] = nenhuma). */
export const diasDoModeloVespera = (modelo: Pick<ModeloVespera, 'texto' | 'variaveis'>): number[] =>
  variaveisDoTexto(modelo.texto)
    .map((v) => (Object.hasOwn(modelo.variaveis, v) ? modelo.variaveis[v] : undefined))
    .filter((e): e is VariavelVespera => e?.fonte === 'data_envio' && diasValidos(e.dias))
    .map((e) => e.dias!)

/** Usa o nome NA INTERLEADS (o envio lê o contato antes de montar o texto). */
export const usaNomeInterleadsVespera = (modelo: Pick<ModeloVespera, 'texto' | 'variaveis'>) =>
  variaveisDoTexto(modelo.texto).some((v) => {
    const f = modelo.variaveis[v]?.fonte
    return f === 'primeiro_nome_interleads' || f === 'nome_completo_interleads'
  })

/** O que impede de ligar Teste ou Produção ([] = pode). A tela e os testes usam esta conta. */
export function problemasParaLigar(c: ConfigAviso, situacao: SituacaoAviso): string[] {
  if (situacao === 'desligada') return []
  const p: string[] = []
  if (!c.modelo) p.push('Escolha o modelo.')
  else {
    if (!c.modelo.botoes.some((b) => b.acao !== 'nenhuma')) p.push('Dê uma ação a pelo menos um botão do modelo.')
    if (c.modelo.botoes.some((b) => tamanhoNoWhatsApp(b.titulo) > LIMITE_BOTAO))
      p.push(`Os botões do modelo precisam ter até ${LIMITE_BOTAO} letras.`)
    const vazia = variaveisDoTexto(c.modelo.texto).some((v) => {
      const e = c.modelo!.variaveis[v]
      return !e || (e.fonte === 'texto' && !e.valor?.trim()) || (e.fonte === 'data_envio' && !diasValidos(e.dias))
    })
    if (vazia) p.push('Escolha o dado de cada variável do modelo.')
  }
  const botoes = [c.mensagens.outro_assunto.botao_loja, c.mensagens.outro_assunto.botao_logistica]
  if (botoes.some((b) => !b.trim() || tamanhoNoWhatsApp(b) > LIMITE_BOTAO))
    p.push(`Os botões do "Outro assunto" precisam ter nome, com até ${LIMITE_BOTAO} letras.`)
  if (situacao === 'teste' && !c.contatos_teste.length) p.push('Escolha pelo menos um contato para o teste.')
  return p
}

// ----------------------------------------------------------------------------
// O texto que sai
// ----------------------------------------------------------------------------
export interface DadosDoAviso {
  /** O nome do cadastro do cliente no sistema (o do pedido). */
  cliente_nome: string | null
  /** O nome na Interleads JÁ resolvido (sem ele, o do pedido). */
  nome_interleads?: string | null
  numeros: number[]
  dia_entrega: string
  janela_inicio: string
  janela_fim: string
  endereco_curto: string | null
  /** SESSAO-84: a hora do envio (a variável "Data" conta daqui); sem ela, agora. */
  agora_ms?: number
}

/** Os números juntos: "14038" · "14038 e 14096" · "1, 2 e 3". */
export function numerosJuntos(numeros: number[]): string {
  const n = numeros.map(String)
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}

/** O valor de cada variável ('' = falta o dado: a mensagem não sai para este cliente). */
export function valoresDaVespera(modelo: Pick<ModeloVespera, 'texto' | 'variaveis'>, d: DadosDoAviso): Record<string, string> {
  const valores: Record<string, string> = {}
  const doPedido = d.cliente_nome
  const naInterleads = d.nome_interleads ?? d.cliente_nome
  for (const v of variaveisDoTexto(modelo.texto)) {
    const e = Object.hasOwn(modelo.variaveis, v) ? modelo.variaveis[v] : undefined
    switch (e?.fonte) {
      case 'primeiro_nome':
        valores[v] = primeiroNome(doPedido)
        break
      case 'nome_completo':
        valores[v] = umaLinha(doPedido)
        break
      case 'primeiro_nome_interleads':
        valores[v] = primeiroNome(naInterleads)
        break
      case 'nome_completo_interleads':
        valores[v] = umaLinha(naInterleads)
        break
      case 'entrega_numero':
        valores[v] = numerosJuntos(d.numeros)
        break
      case 'entrega_data':
        valores[v] = dataPorExtenso(d.dia_entrega)
        break
      case 'janela_inicio':
        valores[v] = horaCurta(d.janela_inicio)
        break
      case 'janela_fim':
        valores[v] = horaCurta(d.janela_fim)
        break
      case 'periodo':
        valores[v] = d.janela_inicio ? periodo(d.janela_inicio) : ''
        break
      case 'endereco_curto':
        valores[v] = umaLinha(d.endereco_curto)
        break
      case 'data_envio':
        valores[v] = valorDaDataDoEnvio(e.dias, d.agora_ms ?? Date.now())
        break
      default:
        valores[v] = umaLinha(e?.valor)
    }
  }
  return valores
}

const ROTULO_FALTA: Partial<Record<FonteVespera, string>> = {
  entrega_numero: 'Sem o número do pedido',
  entrega_data: 'Sem a data da entrega',
  janela_inicio: 'Sem o início da janela',
  janela_fim: 'Sem o fim da janela',
  periodo: 'Sem o período',
  endereco_curto: 'Sem endereço no pedido',
  data_envio: 'Sem o dia da data',
}

/** Por que a mensagem NÃO sai para este cliente ([] = sai) — D-561: falta o dado, não sai. */
export function faltasDaVespera(modelo: Pick<ModeloVespera, 'texto' | 'variaveis'>, d: DadosDoAviso): string[] {
  const valores = valoresDaVespera(modelo, d)
  const faltas = new Set<string>()
  for (const v of variaveisDoTexto(modelo.texto)) {
    const fonte = modelo.variaveis[v]?.fonte
    if (ehFonteDeNome(fonte)) {
      const nome = fonte === 'primeiro_nome' || fonte === 'nome_completo' ? d.cliente_nome : (d.nome_interleads ?? d.cliente_nome)
      const motivo = motivoDoNome(nome)
      if (motivo) faltas.add(motivo === 'Sem nome' ? 'Cliente sem nome no pedido' : motivo)
    } else if (!valores[v]) faltas.add((fonte && ROTULO_FALTA[fonte]) ?? 'Falta um dado do modelo')
  }
  return [...faltas]
}

/** Os marcadores das mensagens do fluxo no lugar ("{Primeiro nome}", "{Pedido}", "{Data}", "{Início}", "{Fim}"). */
export function textoDoFluxo(modelo: string, d: Pick<DadosDoAviso, 'cliente_nome' | 'numeros' | 'dia_entrega' | 'janela_inicio' | 'janela_fim'>): string {
  const nome = primeiroNome(d.cliente_nome)
  return modelo
    .replaceAll('{Primeiro nome}', nome)
    .replaceAll('{Pedido}', numerosJuntos(d.numeros))
    .replaceAll('{Data}', dataPorExtenso(d.dia_entrega))
    .replaceAll('{Início}', horaCurta(d.janela_inicio))
    .replaceAll('{Fim}', horaCurta(d.janela_fim))
    .replace(/, !/g, '!') // sem nome: "Obrigado, !" vira "Obrigado!"
}

// ----------------------------------------------------------------------------
// A resposta do cliente
// ----------------------------------------------------------------------------
/** O texto comparável: sem acento, sem maiúscula, sem espaço sobrando. */
export const comparavel = (t: string | null | undefined) =>
  (t ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** Os botões que valem para um aviso: os do modelo (também no lembrete) e os do "Outro assunto". */
export function botoesDoAviso(
  botoesModelo: BotaoDoModelo[],
  outro: MensagensDoFluxo['outro_assunto'],
): { titulo: string; acao: AcaoResposta | 'nenhuma' }[] {
  return [
    ...botoesModelo.map((b) => ({ titulo: b.titulo, acao: b.acao })),
    { titulo: outro.botao_loja, acao: 'loja' as const },
    { titulo: outro.botao_logistica, acao: 'logistica' as const },
  ]
}

/** O toque num botão (o texto é o título dele) ou texto digitado. "nenhuma" = botão sem ação. */
export function classificarResposta(
  recebido: string | null | undefined,
  botoes: { titulo: string; acao: AcaoResposta | 'nenhuma' }[],
): AcaoResposta | 'nenhuma' {
  const alvo = comparavel(recebido)
  if (!alvo) return 'texto'
  return botoes.find((b) => comparavel(b.titulo) === alvo)?.acao ?? 'texto'
}

/** A mensagem com botões dentro da conversa aberta (até 3 viram botões no WhatsApp). */
export function mensagemComBotoes(conteudo: string, titulos: string[]): Record<string, unknown> {
  return {
    content: conteudo,
    content_type: 'input_select',
    content_attributes: { items: titulos.map((t) => ({ title: t.slice(0, LIMITE_BOTAO), value: t })) },
  }
}

/** Acha o time "Logística" pelo nome (sem acento), quando a Configuração não escolheu outro. */
export function timeDaLogistica<T extends { nome: string }>(times: T[]): T | null {
  return times.find((t) => comparavel(t.nome).includes('logistica')) ?? null
}
