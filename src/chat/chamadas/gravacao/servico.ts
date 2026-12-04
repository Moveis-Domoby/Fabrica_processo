import { supabase } from '@/lib/supabase'
import { ouvirCanal, topicoDaPessoa } from '../../canais'
import { mensagemDeErro } from '../../rede'
import type { Transporte } from './envioRetomavel'
import type { Formato } from './regras'

/**
 * Como o navegador fala com a gravação (SESSAO-64): a função do servidor
 * `chat-gravacao` (iniciar/parar/concluir/falhar e, no plano B, as partes), a
 * configuração pelo banco (no clique em "Gravar") e o evento 'gravacao' do
 * canal PESSOAL que já existe (zero canal novo). Injetável: a vitrine troca
 * por um falso que fala entre abas.
 */
export interface ConfigGravacao {
  email_padrao: string
  dominio_empresa: string
  permitir_externo: boolean
  atualizado_em?: string
}

export interface GravacaoIniciada {
  gravacao_id: number
  chamada_id: number
  conversa_id: number
  video: boolean
  destino: string
  externo: boolean
  iniciada_em: string
  titulo: string
  eu_nome: string
}

export interface RespostaIniciar {
  gravacao: GravacaoIniciada
  sessao: string
  modo: 'direto' | 'n8n'
  nome_arquivo: string
  mime: string
  /** Só a vitrine manda: partes menores para ver o envio DURANTE a chamada em poucos segundos. */
  parte_bytes?: number
}

export interface RespostaConcluir {
  link: string
  aviso?: string
}

/** O evento 'gravacao' do canal pessoal (o banco empurra a todos da chamada). */
export interface SinalGravacao {
  acao: 'comecou' | 'parou'
  gravacao_id: number
  chamada_id: number
  conversa_id: number
  por: string
  por_nome: string
  video: boolean
}

/**
 * SESSAO-68 (o dono, 02/12): o código de 6 dígitos que confirma um e-mail de
 * FORA da Domoby. A resposta NUNCA traz o código — só o resultado e o limite
 * (espera_s = quanto falta para pedir outro; janela_s = o tamanho da janela).
 */
export type MotivoCodigo = 'espera' | 'errado' | 'vencido' | 'esgotado' | 'sem_codigo'
export interface RespostaCodigo {
  ok: boolean
  motivo?: MotivoCodigo
  restam?: number
  expira_em?: string
  espera_s: number
  janela_s: number
}

export interface ServicoGravacao {
  config(): Promise<ConfigGravacao>
  /** SESSAO-68: manda o código para o e-mail de fora (pelo n8n). */
  pedirCodigo(p: { chamada_id: number; email: string }): Promise<RespostaCodigo>
  /** SESSAO-68: confere o código digitado (vale só para esta chamada). */
  conferirCodigo(p: { chamada_id: number; email: string; codigo: string }): Promise<RespostaCodigo>
  /** SESSAO-72: `video` = o que o navegador grava de verdade (câmera ligada = vídeo). */
  iniciar(p: { chamada_id: number; destino: string; formato: Formato; video: boolean }): Promise<RespostaIniciar>
  parar(gravacaoId: number): Promise<void>
  concluir(p: {
    gravacao_id: number
    tamanho: number
    duracao_s: number
    arquivo_id: string | null
    sessao: string
  }): Promise<RespostaConcluir>
  falhar(gravacaoId: number, sessao: string | null): Promise<void>
  /** A aba está fechando: avisa sem esperar resposta (pedido que sobrevive ao fechar). */
  falharAoSair(gravacaoId: number, sessao: string | null): void
  /** O caminho das partes (baixa junto com o gravador). */
  transporte(modo: 'direto' | 'n8n', sessao: string, gravacaoId: number): Promise<Transporte>
  ouvir(eu: string, aoSinal: (s: SinalGravacao) => void): () => void
}

const SEM_REDE = 'Sem conexão com a plataforma. Confira a internet e tente de novo.'

export class ErroDaFuncao extends Error {
  status: number
  tentarDeNovo: boolean
  /** SESSAO-68: quanto falta para pedir outro código (quando a função disse). */
  esperaS: number | null
  constructor(mensagem: string, status: number, tentarDeNovo = false, esperaS: number | null = null) {
    super(mensagem)
    this.name = 'ErroDaFuncao'
    this.status = status
    this.tentarDeNovo = tentarDeNovo
    this.esperaS = esperaS
  }
}

/** O pedido à função chat-gravacao (exportado para a chave de Configurações). */
export async function pedirGravacao<T>(corpo: Record<string, unknown>): Promise<T> {
  return pedir<T>(corpo)
}

async function pedir<T>(corpo: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('chat-gravacao', { body: corpo })
  if (error) {
    let mensagem = SEM_REDE
    let status = 0
    let tentar = false
    let espera: number | null = null
    const contexto = (error as { context?: unknown }).context
    if (contexto instanceof Response) {
      status = contexto.status
      try {
        const c = (await contexto.json()) as { erro?: string; tentar_de_novo?: boolean; espera_s?: number }
        if (c.erro) mensagem = c.erro
        tentar = c.tentar_de_novo === true
        if (typeof c.espera_s === 'number') espera = c.espera_s
      } catch {
        /* sem corpo: fica a mensagem de rede */
      }
    }
    throw new ErroDaFuncao(mensagem, status, tentar || status === 0, espera)
  }
  return data as T
}

// O token mais novo, para o pedido que sai com a aba fechando (não dá para esperar)
let tokenAtual: string | null = null
let ouvindoLogin = false
export async function token(): Promise<string | null> {
  if (!ouvindoLogin) {
    ouvindoLogin = true
    supabase.auth.onAuthStateChange((_e, s) => {
      tokenAtual = s?.access_token ?? null
    })
  }
  const { data } = await supabase.auth.getSession()
  tokenAtual = data.session?.access_token ?? tokenAtual
  return tokenAtual
}

export const URL_FUNCAO = `${import.meta.env.VITE_SUPABASE_URL as string}/functions/v1/chat-gravacao`
export const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const servicoReal: ServicoGravacao = {
  config: async () => {
    const { data, error } = await supabase.rpc('plt_fn_chat_gravacao_config')
    if (error) throw new Error(error.message ? mensagemDeErro(error.message) : SEM_REDE)
    return data as ConfigGravacao
  },
  pedirCodigo: (p) => pedir<RespostaCodigo>({ acao: 'codigo_pedir', ...p }),
  conferirCodigo: (p) => pedir<RespostaCodigo>({ acao: 'codigo_conferir', ...p }),
  iniciar: async (p) => {
    void token()
    return pedir<RespostaIniciar>({ acao: 'iniciar', ...p })
  },
  parar: async (gravacaoId) => {
    await pedir({ acao: 'parar', gravacao_id: gravacaoId })
  },
  concluir: (p) => pedir<RespostaConcluir>({ acao: 'concluir', ...p }),
  falhar: async (gravacaoId, sessao) => {
    await pedir({ acao: 'falhar', gravacao_id: gravacaoId, sessao })
  },
  falharAoSair: (gravacaoId, sessao) => {
    try {
      void fetch(URL_FUNCAO, {
        method: 'POST',
        keepalive: true,
        headers: {
          Authorization: `Bearer ${tokenAtual ?? ''}`,
          apikey: CHAVE_PUBLICA,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ acao: 'falhar', gravacao_id: gravacaoId, sessao }),
      }).catch(() => undefined)
    } catch {
      /* a aba já está fechando: nada a fazer */
    }
  },
  transporte: async (modo, sessao, gravacaoId) =>
    (await import('./transportes')).criarTransporte(modo, sessao, gravacaoId, token),
  ouvir: (eu, aoSinal) =>
    ouvirCanal(topicoDaPessoa(eu), (evento, dados) => {
      if (evento !== 'gravacao') return
      aoSinal({
        ...(dados as unknown as SinalGravacao),
        gravacao_id: Number(dados.gravacao_id),
        chamada_id: Number(dados.chamada_id),
        conversa_id: Number(dados.conversa_id),
      })
    }),
}

// A vitrine troca o serviço (o banco e a função falsos entre abas)
let atual: ServicoGravacao = servicoReal
export const servicoGravacao = () => atual
export function trocarServicoGravacao(s: ServicoGravacao) {
  atual = s
}

/** As gravações de uma conversa (para a JUNÇÃO mostrar): por cursor, só no clique. */
export interface LinhaGravacao {
  gravacao_id: number
  chamada_id: number
  video: boolean
  situacao: 'gravando' | 'enviando' | 'concluida' | 'falhou'
  gravada_por: string
  gravada_nome: string
  iniciada_em: string
  parou_em: string | null
  duracao_s: number | null
  tamanho_bytes: number | null
  link: string | null
  destino: string | null
}

export async function lerGravacoesDaConversa(conversaId: number, antesId: number | null = null) {
  const { data, error } = await supabase.rpc('plt_fn_chat_gravacoes', {
    p_conversa_id: conversaId,
    p_antes_id: antesId,
    p_limite: 30,
  })
  if (error) throw new Error(mensagemDeErro(error.message))
  return (data ?? []) as LinhaGravacao[]
}

export async function salvarConfigGravacao(emailPadrao: string, permitirExterno: boolean) {
  const { data, error } = await supabase.rpc('plt_fn_chat_gravacao_config_salvar', {
    p_email_padrao: emailPadrao,
    p_permitir_externo: permitirExterno,
  })
  if (error) throw new Error(mensagemDeErro(error.message))
  return data as ConfigGravacao
}
