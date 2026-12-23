// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-gravacao` — o núcleo
// (SESSAO-64)
//
// A gravação acontece no navegador de quem apertou "Gravar" e vai, em partes,
// DIRETO para o Google Drive da conta da empresa (P17). Esta função só:
//   · confere a pessoa (token, localmente), a chamada e o e-mail (no banco);
//   · pede ao n8n (que guarda a credencial do Google) a SESSÃO DE ENVIO
//     retomável do Drive, já com o nome e a pasta do arquivo, passando a
//     ORIGEM do site (o cabeçalho Origin) — sem ela o Google recusa o envio
//     vindo do navegador (CORS);
//   · ao terminar, pede ao n8n para compartilhar com o e-mail digitado e
//     mandar o e-mail com o link; registra no banco.
//
//   POST { acao: 'iniciar', chamada_id, destino?, formato }
//        (SESSAO-68: e-mail de FORA da Domoby só com o código confirmado — o
//        banco exige; o "confirmar" da tela não vale mais)
//   POST { acao: 'codigo_pedir', chamada_id, email }      → { ok, espera_s, janela_s, … }
//   POST { acao: 'codigo_conferir', chamada_id, email, codigo }
//        → { ok, motivo?, restam?, espera_s, janela_s }
//   POST { acao: 'conferir_chave' }  (admin: confere o n8n e liga a chave
//        "Gravação" de Configurações → Chat) → { recursos }
//        → { gravacao, sessao, modo, nome_arquivo, mime }
//   POST { acao: 'parar', gravacao_id }                  → { gravacao }
//   POST { acao: 'concluir', gravacao_id, tamanho, duracao_s, arquivo_id?, sessao? }
//        → { gravacao, link, aviso? }
//   POST { acao: 'falhar', gravacao_id, sessao? }        → { gravacao }
//   POST ?acao=parte&gravacao_id=&inicio=&total=[&consulta=1]  (corpo binário; só no
//        PLANO B — o envio passa pelo n8n) + cabeçalho x-plt-sessao
//        → { status, recebido_ate, arquivo_id? }
//
// As peças vêm INJETADAS (o index.ts só liga): o Vitest prova tudo sem Deno
// (src/chat/chamadas/gravacao/funcaoGravacao.test.ts), com o n8n e o Google
// simulados. Segredos só por nome: N8N_GRAVACAO_URL, N8N_GRAVACAO_SEGREDO; a
// chave do plano: GRAVACAO_ENVIO ('direto' = padrão; 'n8n' = plano B).
// ============================================================================

export interface ErroBanco {
  code?: string
  message?: string
}

export interface ConfigN8n {
  /** Base dos webhooks: {url}/abrir, {url}/concluir, {url}/parte, {url}/codigo (SESSAO-68) */
  url: string
  segredo: string
}

export type ModoEnvio = 'direto' | 'n8n'

export interface AmbienteGravacao {
  conferirToken: (token: string) => Promise<string | null>
  rpc: (nome: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: ErroBanco | null }>
  /** null = os segredos do n8n ainda não foram postos. */
  n8n: ConfigN8n | null
  modo: ModoEnvio
  /** O fetch (injetável nos testes). */
  buscar?: typeof fetch
  /** A espera entre as tentativas (injetável: os testes não esperam de verdade). */
  esperar?: (ms: number) => Promise<void>
  agoraMs?: () => number
  /** O tempo-limite de cada pedido ao n8n (padrão 8 s; os testes usam menos). */
  tempoLimiteMs?: number
  registro?: (linha: string) => void
}

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, content-range, x-plt-sessao',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export interface Resposta {
  status: number
  corpo: unknown
}

export const MSG_SEM_N8N = 'A gravação das chamadas ainda não foi ligada. Fale com o administrador.'
export const MSG_N8N_FORA = 'Não consegui iniciar a gravação agora. A chamada continua normalmente.'
export const MSG_SEM_LOGIN = 'Entre de novo na plataforma para gravar.'
export const MSG_FALHA = 'Não deu para completar a gravação agora. Tente de novo em instantes.'
export const MSG_EMAIL_NAO_SAIU =
  'A gravação está no Drive da empresa, mas o e-mail com o link não saiu. Avise o administrador.'
/** SESSAO-68: o código de confirmação do e-mail de fora. */
export const MSG_CODIGO_NAO_SAIU = 'Não deu para mandar o código agora. Tente de novo em instantes.'
export const MSG_CODIGO_FORMATO = 'Digite os 6 números do código.'
export const MSG_CHAVE_SEM_SEGREDO =
  'A automação da gravação ainda não foi configurada no servidor. Peça para pôr os dois segredos dela (o endereço e o segredo do n8n) e tente de novo.'
export const MSG_CHAVE_SEM_RESPOSTA =
  'A automação da gravação não respondeu. Confira se o fluxo do n8n está publicado e tente de novo.'
export const VALIDADE_CODIGO_MIN = 10
export const MSG_CONCLUIR_DEPOIS =
  'A gravação subiu, mas não consegui terminar de organizar no Drive agora. Vou tentar de novo.'

/** O envio do Google aceita partes múltiplas de 256 kB (a última pode ser menor). */
export const PARTE_MINIMA = 256 * 1024
/** SESSAO-67 (auditoria): teto de cada parte no plano B (32 × 256 kB = 8 MB). */
export const PARTE_MAXIMA = 32 * PARTE_MINIMA
const TEMPO_LIMITE_N8N_MS = 8000
const TENTATIVAS = 3
const ESPERA_BASE_MS = 500
/** Disjuntor: depois de 3 pedidos seguidos sem resposta do n8n, 60 s sem tentar. */
const DISJUNTOR_FALHAS = 3
const DISJUNTOR_PAUSA_MS = 60_000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ARQUIVO = /^[A-Za-z0-9_-]{10,200}$/
const ORIGEM = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i
/** A sessão de envio só pode ser do Google (nada de mandar o n8n buscar outro endereço). */
const SESSAO_GOOGLE = /^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?[^\s]*upload_id=[^\s&]+/
const idValido = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0
const erro = (status: number, mensagem: string, extra: Record<string, unknown> = {}): Resposta => ({
  status,
  corpo: { erro: mensagem, ...extra },
})

export const sessaoDoGoogle = (s: unknown): s is string => typeof s === 'string' && s.length < 2000 && SESSAO_GOOGLE.test(s)

/**
 * SESSAO-67 (auditoria): o resumo sha-256 (hex) da sessão de envio. O banco
 * guarda o resumo da sessão que o n8n abriu para a gravação; concluir,
 * interromper e cada parte só valem com a MESMA sessão — o navegador não
 * consegue mais apontar o n8n para o arquivo ou a sessão de outra gravação.
 */
export async function resumoDaSessao(sessao: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessao)))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function sessaoDaGravacao(d: { sessao_resumo?: string | null }, sessao: unknown): Promise<boolean> {
  return !!d.sessao_resumo && sessaoDoGoogle(sessao) && (await resumoDaSessao(sessao)) === d.sessao_resumo
}

/** O link do arquivo no Drive (calculado do id — o banco não guarda o link). */
export const linkDoDrive = (id: string) => `https://drive.google.com/file/d/${id}/view`

// ----------------------------------------------------------------------------
// O nome do arquivo: "AAAA-MM-DD HHhMM · <conversa> · <voz|vídeo>.mp4"
// (hora de Natal, UTC−3 o ano todo) e a pasta do mês "AAAA-MM".
// ----------------------------------------------------------------------------
export function limparTitulo(t: string): string {
  const limpo = t
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return (limpo.length > 80 ? `${limpo.slice(0, 79).trimEnd()}…` : limpo) || 'Conversa'
}

export function nomeDoArquivo(iniciadaEm: string, titulo: string, video: boolean, formato: 'mp4' | 'webm') {
  const natal = new Date(Date.parse(iniciadaEm) - 3 * 3600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  const dia = `${natal.getUTCFullYear()}-${p(natal.getUTCMonth() + 1)}-${p(natal.getUTCDate())}`
  const hora = `${p(natal.getUTCHours())}h${p(natal.getUTCMinutes())}`
  return {
    nome: `${dia} ${hora} · ${limparTitulo(titulo)} · ${video ? 'vídeo' : 'voz'}.${formato}`,
    pasta: dia.slice(0, 7),
  }
}

export function mimeDoArquivo(video: boolean, formato: 'mp4' | 'webm') {
  return `${video ? 'video' : 'audio'}/${formato}`
}

// ----------------------------------------------------------------------------
// O n8n: tempo-limite, novas tentativas com espera crescente, disjuntor
// ----------------------------------------------------------------------------
const disjuntor = { falhas: 0, abertoAte: 0 }
/** Só para os testes. */
export function zerarDisjuntor() {
  disjuntor.falhas = 0
  disjuntor.abertoAte = 0
}

type ResultadoN8n = { ok: true; dados: Record<string, unknown> } | { ok: false; motivo: string; status?: number }

async function chamarN8n(
  amb: AmbienteGravacao,
  caminho: 'abrir' | 'concluir' | 'parte' | 'codigo',
  corpo: BodyInit,
  cabecalhos: Record<string, string>,
  tentativas = TENTATIVAS,
): Promise<ResultadoN8n> {
  if (!amb.n8n) return { ok: false, motivo: 'sem_n8n' }
  const agora = amb.agoraMs?.() ?? Date.now()
  if (disjuntor.abertoAte > agora) return { ok: false, motivo: 'disjuntor' }
  const buscar = amb.buscar ?? fetch
  const esperar = amb.esperar ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  let ultimo: ResultadoN8n = { ok: false, motivo: 'sem_resposta' }
  for (let i = 0; i < tentativas; i++) {
    if (i > 0) await esperar(ESPERA_BASE_MS * 2 ** (i - 1))
    try {
      const r = await buscar(`${amb.n8n.url.replace(/\/+$/, '')}/${caminho}`, {
        method: 'POST',
        headers: { 'x-plt-segredo': amb.n8n.segredo, ...cabecalhos },
        body: corpo,
        signal: AbortSignal.timeout(amb.tempoLimiteMs ?? TEMPO_LIMITE_N8N_MS),
      })
      if (r.ok) {
        disjuntor.falhas = 0
        const texto = await r.text()
        let dados: Record<string, unknown> = {}
        try {
          dados = texto ? (JSON.parse(texto) as Record<string, unknown>) : {}
        } catch {
          return { ok: false, motivo: 'resposta_ilegivel', status: r.status }
        }
        return { ok: true, dados }
      }
      ultimo = { ok: false, motivo: `http_${r.status}`, status: r.status }
      // 4xx: o n8n recusou o pedido (segredo, dados) — tentar de novo não resolve
      if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) break
    } catch (e) {
      ultimo = { ok: false, motivo: (e as Error)?.name === 'TimeoutError' ? 'tempo_esgotado' : 'rede' }
    }
  }
  disjuntor.falhas += 1
  if (disjuntor.falhas >= DISJUNTOR_FALHAS) {
    disjuntor.abertoAte = agora + DISJUNTOR_PAUSA_MS
    disjuntor.falhas = 0
  }
  amb.registro?.(`chat-gravacao: n8n ${caminho} falhou (${ultimo.ok ? '' : ultimo.motivo})`)
  return ultimo
}

function erroDoBanco(e: ErroBanco, amb: AmbienteGravacao): Resposta {
  if (e.code === '42501') return erro(403, e.message ?? 'Você não participa desta conversa.')
  if (e.code === '23514') return erro(409, e.message ?? 'Não deu para fazer isso nesta gravação.')
  amb.registro?.(`chat-gravacao: falha no banco ${e.code ?? ''}`)
  return erro(500, MSG_FALHA)
}

interface LinhaIniciada {
  gravacao_id: number
  chamada_id: number
  conversa_id: number
  video: boolean
  destino: string
  externo: boolean
  email_padrao: string
  iniciada_em: string
  titulo: string
  eu_nome: string
}

interface DadosGravacao {
  gravacao_id: number
  chamada_id: number
  video: boolean
  destino: string
  situacao: 'gravando' | 'enviando' | 'concluida' | 'falhou'
  iniciada_em: string
  parou_em: string | null
  drive_arquivo_id: string | null
  sessao_resumo?: string | null
  email_padrao: string
  titulo: string
  gravada_por_nome: string
  participantes: string[]
}

/**
 * SESSAO-68: 6 dígitos ao acaso, SEM viés (o número que passaria do último
 * múltiplo de 1.000.000 é descartado e sorteado de novo).
 */
export function gerarCodigo(
  sortear: (b: Uint32Array<ArrayBuffer>) => Uint32Array<ArrayBuffer> = (b) => crypto.getRandomValues(b),
): string {
  const LIMITE = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000
  const b = new Uint32Array(new ArrayBuffer(4))
  for (;;) {
    const n = sortear(b)[0]
    if (n < LIMITE) return String(n % 1_000_000).padStart(6, '0')
  }
}

/** O resumo que o banco guarda e compara: sha-256 de "chamada:e-mail:código". */
export async function resumoDoCodigo(chamadaId: number, email: string, codigo: string): Promise<string> {
  const texto = `${chamadaId}:${email.trim().toLowerCase()}:${codigo}`
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** O que a tela pode saber do código (NUNCA o código). */
function respostaDoCodigo(d: Record<string, unknown>) {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  return {
    ok: d.ok === true,
    ...(typeof d.motivo === 'string' ? { motivo: d.motivo } : {}),
    ...(typeof d.restam === 'number' ? { restam: d.restam } : {}),
    ...(typeof d.expira_em === 'string' ? { expira_em: d.expira_em } : {}),
    espera_s: num(d.espera_s),
    janela_s: num(d.janela_s) || 30,
  }
}

/** Liga a chave "Gravação": os segredos existem e o n8n responde (< 500 em até 5 s). */
async function conferirChave(sub: string, amb: AmbienteGravacao): Promise<Resposta> {
  if (!amb.n8n) return erro(503, MSG_CHAVE_SEM_SEGREDO)
  const buscar = amb.buscar ?? fetch
  try {
    const r = await buscar(`${amb.n8n.url.replace(/\/+$/, '')}/codigo`, {
      method: 'POST',
      headers: { 'x-plt-segredo': amb.n8n.segredo, 'Content-Type': 'application/json' },
      body: JSON.stringify({ conferir: true }),
      signal: AbortSignal.timeout(amb.tempoLimiteMs ?? 5000),
    })
    if (r.status >= 500) {
      amb.registro?.(`chat-gravacao: conferir a chave — n8n respondeu ${r.status}`)
      return erro(503, MSG_CHAVE_SEM_RESPOSTA)
    }
  } catch (e) {
    amb.registro?.(`chat-gravacao: conferir a chave — n8n sem resposta (${(e as Error)?.name ?? 'rede'})`)
    return erro(503, MSG_CHAVE_SEM_RESPOSTA)
  }
  const res = await amb.rpc('plt_fn_chat_recurso_ligar', { p_auth: sub, p_recurso: 'gravacao' })
  if (res.error) return erroDoBanco(res.error, amb)
  return { status: 200, corpo: { recursos: res.data } }
}

export async function tratarPedido(
  metodo: string,
  url: string,
  cabecalhos: Headers,
  corpoBruto: ArrayBuffer | string,
  amb: AmbienteGravacao,
): Promise<Resposta> {
  if (metodo === 'OPTIONS') return { status: 204, corpo: null }
  if (metodo !== 'POST') return erro(405, 'Use POST.')

  // ---- a pessoa: token conferido localmente
  const token = (cabecalhos.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  const sub = token ? await amb.conferirToken(token).catch(() => null) : null
  if (!sub || !UUID.test(sub)) return erro(401, MSG_SEM_LOGIN)

  // ---- PLANO B: a parte da gravação passa pela função e pelo n8n
  const params = new URL(url).searchParams
  if (params.get('acao') === 'parte') {
    if (!amb.n8n) return erro(503, MSG_SEM_N8N)
    return parte(sub, params, cabecalhos, corpoBruto, amb)
  }

  let corpo: Record<string, unknown>
  try {
    const texto = typeof corpoBruto === 'string' ? corpoBruto : new TextDecoder().decode(corpoBruto)
    corpo = JSON.parse(texto || '{}')
  } catch {
    return erro(400, 'Pedido ilegível.')
  }
  const acao = corpo.acao

  // SESSAO-68: ligar a chave "Gravação" (admin) — antes da conferência do n8n,
  // que é justamente o que ela confere
  if (acao === 'conferir_chave') return conferirChave(sub, amb)
  if (!amb.n8n) return erro(503, MSG_SEM_N8N)

  // SESSAO-68 · o código do e-mail de fora. O código nunca volta na resposta
  // nem vai para registro: o banco guarda só o resumo; o n8n manda o e-mail.
  if (acao === 'codigo_pedir' || acao === 'codigo_conferir') {
    if (!idValido(corpo.chamada_id) || typeof corpo.email !== 'string' || corpo.email.length > 300)
      return erro(400, 'Pedido incompleto.')
    const email = corpo.email.trim().toLowerCase()
    if (acao === 'codigo_conferir') {
      const digitado = typeof corpo.codigo === 'string' ? corpo.codigo.replace(/\s+/g, '') : ''
      if (!/^[0-9]{6}$/.test(digitado)) return erro(400, MSG_CODIGO_FORMATO)
      const res = await amb.rpc('plt_fn_chat_gravacao_codigo_conferir', {
        p_auth: sub,
        p_chamada_id: corpo.chamada_id,
        p_email: email,
        p_resumo: await resumoDoCodigo(corpo.chamada_id, email, digitado),
      })
      if (res.error) return erroDoBanco(res.error, amb)
      return { status: 200, corpo: respostaDoCodigo((res.data ?? {}) as Record<string, unknown>) }
    }
    const codigo = gerarCodigo()
    const res = await amb.rpc('plt_fn_chat_gravacao_codigo_pedir', {
      p_auth: sub,
      p_chamada_id: corpo.chamada_id,
      p_email: email,
      p_resumo: await resumoDoCodigo(corpo.chamada_id, email, codigo),
    })
    if (res.error) return erroDoBanco(res.error, amb)
    const d = (res.data ?? {}) as Record<string, unknown>
    if (d.ok !== true) return { status: 200, corpo: respostaDoCodigo(d) }
    const r = await chamarN8n(
      amb,
      'codigo',
      JSON.stringify({ email, codigo, validade_min: VALIDADE_CODIGO_MIN }),
      { 'Content-Type': 'application/json' },
    )
    // o pedido conta mesmo assim (o banco já gravou): o limite não se fura
    if (!r.ok) return erro(503, MSG_CODIGO_NAO_SAIU, { espera_s: respostaDoCodigo(d).espera_s })
    return { status: 200, corpo: respostaDoCodigo(d) }
  }

  if (acao === 'iniciar') {
    if (!idValido(corpo.chamada_id)) return erro(400, 'Pedido incompleto.')
    const formato = corpo.formato === 'mp4' || corpo.formato === 'webm' ? corpo.formato : null
    if (!formato) return erro(400, 'Este navegador não informou o formato da gravação.')
    const origem = cabecalhos.get('Origin') ?? ''
    if (amb.modo === 'direto' && !ORIGEM.test(origem)) return erro(400, 'Pedido sem a origem do site.')
    const destino = typeof corpo.destino === 'string' ? corpo.destino.slice(0, 300) : null
    // SESSAO-72: a porta nova recebe o que o navegador grava de verdade — vídeo
    // quando alguma câmera está ligada, mesmo numa chamada que começou de voz
    // (sem dizer, vale o tipo da chamada, como antes)
    const res = await amb.rpc('plt_fn_chat_gravacao_iniciar_v2', {
      p_auth: sub,
      p_chamada_id: corpo.chamada_id,
      p_destino: destino,
      p_video: typeof corpo.video === 'boolean' ? corpo.video : null,
    })
    if (res.error) return erroDoBanco(res.error, amb)
    const g = res.data as LinhaIniciada
    const { nome, pasta } = nomeDoArquivo(g.iniciada_em, g.titulo, g.video, formato)
    const mime = mimeDoArquivo(g.video, formato)
    const r = await chamarN8n(
      amb,
      'abrir',
      JSON.stringify({ gravacao_id: g.gravacao_id, nome_arquivo: nome, pasta_mes: pasta, mime, origem: ORIGEM.test(origem) ? origem : null }),
      { 'Content-Type': 'application/json' },
    )
    const sessao = r.ok ? r.dados.sessao : null
    if (!r.ok || !sessaoDoGoogle(sessao)) {
      if (r.ok) amb.registro?.('chat-gravacao: o n8n devolveu uma sessão que não é do Google')
      // ninguém fica vendo "Gravando" de uma gravação que não começou
      await amb.rpc('plt_fn_chat_gravacao_falhar', { p_auth: sub, p_gravacao_id: g.gravacao_id })
      return erro(503, MSG_N8N_FORA)
    }
    // SESSAO-67 (auditoria): a sessão fica ligada a esta gravação (pelo resumo)
    const ligou = await amb.rpc('plt_fn_chat_gravacao_sessao', {
      p_auth: sub,
      p_gravacao_id: g.gravacao_id,
      p_resumo: await resumoDaSessao(sessao),
    })
    if (ligou.error) {
      await amb.rpc('plt_fn_chat_gravacao_falhar', { p_auth: sub, p_gravacao_id: g.gravacao_id })
      return erroDoBanco(ligou.error, amb)
    }
    return { status: 200, corpo: { gravacao: g, sessao, modo: amb.modo, nome_arquivo: nome, mime } }
  }

  if (!idValido(corpo.gravacao_id)) return erro(400, 'Pedido incompleto.')
  const gravacaoId = corpo.gravacao_id

  if (acao === 'parar') {
    const res = await amb.rpc('plt_fn_chat_gravacao_parar', { p_auth: sub, p_gravacao_id: gravacaoId })
    if (res.error) return erroDoBanco(res.error, amb)
    return { status: 200, corpo: { gravacao: res.data } }
  }

  if (acao === 'falhar') {
    const dados = await amb.rpc('plt_fn_chat_gravacao_dados', { p_auth: sub, p_gravacao_id: gravacaoId })
    if (dados.error) return erroDoBanco(dados.error, amb)
    const d = dados.data as DadosGravacao
    const res = await amb.rpc('plt_fn_chat_gravacao_falhar', { p_auth: sub, p_gravacao_id: gravacaoId })
    if (res.error) return erroDoBanco(res.error, amb)
    // o que já subiu não se perde: o n8n fecha o envio com o que chegou e avisa
    // por e-mail que a gravação foi interrompida (o melhor possível, sem segurar).
    // SESSAO-67 (auditoria): só UMA vez (a gravação ainda estava viva) e só com
    // a sessão desta gravação — repetir "falhar" não manda e-mail de novo.
    if ((d.situacao === 'gravando' || d.situacao === 'enviando') && (await sessaoDaGravacao(d, corpo.sessao))) {
      await chamarN8n(amb, 'concluir', JSON.stringify(corpoConcluir(d, corpo, true)), { 'Content-Type': 'application/json' }, 1)
    }
    return { status: 200, corpo: { gravacao: res.data } }
  }

  if (acao === 'concluir') {
    const tamanho = corpo.tamanho
    if (typeof tamanho !== 'number' || !Number.isSafeInteger(tamanho) || tamanho < 0) return erro(400, 'Pedido incompleto.')
    // SESSAO-67 (auditoria): o id do arquivo que o navegador diz ter recebido
    // NÃO vale mais (dava para mandar o id de qualquer arquivo do Drive da
    // empresa e o n8n o compartilhava). Quem acha o arquivo é o n8n, pela
    // sessão de envio — e ela tem de ser a desta gravação.
    if (!sessaoDoGoogle(corpo.sessao)) return erro(400, 'Pedido incompleto.')
    const dados = await amb.rpc('plt_fn_chat_gravacao_dados', { p_auth: sub, p_gravacao_id: gravacaoId })
    if (dados.error) return erroDoBanco(dados.error, amb)
    const d = dados.data as DadosGravacao
    if (d.situacao === 'falhou') return erro(409, 'Esta gravação foi interrompida.')
    if (d.situacao === 'concluida' && d.drive_arquivo_id) {
      return { status: 200, corpo: { gravacao: d, link: linkDoDrive(d.drive_arquivo_id) } }
    }
    if (!(await sessaoDaGravacao(d, corpo.sessao))) return erro(403, 'Esta sessão de envio não é desta gravação.')
    const r = await chamarN8n(amb, 'concluir', JSON.stringify(corpoConcluir(d, corpo, false)), {
      'Content-Type': 'application/json',
    })
    const doN8n = r.ok && typeof r.dados.arquivo_id === 'string' && ARQUIVO.test(r.dados.arquivo_id) ? r.dados.arquivo_id : null
    const arquivo = doN8n
    if (!arquivo) return erro(502, MSG_CONCLUIR_DEPOIS, { tentar_de_novo: true })
    const fim = await amb.rpc('plt_fn_chat_gravacao_concluir', {
      p_auth: sub,
      p_gravacao_id: gravacaoId,
      p_tamanho_bytes: tamanho,
      p_drive_arquivo_id: arquivo,
    })
    if (fim.error) return erroDoBanco(fim.error, amb)
    return {
      status: 200,
      corpo: { gravacao: fim.data, link: linkDoDrive(arquivo), ...(r.ok ? {} : { aviso: MSG_EMAIL_NAO_SAIU }) },
    }
  }

  return erro(400, 'Ação desconhecida.')
}

function corpoConcluir(d: DadosGravacao, corpo: Record<string, unknown>, interrompida: boolean) {
  const duracao =
    typeof corpo.duracao_s === 'number' && Number.isFinite(corpo.duracao_s) && corpo.duracao_s >= 0
      ? Math.round(corpo.duracao_s)
      : d.parou_em
        ? Math.round((Date.parse(d.parou_em) - Date.parse(d.iniciada_em)) / 1000)
        : null
  return {
    gravacao_id: d.gravacao_id,
    interrompida,
    // SESSAO-67 (auditoria): nunca o id vindo do navegador — o n8n acha pela sessão
    arquivo_id: null,
    sessao: sessaoDoGoogle(corpo.sessao) ? corpo.sessao : null,
    tamanho: typeof corpo.tamanho === 'number' ? corpo.tamanho : null,
    // o e-mail padrão vem da plataforma (nada fixo no fluxo do n8n)
    destino: d.destino,
    email_padrao: d.email_padrao,
    compartilhar: d.destino !== d.email_padrao,
    gravada_por: d.gravada_por_nome,
    iniciada_em: d.iniciada_em,
    duracao_s: duracao,
    participantes: d.participantes,
    titulo: d.titulo,
    video: d.video,
  }
}

async function parte(
  sub: string,
  params: URLSearchParams,
  cabecalhos: Headers,
  corpoBruto: ArrayBuffer | string,
  amb: AmbienteGravacao,
): Promise<Resposta> {
  if (amb.modo !== 'n8n') return erro(400, 'O envio pelo servidor não está ligado.')
  const gravacaoId = Number(params.get('gravacao_id'))
  const inicio = Number(params.get('inicio'))
  const totalTexto = params.get('total')
  const total = totalTexto === null || totalTexto === '' ? null : Number(totalTexto)
  const sessao = cabecalhos.get('x-plt-sessao')
  const bytes = typeof corpoBruto === 'string' ? new TextEncoder().encode(corpoBruto) : new Uint8Array(corpoBruto)
  if (!idValido(gravacaoId) || !Number.isSafeInteger(inicio) || inicio < 0 || !sessaoDoGoogle(sessao)) {
    return erro(400, 'Pedido incompleto.')
  }
  if (total !== null && (!Number.isSafeInteger(total) || total !== inicio + bytes.byteLength)) {
    return erro(400, 'O tamanho final não confere.')
  }
  // consulta: "até onde o Google recebeu?" (depois de uma queda)
  const consulta = params.get('consulta') === '1'
  if (consulta && bytes.byteLength !== 0) return erro(400, 'Consulta não leva dados.')
  // as partes do meio são múltiplas de 256 kB (regra do envio do Google)
  if (!consulta && total === null && (bytes.byteLength === 0 || bytes.byteLength % PARTE_MINIMA !== 0)) {
    return erro(400, 'Parte com tamanho fora do padrão.')
  }
  if (bytes.byteLength > PARTE_MAXIMA) return erro(413, 'Parte grande demais.')
  const dados = await amb.rpc('plt_fn_chat_gravacao_dados', { p_auth: sub, p_gravacao_id: gravacaoId })
  if (dados.error) return erroDoBanco(dados.error, amb)
  const d = dados.data as DadosGravacao
  if (d.situacao !== 'gravando' && d.situacao !== 'enviando') return erro(409, 'Esta gravação já terminou.')
  // SESSAO-67 (auditoria): a parte só sobe pela sessão desta gravação
  if (!(await sessaoDaGravacao(d, sessao))) return erro(403, 'Esta sessão de envio não é desta gravação.')
  const fim = inicio + bytes.byteLength - 1
  const faixa = consulta
    ? 'bytes */*'
    : bytes.byteLength === 0
      ? `bytes */${total}`
      : `bytes ${inicio}-${fim}/${total ?? '*'}`
  const r = await chamarN8n(amb, 'parte', bytes, {
    'Content-Type': 'application/octet-stream',
    'x-plt-sessao': sessao,
    'x-plt-faixa': faixa,
  })
  if (!r.ok) return erro(502, 'A parte não subiu agora. Vou tentar de novo.', { tentar_de_novo: true })
  return { status: 200, corpo: r.dados }
}
