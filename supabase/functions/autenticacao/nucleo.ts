// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `autenticacao` — SESSAO-03
//
// A ÚNICA porta do servidor para tudo que mexe com identidade (D-21):
//
//   entrar           → login com nome de usuário OU e-mail + senha
//   criar-usuario    → quem tem a permissão cadastra alguém do time (senha padrão + convite)
//   editar-usuario   → (SESSAO-37) edita o cadastro de quem está abaixo: dados,
//                      cargo e setores (a caneta da Equipe)
//   convite-info     → resolve o token do link de convite (nome + usuário)
//   trocar-senha     → troca obrigatória da senha padrão no primeiro login
//   atualizar-perfil → (SESSAO-13) a própria pessoa troca nome, login, e-mail, fone
//   alterar-senha    → (SESSAO-13) troca de senha do Meu Perfil, com a senha atual
//   pin-definir      → quem tem a permissão define o PIN de alguém do time (único — SESSAO-36)
//   pin-verificar    → o tablet identifica o operador pela matrícula/usuário + PIN
//   pin-identificar  → (SESSAO-36) identifica a pessoa SÓ pelo PIN (sem clicar no nome)
//   tablet-entrar    → (SESSAO-36) a tela de login no modo tablet: o PIN do SETOR
//                      abre a sessão da conta de tablet daquele setor
//   setor-pin-definir→ (SESSAO-36) o admin dá/troca o PIN de entrada de um setor
//   setor-pin-conferir→ (SESSAO-37) confere o PIN de um setor SEM abrir sessão —
//                      quem pode espiar outro setor pelo PIN dele
//   entrar-pin       → (SESSAO-36) no PC: e-mail + PIN para quem nunca criou senha
//                      (cai na troca obrigatória; depois da senha, deixa de valer)
//                      ↪️ SESSAO-38: aceita também o nome de usuário
//   senha-solicitar  → (SESSAO-41) "Esqueci minha senha": registra o pedido e avisa
//                      os administradores — a resposta é SEMPRE a mesma
//   senha-situacao   → (SESSAO-41) o aparelho que pediu já foi liberado? (liberado
//                      ou "não liberado" — nunca diz se o e-mail existe)
//   senha-trocar     → (SESSAO-41) troca a senha com a liberação (2 h, uma vez,
//                      só no aparelho que pediu)
//   espiao-conta     → (SESSAO-75) a conta temporária do modo espião (só o dono)
//   espiao-encerrar  → (SESSAO-75) encerra e apaga um teste do modo espião (só o dono)
//
// SESSAO-38 (D-163): o "entrar" e o "entrar-pin" leem o identificador do mesmo
// jeito (lerIdentificador — sem acento, sem espaço, minúsculo), a senha errada
// passa pela mesma trava do PIN, a conta de tablet não entra por senha, e os
// dois devolvem o nome de usuário de quem entrou (o aparelho lembra).
//
// Tamanhos (SESSAO-37, pedido do dono): PIN de SETOR = exatamente 2 dígitos;
// PIN de PESSOA = 2 a 4 dígitos. A trava de tentativas segue valendo.
//
// Por que Edge Function e não RPC em `public`: função em `public` vira
// endpoint sem ninguém pedir (E-11), e resolver "usuário → e-mail" no
// navegador vazaria e-mails. Aqui o navegador nunca vê nada além do resultado.
//
// A senha padrão NÃO está neste arquivo (regra crítica 4): vive no segredo de
// ambiente PLT_SENHA_PADRAO, definido no painel do Supabase pelo dono.
// ============================================================================
// SESSAO-74: QUEM PODE O QUÊ é do motor do banco (plt_fn_equipe_autorizar): esta
// função nunca mais olha o nível da pessoa. Ela diz quem pede e o que quer; o
// banco responde pelo cargo, pelos ajustes e pelo time de quem pede.
//
// SESSAO-58: o miolo mora aqui, sem Deno e com o banco INJETADO (o Vitest
// prova as respostas com o banco recusando). O index.ts só liga as peças.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Json = Record<string, unknown>

function resposta(status: number, corpo: Json): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

function erro(status: number, mensagem: string): Response {
  return resposta(status, { erro: mensagem })
}

// ----------------------------------------------------------------------------
// PIN: PBKDF2-SHA256 com sal por pessoa. Formato: pbkdf2$iterações$sal$hash
// (WebCrypto puro — nada de dependência extra no runtime do Edge.)
// ----------------------------------------------------------------------------
const PIN_ITERACOES = 100_000

async function derivarPin(pin: string, sal: Uint8Array, iteracoes: number): Promise<Uint8Array> {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: sal.buffer as ArrayBuffer, iterations: iteracoes, hash: 'SHA-256' },
    chave,
    256,
  )
  return new Uint8Array(bits)
}

const paraB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b))
const deB64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0))

async function gerarHashPin(pin: string): Promise<string> {
  const sal = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derivarPin(pin, sal, PIN_ITERACOES)
  return `pbkdf2$${PIN_ITERACOES}$${paraB64(sal)}$${paraB64(hash)}`
}

async function conferirPin(pin: string, guardado: string): Promise<boolean> {
  const partes = guardado.split('$')
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') return false
  const esperado = deB64(partes[3])
  const obtido = await derivarPin(pin, deB64(partes[2]), Number(partes[1]))
  if (esperado.length !== obtido.length) return false
  let diferenca = 0
  for (let i = 0; i < esperado.length; i += 1) diferenca |= esperado[i] ^ obtido[i]
  return diferenca === 0
}

// ----------------------------------------------------------------------------
// SESSAO-58 · O LOGIN HONESTO. Em 29/11 o servidor de dados da Supabase ficou
// ~16 h recusando a chave de serviço (PGRST303 "JWT issued at future"). As
// leituras daqui ignoravam o `error`: "o banco recusou" virava "não achei a
// pessoa" e a tela dizia "Usuário ou senha incorretos." — com a senha certa.
//
// Agora há UMA regra, num ajudante só (`banco`): "não veio linha, sem erro" é
// "não existe"; "veio erro" é o servidor fora — a ação para ali, a resposta é
// 503 com o código `indisponivel` e a frase de instabilidade, e NENHUMA
// tentativa errada é contada (ninguém fica travado por causa de uma queda).
// O erro de verdade vai para o registro da função numa linha só (a ação, onde,
// o código e a mensagem) — nunca a senha, o PIN ou o token.
//
// Compatibilidade: a frase vai no mesmo campo `erro` de sempre (o site antigo
// mostra a frase como erro comum); o `codigo` é o que o site novo lê.
// ----------------------------------------------------------------------------

/** O banco ou o servidor de login não respondeu como devia — não é "não existe". */
export class Indisponivel extends Error {
  readonly onde: string
  readonly codigo: string
  constructor(onde: string, codigo: string, detalhe: string) {
    super(detalhe)
    this.name = 'Indisponivel'
    this.onde = onde
    this.codigo = codigo
  }
}

/** O código que o site novo lê para mostrar o aviso de instabilidade. */
export const CODIGO_INDISPONIVEL = 'indisponivel'

/** As frases do 503 — a de entrar é a do pedido do dono (30/11), palavra por palavra. */
export const FRASE_INSTABILIDADE =
  'O sistema está com instabilidade para entrar. Sua senha não foi recusada — tente de novo em alguns minutos.'
export const FRASE_INSTABILIDADE_PIN =
  'O sistema está com instabilidade. Seu PIN não foi recusado — tente de novo em alguns minutos.'
const FRASE_INSTABILIDADE_CONVITE =
  'O sistema está com instabilidade. O convite não foi recusado — tente de novo em alguns minutos.'
const FRASE_INSTABILIDADE_GERAL =
  'O sistema está com instabilidade agora. Nada foi recusado — tente de novo em alguns minutos.'

function fraseDaQueda(acao: unknown): string {
  switch (acao) {
    case 'pin-verificar':
    case 'pin-identificar':
    case 'setor-pin-conferir':
    case 'tablet-entrar':
      return FRASE_INSTABILIDADE_PIN
    case 'convite-info':
      return FRASE_INSTABILIDADE_CONVITE
    case 'entrar':
    case 'entrar-pin':
    case 'trocar-senha':
    case 'alterar-senha':
    case 'senha-solicitar':
    case 'senha-situacao':
    case 'senha-trocar':
      return FRASE_INSTABILIDADE
    default:
      return FRASE_INSTABILIDADE_GERAL
  }
}

type ErroDoBanco = { code?: string; message?: string; status?: number } | null | undefined
type Resultado<T> = { data: T; error: ErroDoBanco; count?: number | null }

/**
 * O erro do banco é do SERVIDOR (fora do ar, chave recusada, sem resposta) ou
 * da REGRA (único repetido, dado fora do formato, a regra do banco disse não)?
 * Só os da regra seguem para o tratamento de cada ação (ex.: "este nome de
 * usuário já existe"); o resto é queda.
 */
export function ehErroDaRegra(e: ErroDoBanco): boolean {
  const codigo = String(e?.code ?? '')
  return /^(23|22)[0-9A-Z]{3}$/.test(codigo) || codigo === 'P0001'
}

function codigoDe(e: ErroDoBanco): string {
  if (e?.code) return String(e.code)
  if (e?.status) return `http-${e.status}`
  return 'sem-resposta'
}

type ErroDoLogin = { status?: number; name?: string; message?: string } | null | undefined

/** Erro do servidor de login (GoTrue) que é queda, e não "credencial errada". */
function ehQuedaDoLogin(e: ErroDoLogin): boolean {
  if (!e) return false
  const status = Number(e.status ?? 0)
  return !status || status >= 500 || status === 429 || e.name === 'AuthRetryableFetchError'
}

function mensagemDe(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

/** O que a função precisa do mundo — o index.ts entrega; os testes, de mentira. */
export interface Ambiente {
  /** O cliente da Supabase com a chave de serviço (supabase-js). */
  // deno-lint-ignore no-explicit-any
  servidor: any
  urlSupabase: string
  chaveServico: string
  chaveAnon: string
  /** Lê um segredo de ambiente (ex.: PLT_SENHA_PADRAO). */
  segredo: (nome: string) => string | undefined
  /** A rede (padrão: o fetch global). */
  fetch?: typeof fetch
  /** O registro da função (padrão: console.error). */
  registro?: (linha: string) => void
  /** Tempo-limite de cada chamada ao servidor de login (padrão: 10 s). */
  tempoLimiteMs?: number
}

// O corpo abaixo continua no nível de antes (sem recuo a mais) de propósito:
// a diferença com a versão anterior fica só no que mudou.
export function criarAtendimento(amb: Ambiente): (req: Request) => Promise<Response> {
const servidor = amb.servidor
const URL_SUPABASE = amb.urlSupabase
const CHAVE_SERVICO = amb.chaveServico
const CHAVE_ANON = amb.chaveAnon
const rede: typeof fetch = amb.fetch ?? ((u, o) => fetch(u, o))
const registrar = amb.registro ?? ((linha: string) => console.error(linha))
const TEMPO_LIMITE_MS = amb.tempoLimiteMs ?? 10_000

/**
 * O AJUDANTE ÚNICO (SESSAO-58): espera a consulta do supabase-js e devolve o
 * `data`. Com `error`, nada de seguir como se "não houvesse nada": lança
 * `Indisponivel` — a ação para e a porta responde 503. Quem precisa tratar o
 * erro DA REGRA (único repetido…) usa `bancoComRegra` e recebe esse erro de
 * volta; o erro do servidor continua virando 503.
 */
// deno-lint-ignore no-explicit-any
async function banco(onde: string, consulta: PromiseLike<Resultado<any>>): Promise<any> {
  return (await bancoComRegra(onde, consulta, false)).data
}

// deno-lint-ignore no-explicit-any
async function bancoComRegra(
  onde: string,
  // deno-lint-ignore no-explicit-any
  consulta: PromiseLike<Resultado<any>>,
  aceitarRegra = true,
  // deno-lint-ignore no-explicit-any
): Promise<Resultado<any>> {
  // deno-lint-ignore no-explicit-any
  let r: Resultado<any>
  try {
    r = await consulta
  } catch (e) {
    throw new Indisponivel(onde, 'sem-resposta', mensagemDe(e))
  }
  if (r.error && !(aceitarRegra && ehErroDaRegra(r.error))) {
    throw new Indisponivel(onde, codigoDe(r.error), String(r.error.message ?? ''))
  }
  return r
}

/**
 * O irmão do `banco` para o que é só registro (a trilha de atividade, limpar a
 * trava depois do acerto): o erro vai para o registro da função, mas não
 * derruba o gesto que JÁ deu certo.
 */
async function bancoTalvez(acao: string, onde: string, consulta: PromiseLike<{ error: ErroDoBanco }>): Promise<void> {
  try {
    const { error } = await consulta
    if (error) registrarFalha(acao, new Indisponivel(onde, codigoDe(error), String(error.message ?? '')))
  } catch (e) {
    registrarFalha(acao, new Indisponivel(onde, 'sem-resposta', mensagemDe(e)))
  }
}

function registrarFalha(acao: unknown, e: Indisponivel): void {
  // uma linha, sem dado de ninguém: a ação, onde, o código e a mensagem
  registrar(
    `autenticacao: indisponivel ${JSON.stringify({
      acao: String(acao ?? ''),
      onde: e.onde,
      codigo: e.codigo,
      mensagem: e.message.slice(0, 300),
    })}`,
  )
}

/**
 * A tentativa no servidor de login (`/auth/v1/token`). Credencial errada (o 400
 * do Auth) e a recusa do gancho (403, DESATIVADO) voltam como resposta, para a
 * ação decidir; 5xx, 429, sem resposta ou fora do tempo viram `Indisponivel`.
 */
async function tentarSenha(email: string, senha: string): Promise<Response> {
  let r: Response
  try {
    r = await rede(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CHAVE_ANON },
      body: JSON.stringify({ email, password: senha }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    })
  } catch (e) {
    throw new Indisponivel('auth-token', 'sem-resposta', mensagemDe(e))
  }
  if (r.status >= 500 || r.status === 429) {
    const texto = await r.text().catch(() => '')
    throw new Indisponivel('auth-token', `http-${r.status}`, texto.slice(0, 200))
  }
  return r
}

/** As chamadas de administração do login (ler/criar/alterar conta): queda vira 503. */
// deno-lint-ignore no-explicit-any
async function login(onde: string, chamada: PromiseLike<any>): Promise<any> {
  // deno-lint-ignore no-explicit-any
  let r: any
  try {
    r = await chamada
  } catch (e) {
    throw new Indisponivel(onde, 'sem-resposta', mensagemDe(e))
  }
  if (ehQuedaDoLogin(r?.error as ErroDoLogin)) {
    throw new Indisponivel(onde, `auth-${r.error?.status ?? 0}`, String(r.error?.message ?? ''))
  }
  return r
}

// ----------------------------------------------------------------------------
// SESSAO-36 · a BUSCA pelo PIN: um hash determinístico (HMAC-SHA256) com um
// segredo que NASCE NO BANCO (plt_webhooks, marcador pin_chave — o padrão da
// cópia de fotos do Tiny): acha a pessoa/setor pelo PIN digitado num índice,
// sem comparar PBKDF2 contra todo mundo. A CONFERÊNCIA continua pelo PBKDF2.
// ----------------------------------------------------------------------------
let chaveBuscaCache: string | null = null

async function chaveBusca(): Promise<string> {
  if (chaveBuscaCache) return chaveBuscaCache
  const data = await banco(
    'plt_webhooks',
    servidor.from('plt_webhooks').select('segredo').contains('eventos', ['pin_chave']).maybeSingle(),
  )
  if (!data?.segredo) throw new Error('A chave de busca do PIN não está no banco (atualização 95).')
  const segredo: string = data.segredo
  chaveBuscaCache = segredo
  return segredo
}

async function buscaDoPin(pin: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(await chaveBusca()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const assinatura = await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(pin))
  return Array.from(new Uint8Array(assinatura)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// O PIN digitado já está em uso por alguém (pessoa ou setor)?
async function pinJaUsado(busca: string, ignorarUsuario?: string, ignorarSetor?: number): Promise<boolean> {
  const pessoa = await banco(
    'plt_usuarios',
    servidor.from('plt_usuarios').select('id').eq('pin_busca', busca).maybeSingle(),
  )
  if (pessoa && pessoa.id !== ignorarUsuario) return true
  const setor = await banco(
    'plt_setor_pins',
    servidor.from('plt_setor_pins').select('setor_id').eq('pin_busca', busca).maybeSingle(),
  )
  if (setor && Number(setor.setor_id) !== ignorarSetor) return true
  return false
}

// ----------------------------------------------------------------------------
// SESSAO-36 · trava de tentativa e erro (plt_pin_tentativas): 5 erros na
// janela de 15 min bloqueiam por 1 min (e o bloqueio dobra a cada erro a mais,
// até 15 min). A trava vale por ORIGEM: o aparelho (IP) na tela de entrada, a
// sessão do tablet nas ações por PIN, o e-mail no entrar com e-mail + PIN.
// ----------------------------------------------------------------------------
const TRAVA_JANELA_MS = 15 * 60 * 1000
const TRAVA_ERROS = 5

function origemDaChamada(req: Request): string {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  return ip || 'desconhecida'
}

async function travaBloqueada(chave: string): Promise<number> {
  // SESSAO-58: a leitura da trava que falha NÃO é "sem trava" — é queda (503)
  const data = await banco(
    'plt_pin_tentativas',
    servidor.from('plt_pin_tentativas').select('bloqueado_ate').eq('chave', chave).maybeSingle(),
  )
  if (!data?.bloqueado_ate) return 0
  const falta = new Date(data.bloqueado_ate).getTime() - Date.now()
  return falta > 0 ? Math.ceil(falta / 1000) : 0
}

async function travaErrou(chave: string, limite = TRAVA_ERROS): Promise<void> {
  const data = await banco(
    'plt_pin_tentativas',
    servidor.from('plt_pin_tentativas').select('erros, janela_inicio').eq('chave', chave).maybeSingle(),
  )
  const dentroDaJanela =
    data?.janela_inicio && Date.now() - new Date(data.janela_inicio).getTime() < TRAVA_JANELA_MS
  const erros = dentroDaJanela ? Number(data?.erros ?? 0) + 1 : 1
  const bloqueio =
    erros >= limite
      ? new Date(Date.now() + Math.min(60_000 * 2 ** (erros - limite), TRAVA_JANELA_MS)).toISOString()
      : null
  await banco(
    'plt_pin_tentativas',
    servidor.from('plt_pin_tentativas').upsert({
      chave,
      erros,
      janela_inicio: dentroDaJanela ? data?.janela_inicio : new Date().toISOString(),
      bloqueado_ate: bloqueio,
    }),
  )
}

// Limpar a trava depois do ACERTO é só arrumação: se falhar, fica registrado
// e o gesto segue (a contagem velha vence sozinha na janela de 15 min).
async function travaLimpar(chave: string): Promise<void> {
  await bancoTalvez('trava', 'plt_pin_tentativas', servidor.from('plt_pin_tentativas').delete().eq('chave', chave))
}

const TRAVA_TABLET_GERAL = 'tablet:geral'

const TRAVADO = (s: number) =>
  `Muitas tentativas erradas. Espere ${Math.max(1, Math.ceil(s / 60))} minuto(s) e tente de novo.`

function senhaAleatoria(): string {
  return paraB64(crypto.getRandomValues(new Uint8Array(32)))
}

// SESSAO-41 (D-189): a senha da CONTA DE TABLET de um setor é DERIVADA aqui —
// HMAC da chave de serviço (que só esta função tem) com o id da conta. Não fica
// guardada em lugar nenhum, não muda a cada entrada e ninguém a conhece. Antes,
// cada entrada trocava a senha — e o servidor de login derruba as sessões
// abertas quando a senha muda: entrar num tablet tirava os outros do mesmo
// setor ("a sessão do tablet está sempre expirando").
async function senhaDoTablet(authUserId: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(CHAVE_SERVICO),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const assinatura = await crypto.subtle.sign(
    'HMAC',
    chave,
    new TextEncoder().encode(`tablet-sessao-v1:${authUserId}`),
  )
  return paraB64(new Uint8Array(assinatura))
}

async function entrarComSenha(email: string, senha: string): Promise<Response> {
  return await tentarSenha(email, senha)
}

// ----------------------------------------------------------------------------
// Quem está chamando? Traduz o JWT do Authorization para a pessoa da
// plataforma. Devolve null para token inválido, conta sem vínculo ou inativa —
// é assim que "conta sem aprovação não acessa nada" vale também aqui.
// ----------------------------------------------------------------------------
type Pessoa = {
  id: string
  auth_user_id: string
  nome: string
  ativo: boolean
  senha_padrao: boolean
}

async function pessoaDoToken(req: Request): Promise<Pessoa | null> {
  const cabecalho = req.headers.get('Authorization') ?? ''
  const token = cabecalho.replace(/^Bearer\s+/i, '')
  if (!token) return null
  // SESSAO-58: token recusado (401/403) é "sessão inválida"; o servidor de
  // login fora do ar, ou o banco recusando, é queda (503) — nunca "entre de novo".
  const { data, error } = await login('auth-usuario', servidor.auth.getUser(token))
  if (error || !data.user) return null
  const linha = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, auth_user_id, nome, ativo, senha_padrao')
      .eq('auth_user_id', data.user.id)
      .eq('ativo', true)
      .maybeSingle(),
  )
  return (linha as Pessoa | null) ?? null
}

/**
 * SESSAO-74 · a pergunta ao motor: esta pessoa pode fazer isto (com este alvo,
 * este cargo, nestes setores)? A resposta vem pronta, com a frase para a tela.
 */
async function autorizar(
  quem: Pessoa,
  acao: 'cadastrar' | 'editar' | 'pin' | 'pin_setor' | 'espiar_pin',
  extra: { alvo?: string; cargo_id?: number | null; setores?: number[]; gestor_de?: number[]; areas?: string[] | null } = {},
): Promise<string | null> {
  const { data, error } = await servidor.rpc('plt_fn_equipe_autorizar', {
    p_auth: quem.auth_user_id,
    p_acao: acao,
    p_alvo: extra.alvo ?? null,
    p_cargo_id: extra.cargo_id ?? null,
    p_setores: extra.setores ?? [],
    p_gestor_de: extra.gestor_de ?? [],
    p_areas: extra.areas ?? null,
  })
  if (error) throw new Indisponivel('plt_fn_equipe_autorizar', String(error.code ?? ''), error.message)
  const r = data as { pode: boolean; erro: string | null } | null
  return r?.pode ? null : (r?.erro ?? 'Você não tem esta permissão.')
}

// ----------------------------------------------------------------------------
// entrar — nome de usuário OU e-mail + senha (D-21)
// Erro genérico para quem erra: não confirmamos se o usuário existe.
// Pessoa DESATIVADA que acerta a senha ouve que o acesso está desativado
// (D-141, 16/10/2026) — a mesma frase do gancho do token
// (supabase/pendentes/2026-10-16_gancho_do_token.sql): mudar um, mudar o outro.
// ----------------------------------------------------------------------------
const DESATIVADO =
  'Seu acesso à plataforma está desativado. Fale com a liderança para voltar a entrar.'

// ----------------------------------------------------------------------------
// SESSAO-38 (D-163): o que a pessoa digita no campo "Usuário ou e-mail" vira
// a chave de busca. Com "@" é e-mail (só sem espaços nas pontas e minúsculo);
// sem "@" é o nome de usuário — minúsculo, sem acento e sem espaço (o nome de
// usuário nunca tem nenhum dos dois: o banco só aceita a-z, 0-9, ponto, hífen e
// underline), então "João Lucas" acha "joaolucas". O acento sai pelo código do
// caractere (faixa dos acentos combinantes), nunca por escape (E-15/E-84).
// ----------------------------------------------------------------------------
type Identificador = { coluna: 'email' | 'usuario'; valor: string }

function lerIdentificador(bruto: unknown): Identificador {
  const texto = String(bruto ?? '').trim().toLowerCase()
  if (texto.includes('@')) return { coluna: 'email', valor: texto }
  let valor = ''
  for (const c of texto.normalize('NFD')) {
    const codigo = c.charCodeAt(0)
    if (codigo >= 0x300 && codigo <= 0x36f) continue
    if (c === ' ') continue
    valor += c
  }
  return { coluna: 'usuario', valor }
}

async function entrar(corpo: Json): Promise<Response> {
  const { coluna, valor } = lerIdentificador(corpo.identificador)
  const senha = String(corpo.senha ?? '')
  if (!valor || !senha) return erro(400, 'Informe usuário (ou e-mail) e senha.')

  const NEGADO = 'Usuário ou senha incorretos.'
  // SESSAO-41 (D-192): texto fora de qualquer tamanho real nem chega ao banco
  // (o e-mail tem até 254; a senha, até 72 — o limite do servidor de login).
  if (valor.length > 254 || senha.length > 72) return erro(401, NEGADO)

  // SESSAO-38 (D-163): a trava de tentativa e erro (a mesma do PIN) passa a
  // valer também para a senha — pela CHAVE DIGITADA, exista ou não a pessoa:
  // o "muitas tentativas" aparece igual para quem existe e para quem não
  // existe (não entrega quem tem cadastro).
  const trava = `login:${coluna}:${valor}`
  const bloqueado = await travaBloqueada(trava)
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  // SESSAO-58: a busca que FALHA não é "não existe" — o ajudante para aqui
  // com 503 (e nenhuma tentativa errada é contada).
  const linha = await banco(
    'plt_usuarios',
    servidor.from('plt_usuarios').select('id, email, usuario, ativo, conta_tablet').eq(coluna, valor).maybeSingle(),
  )

  // Sem cadastro na plataforma não existe login — mesmo que alguém tenha
  // criado uma conta de auth por fora, ela não entra. A conta de tablet de
  // cada setor (SESSAO-36) só entra pelo PIN do setor — nunca por senha.
  if (!linha || linha.conta_tablet) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }

  // SESSAO-58: o 400 do servidor de login é a senha errada (segue igual);
  // 5xx, sem resposta ou fora do tempo viram 503 lá dentro do tentarSenha.
  const tentativa = await tentarSenha(linha.email, senha)
  if (!tentativa.ok) {
    // Com o gancho do token ligado, o Auth só o chama DEPOIS de conferir a
    // senha: a recusa dele (a frase DESATIVADO) prova que a senha estava certa.
    if (!linha.ativo && (await tentativa.text()).includes(DESATIVADO)) {
      return erro(403, DESATIVADO)
    }
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)
  const sessao = await tentativa.json()

  // Sem o gancho ligado, o Auth ainda abre a sessão de quem está desativado:
  // a senha conferiu, mas a plataforma não entrega a sessão — encerra-a na
  // hora (melhor esforço) e diz o porquê. Quem errou a senha nunca chega aqui.
  if (!linha.ativo) {
    await rede(`${URL_SUPABASE}/auth/v1/logout?scope=local`, {
      method: 'POST',
      headers: { apikey: CHAVE_ANON, Authorization: `Bearer ${sessao.access_token}` },
    }).catch(() => {})
    return erro(403, DESATIVADO)
  }

  // Toda atividade gera registro (SESSAO-13): o login entra na trilha.
  // SESSAO-38: com o caminho usado (usuário ou e-mail) — mede se o nome de
  // usuário pegou, sem guardar o que foi digitado.
  await bancoTalvez(
    'entrar',
    'plt_logs_atividade',
    servidor.from('plt_logs_atividade').insert({ usuario_id: linha.id, acao: 'entrou', contexto: { via: coluna } }),
  )

  // SESSAO-38 (D-163): devolve o nome de usuário de quem ACABOU de provar a
  // senha — o aparelho guarda e a próxima entrada já vem com ele preenchido
  // (quem entrava pelo e-mail passa a ver o próprio usuário).
  return resposta(200, {
    access_token: sessao.access_token,
    refresh_token: sessao.refresh_token,
    usuario: linha.usuario,
  })
}

// ----------------------------------------------------------------------------
// atualizar-perfil — o Meu Perfil (SESSAO-13): a própria pessoa troca nome,
// nome de usuário (o de login, que é também o exibido), e-mail e telefone.
// Usuário/e-mail passam por aqui porque mexem também na conta de auth.
// ----------------------------------------------------------------------------
async function atualizarPerfil(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const nome = String(corpo.nome ?? '').trim()
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const email = String(corpo.email ?? '').trim().toLowerCase()
  const telefone = String(corpo.telefone ?? '').trim() || null

  if (!nome) return erro(400, 'Informe o nome.')
  if (!/^[a-z0-9._-]{3,32}$/.test(usuario))
    return erro(400, 'Nome de usuário: 3 a 32 caracteres, só letras minúsculas, números, ponto, hífen ou underline.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro(400, 'Informe um e-mail válido.')

  const atual = await banco('plt_usuarios', servidor.from('plt_usuarios').select('email').eq('id', quem.id).single())
  const emailMudou = atual !== null && atual.email !== email

  // O e-mail também é o login da conta de auth: muda lá primeiro. Confirmado
  // direto — o convite continua sendo por WhatsApp, sem e-mail automático.
  if (emailMudou) {
    const alterada = await login(
      'auth-alterar',
      servidor.auth.admin.updateUserById(quem.auth_user_id, { email, email_confirm: true }),
    )
    if (alterada.error) {
      const ja = /already|registered|exists/i.test(alterada.error.message)
      return erro(ja ? 409 : 500, ja ? 'Este e-mail já tem conta.' : 'Não consegui trocar o e-mail. Tente de novo.')
    }
  }

  const { error: erroGravar } = await bancoComRegra(
    'plt_usuarios',
    servidor.from('plt_usuarios').update({ nome, usuario, email, telefone }).eq('id', quem.id),
  )

  if (erroGravar) {
    // Desfaz a troca de e-mail no auth para não deixar as duas pontas tortas.
    if (emailMudou && atual) {
      await servidor.auth.admin.updateUserById(quem.auth_user_id, {
        email: atual.email,
        email_confirm: true,
      })
    }
    const m = String(erroGravar.message ?? '')
    if (/usuario_uq/.test(m)) return erro(409, 'Este nome de usuário já existe.')
    if (/email_uq/.test(m)) return erro(409, 'Este e-mail já está cadastrado.')
    return erro(500, 'Não consegui gravar as alterações. Tente de novo.')
  }

  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// alterar-senha — a troca do Meu Perfil: exige a senha ATUAL (diferente da
// troca obrigatória do 1º login). A conferência é um login de verdade.
// ----------------------------------------------------------------------------
async function alterarSenha(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const senhaAtual = String(corpo.senha_atual ?? '')
  const senhaNova = String(corpo.senha_nova ?? '')
  if (!senhaAtual) return erro(400, 'Informe a senha atual.')
  if (senhaNova.length < 8) return erro(400, 'A senha nova precisa de pelo menos 8 caracteres.')
  const senhaPadrao = amb.segredo('PLT_SENHA_PADRAO')
  if (senhaPadrao && senhaNova === senhaPadrao)
    return erro(400, 'A senha nova não pode ser a senha padrão.')

  const linha = await banco('plt_usuarios', servidor.from('plt_usuarios').select('email').eq('id', quem.id).single())
  if (!linha) return erro(401, 'Sessão inválida. Entre de novo.')

  // SESSAO-58: só o 4xx do servidor de login diz "não confere"; a queda é 503.
  const conferencia = await tentarSenha(linha.email, senhaAtual)
  if (!conferencia.ok) return erro(401, 'A senha atual não confere.')

  const alterada = await login('auth-alterar', servidor.auth.admin.updateUserById(quem.auth_user_id, { password: senhaNova }))
  if (alterada.error) return erro(500, 'Não consegui trocar a senha. Tente de novo.')

  // A senha em si nunca vai para log — só o fato de ter sido trocada.
  await bancoTalvez(
    'alterar-senha',
    'plt_logs_atividade',
    servidor.from('plt_logs_atividade').insert({ usuario_id: quem.id, acao: 'senha_alterada' }),
  )

  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// criar-usuario — quem tem a permissão de cadastrar. Nasce com a senha padrão
// (segredo de ambiente), matrícula gerada pelo banco e token de convite para o
// WhatsApp. SESSAO-74: com um CARGO pronto (que quem cadastra pode dar) e, para
// o gestor, só nos setores que ele gere — o motor do banco confere tudo.
// ----------------------------------------------------------------------------
async function criarUsuario(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')
  const senhaPadrao = amb.segredo('PLT_SENHA_PADRAO')
  if (!senhaPadrao)
    return erro(500, 'Segredo PLT_SENHA_PADRAO não configurado no painel do Supabase.')

  const nome = String(corpo.nome ?? '').trim()
  const email = String(corpo.email ?? '').trim().toLowerCase()
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const cpf = String(corpo.cpf ?? '').replace(/\D/g, '')
  const telefone = String(corpo.telefone ?? '').trim() || null
  const cargoId = Number(corpo.cargo_id ?? 0) || null
  const areas = Array.isArray(corpo.areas) ? (corpo.areas as unknown[]).map(String) : null
  const pin = String(corpo.pin ?? '')
  const setores = Array.isArray(corpo.setores)
    ? (corpo.setores as { setor_id: number; gestor?: boolean }[])
    : []

  if (!nome) return erro(400, 'Informe o nome.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro(400, 'Informe um e-mail válido.')
  if (!/^[a-z0-9._-]{3,32}$/.test(usuario))
    return erro(400, 'Nome de usuário: 3 a 32 caracteres, só letras minúsculas, números, ponto, hífen ou underline.')
  if (!/^[0-9]{11}$/.test(cpf)) return erro(400, 'Informe o CPF completo (11 dígitos) — a matrícula depende dele.')
  if (!cargoId) return erro(400, 'Escolha o cargo da pessoa.')
  if (pin && !/^[0-9]{2,4}$/.test(pin)) return erro(400, 'PIN: 2 a 4 dígitos.')
  const negado = await autorizar(quem, 'cadastrar', {
    cargo_id: cargoId,
    setores: setores.map((s) => Number(s.setor_id)),
    gestor_de: setores.filter((s) => s.gestor).map((s) => Number(s.setor_id)),
    areas,
  })
  if (negado) return erro(403, negado)

  // SESSAO-36 (D-146 resposta 2): o PIN do cadastro também é único.
  const buscaDoNovoPin = pin ? await buscaDoPin(pin) : null
  if (buscaDoNovoPin && (await pinJaUsado(buscaDoNovoPin)))
    return erro(409, 'Este PIN já está em uso (por outra pessoa ou por um setor) — escolha outro.')

  // 1 · conta de auth com a senha padrão, e-mail já confirmado (convite é por
  //     WhatsApp — nenhum e-mail automático é enviado)
  const criada = await login(
    'auth-criar',
    servidor.auth.admin.createUser({ email, password: senhaPadrao, email_confirm: true }),
  )
  if (criada.error) {
    const ja = /already|registered|exists/i.test(criada.error.message)
    return erro(ja ? 409 : 500, ja ? 'Este e-mail já tem conta.' : 'Não consegui criar a conta. Tente de novo.')
  }
  const authId = criada.data.user.id

  // 2 · a pessoa na plataforma (a matrícula nasce no banco, pela trigger). O que
  //     ela pode vem do cargo (SESSAO-74); desde a SESSAO-81 não se grava mais
  //     nenhuma coluna antiga de acesso (elas saíram do banco).
  const { data: pessoa, error: erroPessoa } = await servidor
    .from('plt_usuarios')
    .insert({
      auth_user_id: authId,
      nome,
      email,
      usuario,
      cpf,
      telefone,
      cargo_id: cargoId,
      ...(areas && areas.length > 0 ? { areas } : {}),
      pin_hash: pin ? await gerarHashPin(pin) : null,
      pin_busca: buscaDoNovoPin,
    })
    .select('id, matricula, convite_token')
    .single()

  if (erroPessoa || !pessoa) {
    await servidor.auth.admin.deleteUser(authId) // desfaz a conta órfã
    const m = erroPessoa?.message ?? ''
    if (/usuario_uq/.test(m)) return erro(409, 'Este nome de usuário já existe.')
    if (/cpf_uq/.test(m)) return erro(409, 'Este CPF já está cadastrado.')
    if (/email_uq/.test(m)) return erro(409, 'Este e-mail já está cadastrado.')
    return erro(500, 'Não consegui gravar o cadastro. Tente de novo.')
  }

  // 3 · vínculos com os setores (quem age em qualquer setor pode nascer sem nenhum — D-52)
  if (setores.length > 0) {
    const { error: erroVinculo } = await servidor.from('plt_usuario_setores').insert(
      setores.map((s) => ({
        usuario_id: pessoa.id,
        setor_id: Number(s.setor_id),
        lider_do_setor: Boolean(s.gestor),
      })),
    )
    if (erroVinculo) {
      await servidor.from('plt_usuarios').delete().eq('id', pessoa.id)
      await servidor.auth.admin.deleteUser(authId)
      return erro(500, 'Não consegui vincular aos setores. Nada foi gravado — tente de novo.')
    }
  }

  return resposta(201, {
    id: pessoa.id,
    matricula: pessoa.matricula,
    convite_token: pessoa.convite_token,
  })
}

// ----------------------------------------------------------------------------
// SESSAO-37 · editar-usuario — pedido do dono (19/10): a caneta da Equipe
// edita TUDO de uma pessoa já cadastrada — nome, login, e-mail, telefone,
// cargo e setores (com quem é gestor). SESSAO-74: só de quem está abaixo (o motor confere). O e-mail também muda na conta
// de acesso. Os vínculos de setor são trocados pela lista nova. Na trilha vão
// os NOMES dos campos alterados, nunca os valores.
// ----------------------------------------------------------------------------
async function editarUsuario(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')
  const usuarioId = String(corpo.usuario_id ?? '')
  const nome = String(corpo.nome ?? '').trim()
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const email = String(corpo.email ?? '').trim().toLowerCase()
  const telefone = String(corpo.telefone ?? '').trim() || null
  const cargoId = Number(corpo.cargo_id ?? 0) || null
  const areas = Array.isArray(corpo.areas) ? (corpo.areas as unknown[]).map(String) : null
  const setores = Array.isArray(corpo.setores)
    ? (corpo.setores as { setor_id: number; gestor?: boolean }[])
    : []

  if (!usuarioId) return erro(400, 'Diga quem você está editando.')
  if (!nome) return erro(400, 'Informe o nome.')
  if (!/^[a-z0-9._-]{3,32}$/.test(usuario))
    return erro(400, 'Nome de usuário: 3 a 32 caracteres, só letras minúsculas, números, ponto, hífen ou underline.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro(400, 'Informe um e-mail válido.')

  const alvo = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, auth_user_id, nome, usuario, email, telefone, cargo_id, areas, ativo, conta_tablet')
      .eq('id', usuarioId)
      .maybeSingle(),
  )
  if (!alvo) return erro(404, 'Pessoa não encontrada.')
  if (alvo.conta_tablet) return erro(400, 'A conta do tablet de um setor não se edita por aqui.')

  // SESSAO-74: só quem está abaixo; o próprio cargo é de quem está acima; ninguém
  // dá cargo que não pode dar nem faz gestor de setor sem poder; a última pessoa
  // que mexe em permissões não sai — o motor do banco responde por tudo isso.
  const atuais: { setor_id: number; lider_do_setor: boolean }[] | null = await banco(
    'plt_usuario_setores',
    servidor.from('plt_usuario_setores').select('setor_id, lider_do_setor').eq('usuario_id', alvo.id),
  )
  const cargoMudou = cargoId !== null && cargoId !== alvo.cargo_id
  const areasMudaram = areas !== null && [...areas].sort().join() !== [...(alvo.areas ?? [])].sort().join()
  if (alvo.id === quem.id && (cargoMudou || areasMudaram))
    return erro(403, 'O seu cargo é definido por quem está acima de você.')
  const negado = await autorizar(quem, 'editar', {
    alvo: alvo.id,
    cargo_id: cargoMudou ? cargoId : null,
    setores: setores.map((s) => Number(s.setor_id)),
    // só a marca NOVA de gestor precisa de poder (a que já existia fica)
    gestor_de: setores
      .filter((s) => s.gestor && !(atuais ?? []).some((v) => Number(v.setor_id) === Number(s.setor_id) && v.lider_do_setor))
      .map((s) => Number(s.setor_id)),
    areas: areasMudaram ? areas : null,
  })
  if (negado) return erro(403, negado)

  // 1 · o e-mail também é o login da conta de acesso: muda lá primeiro
  const emailMudou = alvo.email !== email
  if (emailMudou && alvo.auth_user_id) {
    const alterada = await login(
      'auth-alterar',
      servidor.auth.admin.updateUserById(alvo.auth_user_id, { email, email_confirm: true }),
    )
    if (alterada.error) {
      const ja = /already|registered|exists/i.test(alterada.error.message)
      return erro(ja ? 409 : 500, ja ? 'Este e-mail já tem conta.' : 'Não consegui trocar o e-mail. Tente de novo.')
    }
  }

  // 2 · o cadastro
  const { error: erroGravar } = await bancoComRegra(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .update({
        nome,
        usuario,
        email,
        telefone,
        ...(cargoMudou ? { cargo_id: cargoId } : {}),
        ...(areasMudaram ? { areas } : {}),
      })
      .eq('id', alvo.id),
  )
  if (erroGravar) {
    if (emailMudou && alvo.auth_user_id) {
      await servidor.auth.admin.updateUserById(alvo.auth_user_id, { email: alvo.email, email_confirm: true })
    }
    const m = String(erroGravar.message ?? '')
    if (/usuario_uq/.test(m)) return erro(409, 'Este nome de usuário já existe.')
    if (/email_uq/.test(m)) return erro(409, 'Este e-mail já está cadastrado.')
    return erro(500, 'Não consegui gravar as alterações. Tente de novo.')
  }

  // 3 · os setores: a lista nova manda (sai quem não está; entra/atualiza o resto)
  const novos = new Map(setores.map((s) => [Number(s.setor_id), Boolean(s.gestor)]))
  const sair = (atuais ?? []).filter((v) => !novos.has(Number(v.setor_id))).map((v) => Number(v.setor_id))
  if (sair.length > 0) {
    const { error: erroSair } = await servidor
      .from('plt_usuario_setores')
      .delete()
      .eq('usuario_id', alvo.id)
      .in('setor_id', sair)
    if (erroSair) return erro(500, 'Não consegui tirar a pessoa dos setores antigos. Tente de novo.')
  }
  if (novos.size > 0) {
    const { error: erroVinculo } = await servidor.from('plt_usuario_setores').upsert(
      [...novos.entries()].map(([setor_id, lider]) => ({
        usuario_id: alvo.id,
        setor_id,
        lider_do_setor: lider,
      })),
      { onConflict: 'usuario_id,setor_id' },
    )
    if (erroVinculo) return erro(500, 'Não consegui gravar os setores. Tente de novo.')
  }

  // 4 · a trilha (os nomes dos campos, nunca os valores)
  const vinculosMudaram =
    sair.length > 0 ||
    [...novos.entries()].some(
      ([id, lider]) => !(atuais ?? []).some((v) => Number(v.setor_id) === id && v.lider_do_setor === lider),
    )
  const campos = [
    alvo.nome !== nome && 'nome',
    alvo.usuario !== usuario && 'usuario',
    emailMudou && 'email',
    (alvo.telefone ?? null) !== telefone && 'telefone',
    cargoMudou && 'cargo',
    areasMudaram && 'areas',
    vinculosMudaram && 'setores',
  ].filter(Boolean)
  await bancoTalvez(
    'editar-usuario',
    'plt_logs_atividade',
    servidor
      .from('plt_logs_atividade')
      .insert({ usuario_id: quem.id, acao: 'usuario_editado', contexto: { usuario_id: alvo.id, campos } }),
  )

  return resposta(200, { ok: true, campos })
}

// ----------------------------------------------------------------------------
// convite-info — o link do WhatsApp abre a tela de boas-vindas com o nome e o
// usuário preenchidos. Token usado ou inexistente não revela nada.
// ----------------------------------------------------------------------------
async function conviteInfo(corpo: Json): Promise<Response> {
  const token = String(corpo.token ?? '').trim()
  if (!/^[0-9a-f-]{36}$/.test(token)) return erro(404, 'Convite não encontrado.')
  // SESSAO-58: a busca que falha é queda (503), não "convite não encontrado"
  const data = await banco(
    'plt_usuarios',
    servidor.from('plt_usuarios').select('nome, usuario, convite_usado_em, ativo').eq('convite_token', token).maybeSingle(),
  )
  if (!data || !data.ativo) return erro(404, 'Convite não encontrado.')
  return resposta(200, {
    nome: data.nome,
    usuario: data.usuario,
    usado: data.convite_usado_em !== null,
  })
}

// ----------------------------------------------------------------------------
// trocar-senha — o passo obrigatório do primeiro acesso (D-21).
// Marca senha_padrao = false e fecha o convite.
// ----------------------------------------------------------------------------
async function trocarSenha(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const nova = String(corpo.senha_nova ?? '')
  if (nova.length < 8) return erro(400, 'A senha nova precisa de pelo menos 8 caracteres.')
  const senhaPadrao = amb.segredo('PLT_SENHA_PADRAO')
  if (senhaPadrao && nova === senhaPadrao)
    return erro(400, 'A senha nova não pode ser a senha padrão.')

  const alterada = await login('auth-alterar', servidor.auth.admin.updateUserById(quem.auth_user_id, { password: nova }))
  if (alterada.error) return erro(500, 'Não consegui trocar a senha. Tente de novo.')

  // SESSAO-58: antes, a falha aqui passava calada — a senha mudava, mas a
  // plataforma seguia pedindo a troca. Agora é 503: tentar de novo com a mesma
  // senha nova conclui (gravar a mesma senha outra vez não muda nada).
  await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .update({ senha_padrao: false, convite_usado_em: new Date().toISOString() })
      .eq('id', quem.id),
  )

  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// pin-definir — SESSAO-74: quem tem a permissão, para quem é do time dele. O PIN nunca é guardado em claro.
// ----------------------------------------------------------------------------
async function pinDefinir(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const usuarioId = String(corpo.usuario_id ?? '')
  const pin = String(corpo.pin ?? '')
  if (!usuarioId) return erro(400, 'Informe de quem é o PIN.')
  if (!/^[0-9]{2,4}$/.test(pin)) return erro(400, 'PIN: 2 a 4 dígitos.')

  const negado = await autorizar(quem, 'pin', { alvo: usuarioId })
  if (negado) return erro(403, negado)

  // SESSAO-36 (D-146 resposta 2): PIN único daqui em diante — não pode já ser
  // de outra pessoa nem de um setor. A busca entra junto com o hash.
  const busca = await buscaDoPin(pin)
  if (await pinJaUsado(busca, usuarioId))
    return erro(409, 'Este PIN já está em uso (por outra pessoa ou por um setor) — escolha outro.')

  const { error: erroPin } = await servidor
    .from('plt_usuarios')
    .update({ pin_hash: await gerarHashPin(pin), pin_busca: busca })
    .eq('id', usuarioId)
  if (erroPin) return erro(500, 'Não consegui gravar o PIN. Tente de novo.')
  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// pin-verificar — o gesto do tablet compartilhado (D-06 / RF-25): a sessão do
// dispositivo pergunta "quem é você?" e a resposta certa identifica o
// OPERADOR para carimbar a ação. Erro genérico, sem revelar quem existe.
// ----------------------------------------------------------------------------
async function pinVerificar(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const identificador = String(corpo.identificador ?? '').trim().toLowerCase()
  const pin = String(corpo.pin ?? '')
  if (!identificador || !pin) return erro(400, 'Informe matrícula (ou usuário) e PIN.')

  const NEGADO = 'Matrícula/usuário ou PIN incorretos.'
  const coluna = /^mdm-/.test(identificador) ? 'matricula' : 'usuario'
  const alvo = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, nome, matricula, pin_hash, ativo')
      .eq(coluna, coluna === 'matricula' ? identificador.toUpperCase() : identificador)
      .maybeSingle(),
  )

  // SESSAO-36: trava de tentativa e erro por sessão (antes não havia nenhuma)
  const trava = `sessao:${quem.id}`
  const bloqueado = await travaBloqueada(trava)
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  if (!alvo || !alvo.ativo || !alvo.pin_hash) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  if (!(await conferirPin(pin, alvo.pin_hash))) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)

  // SESSAO-36: o acerto preenche a busca de quem definiu o PIN antes da regra
  await bancoTalvez(
    'pin-verificar',
    'plt_usuarios',
    servidor.from('plt_usuarios').update({ pin_busca: await buscaDoPin(pin) }).eq('id', alvo.id).is('pin_busca', null),
  )

  return resposta(200, {
    usuario_id: alvo.id,
    nome: alvo.nome,
    matricula: alvo.matricula,
  })
}

// ----------------------------------------------------------------------------
// SESSAO-36 · setor-pin-definir — o admin dá (ou troca) o PIN de entrada do
// tablet de um setor de produção. Nunca em texto puro; a mudança fica na
// trilha (D-40), sem o valor.
// ----------------------------------------------------------------------------
async function setorPinDefinir(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')
  const negado = await autorizar(quem, 'pin_setor')
  if (negado) return erro(403, negado)

  const setorId = Number(corpo.setor_id ?? 0)
  const pin = String(corpo.pin ?? '')
  if (!setorId) return erro(400, 'Diga de qual setor é o PIN.')
  if (!/^[0-9]{2}$/.test(pin)) return erro(400, 'PIN do setor: exatamente 2 dígitos.')

  const setor = await banco(
    'plt_setores',
    servidor.from('plt_setores').select('id, nome, papel_no_fluxo, ativo').eq('id', setorId).maybeSingle(),
  )
  if (!setor || !setor.ativo || setor.papel_no_fluxo !== 'producao')
    return erro(400, 'O PIN de entrada é de setor de produção ativo.')

  const busca = await buscaDoPin(pin)
  if (await pinJaUsado(busca, undefined, setorId))
    return erro(409, 'Este PIN já está em uso (por uma pessoa ou por outro setor) — escolha outro.')

  const { error: erroGravar } = await servidor.from('plt_setor_pins').upsert({
    setor_id: setorId,
    pin_hash: await gerarHashPin(pin),
    pin_busca: busca,
    alterado_por: quem.id,
    alterado_em: new Date().toISOString(),
  })
  if (erroGravar) return erro(500, 'Não consegui gravar o PIN do setor. Tente de novo.')

  await bancoTalvez(
    'setor-pin-definir',
    'plt_logs_atividade',
    servidor
      .from('plt_logs_atividade')
      .insert({ usuario_id: quem.id, acao: 'setor_pin_alterado', contexto: { setor_id: setorId, setor: setor.nome } }),
  )
  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// SESSAO-37 · setor-pin-conferir — confere o PIN de um setor SEM abrir sessão:
// o nível "linha de produção" digita o PIN do setor que quer espiar e, se
// confere, a tela daquele setor abre (só a navegação — os gestos continuam
// gateados no banco). Trava por sessão.
// ----------------------------------------------------------------------------
async function setorPinConferir(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const negado = await autorizar(quem, 'espiar_pin')
  if (negado) return erro(403, negado)

  const pin = String(corpo.pin ?? '')
  if (!/^[0-9]{2}$/.test(pin)) return erro(400, 'PIN do setor: exatamente 2 dígitos.')

  const trava = `sessao:${quem.id}`
  const bloqueado = await travaBloqueada(trava)
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  const NEGADO = 'PIN não confere — é o PIN de entrada do setor que você quer abrir.'
  const busca = await buscaDoPin(pin)
  const linha = await banco(
    'plt_setor_pins',
    servidor.from('plt_setor_pins').select('setor_id, pin_hash').eq('pin_busca', busca).maybeSingle(),
  )
  if (!linha || !(await conferirPin(pin, linha.pin_hash))) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)

  const setor = await banco(
    'plt_setores',
    servidor.from('plt_setores').select('id, nome, codigo, ativo').eq('id', linha.setor_id).maybeSingle(),
  )
  if (!setor || !setor.ativo) return erro(401, NEGADO)

  await bancoTalvez(
    'setor-pin-conferir',
    'plt_logs_atividade',
    servidor
      .from('plt_logs_atividade')
      .insert({ usuario_id: quem.id, acao: 'setor_aberto_por_pin', contexto: { setor_id: setor.id, setor: setor.nome } }),
  )
  return resposta(200, { setor: { id: setor.id, nome: setor.nome, codigo: setor.codigo } })
}

// ----------------------------------------------------------------------------
// SESSAO-36 · tablet-entrar — a tela de login no modo tablet: o PIN DO SETOR
// abre a sessão da CONTA DE TABLET daquele setor (criada sozinha na primeira
// entrada). PIN de pessoa aqui não faz nada (D-146 resposta 3). Sem sessão —
// a trava é pelo aparelho (IP).
// ----------------------------------------------------------------------------
async function tabletEntrar(req: Request, corpo: Json): Promise<Response> {
  const pin = String(corpo.pin ?? '')
  if (!/^[0-9]{2}$/.test(pin)) return erro(400, 'PIN do setor: exatamente 2 dígitos.')

  const trava = `ip:${origemDaChamada(req)}`
  const bloqueado = Math.max(await travaBloqueada(trava), await travaBloqueada(TRAVA_TABLET_GERAL))
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  const NEGADO = 'PIN não encontrado. A entrada do tablet usa o PIN do setor.'
  const busca = await buscaDoPin(pin)
  // SESSAO-58: a busca que falha é queda (503), não "PIN não encontrado"
  const linha = await banco(
    'plt_setor_pins',
    servidor.from('plt_setor_pins').select('setor_id, pin_hash').eq('pin_busca', busca).maybeSingle(),
  )
  if (!linha || !(await conferirPin(pin, linha.pin_hash))) {
    await travaErrou(trava)
    // SESSAO-41 (D-192): a trava do aparelho é pelo endereço de internet, que
    // dá para disfarçar — e o PIN do setor tem 2 dígitos. A trava GERAL conta
    // todos os erros de todos os aparelhos: 30 em 15 min fecham a entrada por
    // PIN de setor por um tempo (os tablets que já estão dentro não caem).
    await travaErrou(TRAVA_TABLET_GERAL, 30)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)

  const setor = await banco(
    'plt_setores',
    servidor.from('plt_setores').select('id, nome, codigo, papel_no_fluxo, ativo').eq('id', linha.setor_id).maybeSingle(),
  )
  if (!setor || !setor.ativo) return erro(401, NEGADO)

  // a conta de tablet do setor (uma por setor; nasce aqui na primeira entrada)
  const usuarioTablet = `tablet-s${setor.id}`
  const emailTablet = `tablet-s${setor.id}@tablet.domoby.local`
  let conta = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, auth_user_id, ativo')
      .eq('usuario', usuarioTablet)
      .eq('conta_tablet', true)
      .maybeSingle(),
  )

  if (!conta) {
    const criada = await login(
      'auth-criar',
      servidor.auth.admin.createUser({ email: emailTablet, password: senhaAleatoria(), email_confirm: true }),
    )
    if (criada.error) return erro(500, 'Não consegui preparar a conta do tablet. Tente de novo.')
    const { data: pessoa, error: erroPessoa } = await servidor
      .from('plt_usuarios')
      .insert({
        auth_user_id: criada.data.user.id,
        nome: `Tablet · ${setor.nome}`,
        email: emailTablet,
        usuario: usuarioTablet,
        // SESSAO-81: a conta de aparelho nasce só com a marca; o banco dá o cargo de tablet
        conta_tablet: true,
        senha_padrao: false,
      })
      .select('id, auth_user_id, ativo')
      .single()
    if (erroPessoa || !pessoa) {
      await servidor.auth.admin.deleteUser(criada.data.user.id)
      return erro(500, 'Não consegui preparar a conta do tablet. Tente de novo.')
    }
    const { error: erroVinculo } = await servidor
      .from('plt_usuario_setores')
      .insert({ usuario_id: pessoa.id, setor_id: setor.id, lider_do_setor: false })
    if (erroVinculo) {
      await servidor.from('plt_usuarios').delete().eq('id', pessoa.id)
      await servidor.auth.admin.deleteUser(criada.data.user.id)
      return erro(500, 'Não consegui preparar a conta do tablet. Tente de novo.')
    }
    conta = pessoa
  }
  if (!conta.ativo) return erro(403, 'A conta do tablet deste setor está desativada. Fale com a liderança.')

  // a sessão (SESSAO-41 · D-189): a senha DERIVADA da conta — a mesma em toda
  // entrada, então cada aparelho ganha a sua sessão e nenhum derruba o outro.
  // Só na 1ª entrada depois desta mudança (ou se a chave de serviço mudar) a
  // senha é gravada — e só ali as sessões antigas daquela conta caem, uma vez.
  const senha = await senhaDoTablet(conta.auth_user_id)
  let tentativa = await entrarComSenha(emailTablet, senha)
  if (!tentativa.ok) {
    const gravada = await login('auth-alterar', servidor.auth.admin.updateUserById(conta.auth_user_id, { password: senha }))
    if (gravada.error) return erro(500, 'Não consegui abrir a sessão do tablet. Tente de novo.')
    tentativa = await entrarComSenha(emailTablet, senha)
  }
  if (!tentativa.ok) return erro(500, 'Não consegui abrir a sessão do tablet. Tente de novo.')
  const sessao = await tentativa.json()

  await bancoTalvez(
    'tablet-entrar',
    'plt_logs_atividade',
    servidor
      .from('plt_logs_atividade')
      .insert({ usuario_id: conta.id, acao: 'tablet_entrou', contexto: { setor_id: setor.id, setor: setor.nome } }),
  )

  return resposta(200, {
    access_token: sessao.access_token,
    refresh_token: sessao.refresh_token,
    setor: { id: setor.id, nome: setor.nome, codigo: setor.codigo },
  })
}

// ----------------------------------------------------------------------------
// SESSAO-41 · "Esqueci minha senha" (D-191): a troca é LIBERADA por um
// administrador (sem e-mail). O aparelho que pede cria um segredo só dele
// (32 bytes aleatórios) e manda junto; o banco guarda só o resumo (SHA-256).
// A liberação vale 2 h, uma troca, e SÓ para o aparelho que tem o segredo.
// As respostas nunca dizem se o e-mail tem cadastro.
// ----------------------------------------------------------------------------
const PEDIDO_ENVIADO =
  'Pedido enviado. Se este e-mail tiver cadastro, a liderança recebe o aviso agora. Quando liberarem, volte aqui NESTE aparelho e toque em "Trocar minha senha" — a liberação vale por 2 horas.'

function lerEmail(bruto: unknown): string | null {
  const email = String(bruto ?? '').trim().toLowerCase()
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null
}

async function resumoDoSegredo(bruto: unknown): Promise<string | null> {
  const segredo = String(bruto ?? '')
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(segredo)) return null
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo))
  return paraB64(new Uint8Array(bytes))
}

async function senhaSolicitar(req: Request, corpo: Json): Promise<Response> {
  const email = lerEmail(corpo.email)
  const resumo = await resumoDoSegredo(corpo.segredo)
  if (!email) return erro(400, 'Confira o e-mail digitado.')
  if (!resumo) return erro(400, 'Atualize a página e tente de novo.')
  // a trava conta CADA pedido (não só erro): 5 por 15 min por aparelho e por
  // e-mail — ninguém enche o sino dos administradores de pedidos
  const travas = [`senha-ip:${origemDaChamada(req)}`, `senha-email:${email}`]
  for (const t of travas) {
    const b = await travaBloqueada(t)
    if (b > 0) return erro(429, TRAVADO(b))
  }
  for (const t of travas) await travaErrou(t)
  const { error } = await servidor.rpc('plt_fn_senha_solicitar', { p_email: email, p_segredo_hash: resumo })
  if (error) {
    console.error('senha-solicitar', error.message)
    return erro(500, 'Não consegui registrar o pedido. Tente de novo.')
  }
  return resposta(200, { ok: true, mensagem: PEDIDO_ENVIADO })
}

async function senhaSituacao(req: Request, corpo: Json): Promise<Response> {
  const email = lerEmail(corpo.email)
  const resumo = await resumoDoSegredo(corpo.segredo)
  if (!email || !resumo) return resposta(200, { situacao: 'nao_liberado' })
  const b = await travaBloqueada(`senha-ip:${origemDaChamada(req)}`)
  if (b > 0) return erro(429, TRAVADO(b))
  const { data, error } = await servidor.rpc('plt_fn_senha_situacao', { p_email: email, p_segredo_hash: resumo })
  if (error) return erro(500, 'Não consegui conferir agora. Tente de novo.')
  return resposta(200, { situacao: data === 'liberado' ? 'liberado' : 'nao_liberado' })
}

async function senhaTrocar(req: Request, corpo: Json): Promise<Response> {
  const email = lerEmail(corpo.email)
  const resumo = await resumoDoSegredo(corpo.segredo)
  const nova = String(corpo.senha_nova ?? '')
  if (nova.length < 8 || nova.length > 72) return erro(400, 'A senha nova precisa ter de 8 a 72 caracteres.')
  const senhaPadrao = amb.segredo('PLT_SENHA_PADRAO')
  if (senhaPadrao && nova === senhaPadrao) return erro(400, 'A senha nova não pode ser a senha padrão.')
  const NAO_LIBERADO = 'A troca não está liberada para este aparelho. Toque em "Solicitar troca".'
  if (!email || !resumo) return erro(403, NAO_LIBERADO)
  const trava = `senha-troca:${origemDaChamada(req)}`
  const b = await travaBloqueada(trava)
  if (b > 0) return erro(429, TRAVADO(b))

  const { data: liberacao, error } = await servidor.rpc('plt_fn_senha_conferir', {
    p_email: email,
    p_segredo_hash: resumo,
  })
  if (error) return erro(500, 'Não consegui trocar a senha. Tente de novo.')
  const conf = liberacao as { pedido_id: number; auth_user_id: string } | null
  if (!conf?.auth_user_id) {
    await travaErrou(trava)
    return erro(403, NAO_LIBERADO)
  }
  const alterada = await login('auth-alterar', servidor.auth.admin.updateUserById(conf.auth_user_id, { password: nova }))
  if (alterada.error) return erro(500, 'Não consegui trocar a senha. Tente de novo.')
  // A senha em si nunca vai para log — só o fato (no banco, com o pedido).
  // SESSAO-58: a senha JÁ mudou; se marcar o pedido como usado falhar, fica no
  // registro da função (a liberação vence sozinha em 2 h).
  await bancoTalvez('senha-trocar', 'plt_fn_senha_usado', servidor.rpc('plt_fn_senha_usado', { p_pedido_id: conf.pedido_id }))
  await travaLimpar(trava)
  return resposta(200, { ok: true })
}

// ----------------------------------------------------------------------------
// SESSAO-36 · pin-identificar — "quem é você?" SÓ pelo PIN (sem clicar no
// nome). Acha pela busca; quem definiu o PIN antes desta sessão (sem a busca
// gravada) é conferido um a um e a busca é preenchida no primeiro acerto.
// PIN repetido de antes da regra (D-146 resposta 2): devolve os nomes para a
// pessoa confirmar o seu, e a duplicata fica registrada na trilha.
// ----------------------------------------------------------------------------
async function pinIdentificar(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')

  const pin = String(corpo.pin ?? '')
  if (!/^[0-9]{2,4}$/.test(pin)) return erro(400, 'PIN: 2 a 4 dígitos.')

  const trava = `sessao:${quem.id}`
  const bloqueado = await travaBloqueada(trava)
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  const NEGADO = 'PIN não encontrado.'
  const busca = await buscaDoPin(pin)
  const encontrados: { id: string; nome: string; matricula: string; foto_caminho: string | null; pin_hash: string }[] = []

  const direto = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, nome, matricula, foto_caminho, pin_hash')
      .eq('pin_busca', busca)
      .eq('ativo', true)
      .eq('conta_tablet', false)
      .maybeSingle(),
  )
  if (direto) encontrados.push(direto)

  // quem definiu o PIN antes da busca existir: confere um a um e preenche
  const antigos = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, nome, matricula, foto_caminho, pin_hash')
      .is('pin_busca', null)
      .not('pin_hash', 'is', null)
      .eq('ativo', true)
      .eq('conta_tablet', false),
  )
  for (const u of antigos ?? []) {
    if (await conferirPin(pin, u.pin_hash)) encontrados.push(u)
  }

  if (encontrados.length === 0) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)

  if (encontrados.length === 1) {
    const u = encontrados[0]
    if (!(await conferirPin(pin, u.pin_hash))) return erro(401, NEGADO)
    // preenche a busca de quem ainda não tinha (o PIN veio de antes da regra)
    await bancoTalvez(
      'pin-identificar',
      'plt_usuarios',
      servidor.from('plt_usuarios').update({ pin_busca: busca }).eq('id', u.id).is('pin_busca', null),
    )
    return resposta(200, {
      usuario_id: u.id,
      nome: u.nome,
      matricula: u.matricula,
      foto_caminho: u.foto_caminho,
    })
  }

  // PIN duplicado histórico: só nesses casos a ação pede confirmar o nome
  await bancoTalvez(
    'pin-identificar',
    'plt_logs_atividade',
    servidor.from('plt_logs_atividade').insert({
      usuario_id: quem.id,
      acao: 'pin_duplicado',
      contexto: { matriculas: encontrados.map((u) => u.matricula) },
    }),
  )
  return resposta(200, {
    duplicado: encontrados.map((u) => ({ usuario_id: u.id, nome: u.nome, matricula: u.matricula, foto_caminho: u.foto_caminho })),
  })
}

// ----------------------------------------------------------------------------
// SESSAO-36 · entrar-pin — no COMPUTADOR: quem tem PIN e nunca criou senha
// entra com e-mail + PIN e cai na troca obrigatória de senha. Depois de criar
// a senha, este caminho deixa de valer (D-146 resposta 11).
// ----------------------------------------------------------------------------
async function entrarPin(_req: Request, corpo: Json): Promise<Response> {
  // SESSAO-38 (D-163): aceita o nome de usuário OU o e-mail (antes só o
  // e-mail). O site antigo manda `email`; o novo manda `identificador`.
  const { coluna, valor } = lerIdentificador(corpo.identificador ?? corpo.email)
  const pin = String(corpo.pin ?? '')
  if (!valor || !/^[0-9]{2,4}$/.test(pin))
    return erro(400, 'Informe o usuário (ou e-mail) e o PIN (2 a 4 dígitos).')

  // A chave do e-mail continua a mesma de antes (`email:`); a do usuário é nova.
  const trava = coluna === 'email' ? `email:${valor}` : `usuario:${valor}`
  const bloqueado = await travaBloqueada(trava)
  if (bloqueado > 0) return erro(429, TRAVADO(bloqueado))

  const NEGADO = 'Usuário (ou e-mail) ou PIN incorretos — ou esta conta já tem senha (entre com ela).'
  const linha = await banco(
    'plt_usuarios',
    servidor
      .from('plt_usuarios')
      .select('id, email, usuario, ativo, senha_padrao, pin_hash, conta_tablet')
      .eq(coluna, valor)
      .maybeSingle(),
  )

  if (!linha || linha.conta_tablet || !linha.pin_hash || !(await conferirPin(pin, linha.pin_hash))) {
    await travaErrou(trava)
    return erro(401, NEGADO)
  }
  await travaLimpar(trava)

  // D-141: pessoa desativada é recusada já no login, com a mensagem clara —
  // só para quem acertou o PIN (quem erra continua no genérico).
  if (!linha.ativo) return erro(403, DESATIVADO)
  // D-146 resposta 11: depois da senha criada, o e-mail + PIN deixa de valer.
  if (!linha.senha_padrao) return erro(401, NEGADO)

  const senhaPadrao = amb.segredo('PLT_SENHA_PADRAO')
  if (!senhaPadrao)
    return erro(500, 'Segredo PLT_SENHA_PADRAO não configurado no painel do Supabase.')

  const tentativa = await tentarSenha(linha.email, senhaPadrao)
  if (!tentativa.ok) return erro(401, NEGADO)
  const sessao = await tentativa.json()

  await bancoTalvez(
    'entrar-pin',
    'plt_logs_atividade',
    servidor.from('plt_logs_atividade').insert({
      usuario_id: linha.id,
      acao: 'entrou',
      contexto: { via: coluna === 'email' ? 'email_pin' : 'usuario_pin' },
    }),
  )

  // a guarda do front leva direto à troca obrigatória (senha_padrao = true)
  return resposta(200, {
    access_token: sessao.access_token,
    refresh_token: sessao.refresh_token,
    usuario: linha.usuario,
  })
}

// ----------------------------------------------------------------------------
// ----------------------------------------------------------------------------
// SESSAO-75 · o modo espião (o mundo à parte). Só o dono.
//   espiao-conta     → cria a conta temporária do teste: o login é gerado e
//                      devolvido UMA vez (usuário e senha); a conta já nasce dentro
//                      do teste e não aparece para quem está fora
//   espiao-encerrar  → encerra e apaga tudo do teste: as linhas marcadas (o banco),
//                      os logins das contas temporárias e os arquivos do teste
// ----------------------------------------------------------------------------
async function donoPode(quem: Pessoa, codigo: string): Promise<boolean> {
  const { data, error } = await servidor.rpc('plt_fn_servidor_pode', { p_auth: quem.auth_user_id, p_codigos: [codigo] })
  if (error) throw new Indisponivel('plt_fn_servidor_pode', String(error.code ?? ''), error.message)
  return Boolean(data)
}

function sorteio(tamanho: number, letras: string): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(tamanho)), (b) => letras[b % letras.length]).join('')
}

async function espiaoConta(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')
  if (!(await donoPode(quem, 'super.convidados'))) return erro(403, 'Só o dono cria conta de teste.')
  const teste = String(corpo.teste ?? '')
  const nome = String(corpo.nome ?? '').trim()
  const cargoId = Number(corpo.cargo_id ?? 0) || null
  const setores = Array.isArray(corpo.setores) ? (corpo.setores as unknown[]).map(Number).filter(Boolean) : []
  if (!/^[0-9a-f-]{36}$/.test(teste)) return erro(400, 'Diga qual teste.')
  if (!nome) return erro(400, 'Dê um nome para a conta de teste.')
  if (!cargoId) return erro(400, 'Escolha o cargo da conta de teste.')
  const usuario = `teste.${sorteio(6, 'abcdefghjkmnpqrstuvwxyz23456789')}`
  const senha = sorteio(14, 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789')
  const criada = await login(
    'auth-criar',
    servidor.auth.admin.createUser({ email: `${usuario}@teste.espiao`, password: senha, email_confirm: true }),
  )
  if (criada.error) return erro(500, 'Não consegui criar o login de teste. Tente de novo.')
  const authId = criada.data.user.id
  const { error } = await servidor.rpc('plt_fn_espiao_conta_registrar', {
    p_auth: authId, p_teste: teste, p_nome: nome, p_usuario: usuario, p_cargo_id: cargoId, p_setores: setores,
  })
  if (error) {
    await servidor.auth.admin.deleteUser(authId) // desfaz o login órfão
    return erro(ehErroDaRegra(error) ? 400 : 500, error.message ?? 'Não consegui gravar a conta de teste.')
  }
  // mostrado UMA vez: nada disso fica guardado em claro
  return resposta(201, { usuario, senha })
}

const ARMARIOS = ['plt-anexos', 'plt-chat', 'plt-imagens', 'plt-sugestoes']

async function espiaoEncerrar(req: Request, corpo: Json): Promise<Response> {
  const quem = await pessoaDoToken(req)
  if (!quem) return erro(401, 'Sessão inválida. Entre de novo.')
  if (!(await donoPode(quem, 'super.espiao'))) return erro(403, 'Só o dono encerra um teste.')
  const teste = String(corpo.teste ?? '')
  if (!/^[0-9a-f-]{36}$/.test(teste)) return erro(400, 'Diga qual teste.')
  const { data, error } = await servidor.rpc('plt_fn_espiao_encerrar', { p_teste: teste, p_quem: quem.id })
  if (error) throw new Indisponivel('plt_fn_espiao_encerrar', String(error.code ?? ''), error.message)
  const r = data as { antes: Record<string, number>; depois: Record<string, number>; logins: string[]; arquivos: string[]; arquivos_das_contas?: string[] }
  // os logins das contas temporárias (o cadastro já saiu no banco)
  for (const id of r.logins ?? []) await servidor.auth.admin.deleteUser(id)
  // os arquivos: os que o banco listou e a pasta do teste (espiao/<id>/) em cada armário
  const caminhos = (r.arquivos ?? []).filter((c) => !c.endsWith('/'))
  for (const armario of ARMARIOS) {
    if (caminhos.length) await servidor.storage.from(armario).remove(caminhos)
    const { data: lista } = await servidor.storage.from(armario).list(`espiao/${teste}`, { limit: 1000 })
    const daPasta = (lista ?? []).map((x: { name: string }) => `espiao/${teste}/${x.name}`)
    if (daPasta.length) await servidor.storage.from(armario).remove(daPasta)
  }
  // tudo o que as contas temporárias mandaram, em qualquer armário ("armário:caminho")
  for (const item of r.arquivos_das_contas ?? []) {
    const i = item.indexOf(':')
    if (i > 0) await servidor.storage.from(item.slice(0, i)).remove([item.slice(i + 1)])
  }
  return resposta(200, { antes: r.antes, depois: r.depois })
}

return async function atender(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return erro(405, 'Só POST.')

  let corpo: Json
  try {
    corpo = await req.json()
  } catch {
    return erro(400, 'Corpo inválido — mande JSON.')
  }

  try {
    switch (corpo.acao) {
      case 'entrar':
        return await entrar(corpo)
      case 'criar-usuario':
        return await criarUsuario(req, corpo)
      case 'editar-usuario':
        return await editarUsuario(req, corpo)
      case 'convite-info':
        return await conviteInfo(corpo)
      case 'trocar-senha':
        return await trocarSenha(req, corpo)
      case 'atualizar-perfil':
        return await atualizarPerfil(req, corpo)
      case 'alterar-senha':
        return await alterarSenha(req, corpo)
      case 'pin-definir':
        return await pinDefinir(req, corpo)
      case 'pin-verificar':
        return await pinVerificar(req, corpo)
      case 'pin-identificar':
        return await pinIdentificar(req, corpo)
      case 'tablet-entrar':
        return await tabletEntrar(req, corpo)
      case 'setor-pin-definir':
        return await setorPinDefinir(req, corpo)
      case 'setor-pin-conferir':
        return await setorPinConferir(req, corpo)
      case 'entrar-pin':
        return await entrarPin(req, corpo)
      case 'senha-solicitar':
        return await senhaSolicitar(req, corpo)
      case 'senha-situacao':
        return await senhaSituacao(req, corpo)
      case 'senha-trocar':
        return await senhaTrocar(req, corpo)
      case 'espiao-conta':
        return await espiaoConta(req, corpo)
      case 'espiao-encerrar':
        return await espiaoEncerrar(req, corpo)
      default:
        return erro(400, 'Ação desconhecida.')
    }
  } catch (excecao) {
    // SESSAO-58: queda do banco ou do servidor de login → 503 honesto (a frase
    // de instabilidade no `erro`, o código no `codigo`), nunca "incorreto".
    if (excecao instanceof Indisponivel) {
      registrarFalha(corpo.acao, excecao)
      return resposta(503, { erro: fraseDaQueda(corpo.acao), codigo: CODIGO_INDISPONIVEL })
    }
    registrar(`autenticacao: erro inesperado ${mensagemDe(excecao)}`)
    return erro(500, 'Erro inesperado. Tente de novo.')
  }
}
}
