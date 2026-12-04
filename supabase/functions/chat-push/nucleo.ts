// ============================================================================
// chat-push — a regra (SESSAO-66, P18). Testada no Vitest com um serviço de
// push simulado (src/chat/notificacoes/push.servidor.test.ts).
//
//   GET  …/chat-push            → { publica } (a chave pública VAPID: o
//                                  navegador precisa dela para assinar; não é
//                                  segredo)
//   POST …/chat-push            → chamado SÓ pelo banco (pg_net), com o
//        X-Segredo: {mensagem_id} ou {chamada_id, evento: tocando|fim}
//   POST …/chat-push {acao:'conferir'} com o login de um ADMINISTRADOR
//        (SESSAO-68): confere que as três chaves VAPID existem e assinam;
//        só então liga a chave "Avisos com o sistema fechado" no banco.
//
// Quem recebe sai do banco (a regra mora lá: autor não, silenciada não,
// menção fura, conta do tablet não). Aqui: o texto do aviso, cifrar para
// cada aparelho, enviar, e devolver ao banco as que deram certo e as mortas
// (404/410 — saem da tabela).
// ============================================================================
import { cabecalhoVapid, montarPedido } from './webpush.ts'
import type { EnvioPush } from './webpush.ts'

/** SESSAO-67 (auditoria): quantos envios ao serviço de push correm ao mesmo tempo. */
export const LOTE_ENVIOS = 20

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

/**
 * Revisão r1: só os serviços de push dos navegadores — o banco já recusa outro
 * endereço; aqui é a segunda trava (a função nunca faz POST para qualquer lugar).
 */
export function servicoDePushConhecido(endpoint: string): boolean {
  try {
    const u = new URL(endpoint)
    if (u.protocol !== 'https:') return false
    return (
      u.hostname === 'fcm.googleapis.com' ||
      /(^|\.)push\.services\.mozilla\.com$/.test(u.hostname) ||
      /(^|\.)push\.apple\.com$/.test(u.hostname) ||
      /(^|\.)notify\.windows\.com$/.test(u.hostname)
    )
  } catch {
    return false
  }
}

export interface AmbientePush {
  vapid: { publica: string; privada: string; contato: string } | null
  rpc: (nome: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>
  enviar: (url: string, init: RequestInit) => Promise<{ status: number }>
  /** o endereço público das fotos (plt-imagens) */
  urlFoto: (caminho: string | null | undefined) => string | null
  registro: (linha: string) => void
  /** SESSAO-68: confere o login localmente; devolve o `sub` ou null. */
  conferirToken?: (token: string) => Promise<string | null>
}

export const MSG_SEM_CHAVES_AVISOS =
  'As chaves dos avisos com o sistema fechado ainda não foram criadas. Veja o passo a passo com quem cuida do sistema.'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * SESSAO-68 — ligar a chave "Avisos com o sistema fechado": só um
 * administrador logado; as chaves VAPID existem E assinam de verdade (monta o
 * cabeçalho de um envio de teste, sem enviar nada); então o banco liga.
 */
async function conferirChave(cabecalhos: Headers, ambiente: AmbientePush): Promise<{ status: number; corpo: unknown }> {
  const token = (cabecalhos.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const sub = token && ambiente.conferirToken ? await ambiente.conferirToken(token).catch(() => null) : null
  if (!sub || !UUID.test(sub)) return { status: 401, corpo: { erro: 'Entre de novo na plataforma para mudar esta chave.' } }
  if (!ambiente.vapid) return { status: 503, corpo: { erro: MSG_SEM_CHAVES_AVISOS } }
  try {
    await cabecalhoVapid('https://fcm.googleapis.com/fcm/send/conferir', ambiente.vapid)
  } catch {
    return { status: 503, corpo: { erro: 'As chaves dos avisos com o sistema fechado estão em formato errado. Gere o par de novo (passo a passo com quem cuida do sistema).' } }
  }
  const res = await ambiente.rpc('plt_fn_chat_recurso_ligar', { p_auth: sub, p_recurso: 'avisos' })
  if (res.error) {
    const negado = /administrador/i.test(res.error.message)
    if (!negado) ambiente.registro(`chat-push: não deu para ligar a chave — ${res.error.message}`)
    return {
      status: negado ? 403 : 500,
      corpo: { erro: negado ? 'Só o administrador liga as chaves do chat.' : 'Não deu para ligar agora. Tente de novo em instantes.' },
    }
  }
  return { status: 200, corpo: { recursos: res.data } }
}

interface Assinatura {
  id: number
  endpoint: string
  p256dh: string
  auth: string
}
interface Destino {
  usuario_id: string
  assinaturas: Assinatura[] | null
  menciona?: boolean
  nao_lidas?: number
  resposta?: string
}

type PreviaDados = Record<string, unknown> | null

function duracaoCurta(s: number): string {
  const t = Math.round(s)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

/** O texto do aviso, pelo tipo (o mesmo vocabulário da lista de conversas). */
export function previaDoAviso(tipo: string, texto: string | null, d: PreviaDados): string {
  const dados = d ?? {}
  const legenda = texto?.trim() ? ` ${texto.trim()}` : ''
  switch (tipo) {
    case 'anexo':
      if (dados.imagem) return `📷 Foto${legenda}`
      if (dados.video) return `🎥 Vídeo${legenda}`
      return `📄 ${(dados.nome as string) || 'Arquivo'}${legenda}`
    case 'audio':
      return `🎤 Áudio${typeof dados.duracao_s === 'number' ? ` ${duracaoCurta(dados.duracao_s)}` : ''}`
    case 'figurinha':
      return 'Figurinha'
    case 'enquete':
      return `📊 Enquete: ${texto ?? ''}`.trim()
    case 'mencao':
      return `📌 ${texto ?? ''}`.trim()
    // SESSAO-70: o contato (o da plataforma traz o nome na prévia; o de fora é o texto) e o evento
    case 'contato':
      return `👤 Contato: ${(dados.nome as string) || texto || ''}`.trim()
    case 'evento':
      return dados.situacao === 'cancelado' ? `📅 Evento cancelado: ${texto ?? ''}`.trim() : `📅 Evento: ${texto ?? ''}`.trim()
    default:
      // a formatação do WhatsApp (*negrito* _itálico_ ~tachado~ ```código```) sai crua no aviso
      return (texto ?? '').replace(/```/g, '').replace(/(^|\s)[*_~]([^*_~\n]+)[*_~](?=\s|$)/g, '$1$2').trim()
  }
}

/** O conteúdo que o service worker recebe (ele monta o aviso com isto). */
export interface ConteudoPush {
  tipo: 'mensagem' | 'chamada' | 'chamada_fim'
  titulo: string
  corpo: string
  icone: string | null
  etiqueta: string
  url: string
  conversa_id: number
  chamada_id?: number
  video?: boolean
  perdida?: boolean
}

function conteudoDaMensagem(r: Record<string, unknown>, d: Destino, ambiente: AmbientePush): ConteudoPush {
  const tipoConversa = r.tipo_conversa as string
  const autor = (r.autor_nome as string) || 'Alguém'
  const previa = previaDoAviso(r.tipo as string, r.previa as string | null, r.previa_dados as PreviaDados)
  const particular = tipoConversa === 'particular'
  const titulo = particular ? autor : `${(r.nome_conversa as string) || 'Conversa'}`
  const quantas = d.nao_lidas ?? 0
  const corpoBase = particular ? previa : `${autor}: ${previa}`
  const corpo = `${d.menciona ? 'Mencionou você · ' : ''}${corpoBase}${quantas > 1 ? ` (+${quantas - 1})` : ''}`
  return {
    tipo: 'mensagem',
    titulo: titulo.slice(0, 80),
    corpo: corpo.slice(0, 180),
    icone: ambiente.urlFoto(r.autor_foto as string | null),
    etiqueta: `c-${r.conversa_id}`,
    url: `/inicio/chat?c=${r.conversa_id}`,
    conversa_id: Number(r.conversa_id),
  }
}

function conteudoDaChamada(r: Record<string, unknown>, d: Destino, evento: string, ambiente: AmbientePush): ConteudoPush {
  const video = r.video === true
  const quem = (r.quem_nome as string) || 'Alguém'
  const particular = r.tipo_conversa === 'particular'
  const onde = particular ? '' : ` · ${(r.nome_conversa as string) || 'grupo'}`
  const base = {
    icone: ambiente.urlFoto(r.quem_foto as string | null),
    etiqueta: `chamada-${r.chamada_id}`,
    // o app abre na conversa; o service worker acrescenta &acao=atender|recusar
    url: `/inicio/chat?c=${r.conversa_id}&chamada=${r.chamada_id}&video=${video ? 1 : 0}&tc=${encodeURIComponent(String(r.tipo_conversa ?? ''))}&nome=${encodeURIComponent(`${quem}${onde}`.slice(0, 60))}`,
    conversa_id: Number(r.conversa_id),
    chamada_id: Number(r.chamada_id),
    video,
  }
  if (evento === 'tocando') {
    return { ...base, tipo: 'chamada', titulo: `${quem}${onde}`, corpo: video ? '📹 Chamada de vídeo chegando' : '📞 Chamada de voz chegando' }
  }
  const perdida = d.resposta === 'perdeu' || d.resposta === 'tocando'
  return {
    ...base,
    tipo: 'chamada_fim',
    perdida,
    titulo: `${quem}${onde}`,
    corpo: perdida ? (video ? '📹 Chamada de vídeo perdida' : '📞 Chamada perdida') : 'Chamada encerrada',
  }
}

export async function tratarPedido(
  metodo: string,
  cabecalhos: Headers,
  corpo: string,
  ambiente: AmbientePush,
): Promise<{ status: number; corpo: unknown }> {
  if (metodo === 'OPTIONS') return { status: 204, corpo: null }
  if (metodo === 'GET') {
    if (!ambiente.vapid) return { status: 503, corpo: { erro: 'Os avisos com o sistema fechado ainda não foram ligados.' } }
    return { status: 200, corpo: { publica: ambiente.vapid.publica } }
  }
  if (metodo !== 'POST') return { status: 405, corpo: { erro: 'Método não aceito.' } }
  const segredo = cabecalhos.get('x-segredo') ?? ''
  if (!segredo && /"acao"\s*:\s*"conferir"/.test(corpo)) return conferirChave(cabecalhos, ambiente)
  if (!segredo) return { status: 401, corpo: { erro: 'Sem segredo.' } }
  if (!ambiente.vapid) return { status: 503, corpo: { erro: 'Chaves do push não configuradas.' } }

  let pedido: { mensagem_id?: unknown; chamada_id?: unknown; evento?: unknown }
  try {
    pedido = JSON.parse(corpo || '{}')
  } catch {
    return { status: 400, corpo: { erro: 'Corpo inválido.' } }
  }

  let res: { data: unknown; error: { message: string } | null }
  let montar: (d: Destino) => { conteudo: ConteudoPush; ttl: number; urgencia: 'high' | 'normal'; topico?: string }
  if (typeof pedido.mensagem_id === 'number') {
    res = await ambiente.rpc('plt_fn_chat_push_mensagem', { p_segredo: segredo, p_mensagem_id: pedido.mensagem_id })
    const r = (res.data ?? {}) as Record<string, unknown>
    montar = (d) => ({
      conteudo: conteudoDaMensagem(r, d, ambiente),
      ttl: 24 * 3600,
      urgencia: d.menciona ? 'high' : 'normal',
      topico: `c${r.conversa_id}`,
    })
  } else if (typeof pedido.chamada_id === 'number' && (pedido.evento === 'tocando' || pedido.evento === 'fim')) {
    const evento = pedido.evento
    res = await ambiente.rpc('plt_fn_chat_push_chamada', { p_segredo: segredo, p_chamada_id: pedido.chamada_id, p_evento: evento })
    const r = (res.data ?? {}) as Record<string, unknown>
    montar = (d) => ({
      conteudo: conteudoDaChamada(r, d, evento, ambiente),
      // tocando: não adianta chegar depois de 45 s; o fim pode esperar um pouco
      ttl: evento === 'tocando' ? 45 : 3600,
      urgencia: evento === 'tocando' ? 'high' : 'normal',
      topico: `ch${r.chamada_id}`,
    })
  } else {
    return { status: 400, corpo: { erro: 'Pedido desconhecido.' } }
  }
  if (res.error) {
    const negado = /Segredo do push/.test(res.error.message)
    if (!negado) ambiente.registro(`chat-push: banco recusou — ${res.error.message}`)
    return { status: negado ? 401 : 500, corpo: { erro: negado ? 'Segredo não confere.' : 'Falha ao ler os destinos.' } }
  }

  const destinos = (((res.data ?? {}) as Record<string, unknown>).destinos ?? []) as Destino[]
  const ok: number[] = []
  const mortas: number[] = []
  let falhas = 0
  // SESSAO-67 (auditoria): no máximo LOTE envios ao mesmo tempo (o canal
  // "Avisos gerais" junta a empresa toda × até 10 aparelhos por pessoa)
  const tarefas: Array<() => Promise<void>> = []
  for (const d of destinos) {
    const m = montar(d)
    for (const a of d.assinaturas ?? []) {
      tarefas.push(
        async () => {
          if (!servicoDePushConhecido(a.endpoint)) {
            mortas.push(a.id)
            return
          }
          const envio: EnvioPush = { endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, conteudo: m.conteudo, ttl: m.ttl, urgencia: m.urgencia, topico: m.topico }
          try {
            const { url, init } = await montarPedido(envio, ambiente.vapid!)
            const r = await ambiente.enviar(url, init)
            if (r.status >= 200 && r.status < 300) ok.push(a.id)
            else if (r.status === 404 || r.status === 410) mortas.push(a.id)
            else {
              falhas++
              ambiente.registro(`chat-push: serviço de push respondeu ${r.status} (assinatura ${a.id})`)
            }
          } catch (e) {
            falhas++
            // só o nome do erro: a mensagem do Deno costuma trazer o endereço inteiro do aparelho
            ambiente.registro(`chat-push: não deu para enviar à assinatura ${a.id} — ${(e as Error)?.name ?? 'erro'}`)
          }
        },
      )
    }
  }
  for (let i = 0; i < tarefas.length; i += LOTE_ENVIOS) {
    await Promise.all(tarefas.slice(i, i + LOTE_ENVIOS).map((t) => t()))
  }
  if (ok.length || mortas.length) {
    const fim = await ambiente.rpc('plt_fn_chat_push_resultado', { p_segredo: segredo, p_ok: ok, p_mortas: mortas })
    if (fim.error) ambiente.registro(`chat-push: não deu para gravar o resultado — ${fim.error.message}`)
  }
  return { status: 200, corpo: { enviados: ok.length, mortas: mortas.length, falhas } }
}
