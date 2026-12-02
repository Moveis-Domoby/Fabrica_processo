// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { b64url, cabecalhoVapid, cifrar, deB64url, montarPedido } from '../../../supabase/functions/chat-push/webpush.ts'
import { previaDoAviso, servicoDePushConhecido, tratarPedido } from '../../../supabase/functions/chat-push/nucleo.ts'
import type { AmbientePush, ConteudoPush } from '../../../supabase/functions/chat-push/nucleo.ts'

/**
 * SESSAO-66 — a função do servidor `chat-push` sem Deno, contra um SERVIÇO DE
 * PUSH SIMULADO que faz o que o do navegador faz: confere a assinatura VAPID
 * com a chave pública e decifra o conteúdo com a chave do "navegador" (RFC
 * 8291). Todas as chaves são geradas aqui, na hora (nenhuma de conta real).
 */
type Bytes = Uint8Array<ArrayBuffer>
const enc = new TextEncoder()
const dec = new TextDecoder()

async function parVapid() {
  const par = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const publica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey))
  const jwk = await crypto.subtle.exportKey('jwk', par.privateKey)
  return { publica: b64url(publica), privada: jwk.d!, contato: 'contato@exemplo.com', chave: par.publicKey }
}

/** O "navegador": um par ECDH + o segredo de 16 bytes. */
async function navegador() {
  const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const publica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))
  return { par, p256dh: b64url(publica), auth: b64url(auth), publica, segredo: auth }
}

async function hkdf(sal: Bytes, ikm: Bytes, info: Bytes, n: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8))
}
const juntar = (...p: Bytes[]) => {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0))
  let i = 0
  for (const x of p) {
    o.set(x, i)
    i += x.length
  }
  return o
}

/** O lado do navegador: decifra o corpo aes128gcm (o que o Chrome faz ao receber). */
async function decifrar(corpo: Bytes, nav: Awaited<ReturnType<typeof navegador>>) {
  const sal = corpo.slice(0, 16)
  const rs = new DataView(corpo.buffer, corpo.byteOffset + 16, 4).getUint32(0)
  const idlen = corpo[20]
  const asPublica = corpo.slice(21, 21 + idlen)
  const cifrado = corpo.slice(21 + idlen)
  const chaveAs = await crypto.subtle.importKey('raw', asPublica, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveAs }, nav.par.privateKey, 256))
  const ikm = await hkdf(nav.segredo, ecdh, juntar(enc.encode('WebPush: info\0'), nav.publica, asPublica), 32)
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt'])
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, k, cifrado))
  expect(claro[claro.length - 1]).toBe(2) // delimitador do último registro
  return { rs, texto: dec.decode(claro.slice(0, -1)) }
}

/** Confere o "vapid t=…, k=…" como o serviço de push confere. */
async function conferirVapid(cab: string, chave: CryptoKey, publica: string, endpoint: string) {
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(cab)
  expect(m).not.toBeNull()
  expect(m![2]).toBe(publica)
  const [h, c, s] = m![1].split('.')
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, chave, deB64url(s), enc.encode(`${h}.${c}`))
  const corpo = JSON.parse(dec.decode(deB64url(c)))
  return { ok, corpo, cab: JSON.parse(dec.decode(deB64url(h))), aud: new URL(endpoint).origin }
}

describe('Web Push à mão (RFC 8291 + VAPID)', () => {
  it('cifra para o navegador e só ele decifra; registro de 4096', async () => {
    const nav = await navegador()
    const corpo = await cifrar(enc.encode('{"oi":"Domoby — FURAÇÃO ✓"}'), nav.p256dh, nav.auth)
    const { rs, texto } = await decifrar(corpo, nav)
    expect(rs).toBe(4096)
    expect(JSON.parse(texto)).toEqual({ oi: 'Domoby — FURAÇÃO ✓' })
    const outro = await navegador()
    await expect(decifrar(corpo, outro)).rejects.toThrow()
  })

  it('a assinatura VAPID confere com a chave pública; aud = origem do serviço; vence em 12 h', async () => {
    const v = await parVapid()
    const endpoint = 'https://fcm.googleapis.com/fcm/send/abc123'
    const cab = await cabecalhoVapid(endpoint, v, 1_800_000_000)
    const r = await conferirVapid(cab, v.chave, v.publica, endpoint)
    expect(r.ok).toBe(true)
    expect(r.cab).toEqual({ typ: 'JWT', alg: 'ES256' })
    expect(r.corpo).toEqual({ aud: 'https://fcm.googleapis.com', exp: 1_800_000_000 + 43200, sub: 'mailto:contato@exemplo.com' })
  })

  it('chave em formato errado: mensagem que diz o que fazer', async () => {
    await expect(cabecalhoVapid('https://x.com/a', { publica: 'abc', privada: 'def', contato: 'a@b.c' })).rejects.toThrow(/Chaves VAPID/)
  })

  it('o pedido leva os cabeçalhos do protocolo (TTL, urgência, tópico limpo)', async () => {
    const v = await parVapid()
    const nav = await navegador()
    const { init } = await montarPedido(
      { endpoint: 'https://push.exemplo/x', p256dh: nav.p256dh, auth: nav.auth, conteudo: { a: 1 }, ttl: 45, urgencia: 'high', topico: 'ch:12/3' },
      v,
    )
    const h = init.headers as Record<string, string>
    expect(h['Content-Encoding']).toBe('aes128gcm')
    expect(h.TTL).toBe('45')
    expect(h.Urgency).toBe('high')
    expect(h.Topic).toBe('ch123')
  })
})

describe('a prévia do aviso (respeita o tipo)', () => {
  it('áudio, foto, documento, figurinha, enquete e texto sem a formatação crua', () => {
    expect(previaDoAviso('audio', '', { duracao_s: 42 })).toBe('🎤 Áudio 0:42')
    expect(previaDoAviso('anexo', 'olha', { imagem: true })).toBe('📷 Foto olha')
    expect(previaDoAviso('anexo', '', { nome: 'plano.pdf' })).toBe('📄 plano.pdf')
    expect(previaDoAviso('figurinha', '', null)).toBe('Figurinha')
    expect(previaDoAviso('enquete', 'Almoço?', null)).toBe('📊 Enquete: Almoço?')
    expect(previaDoAviso('texto', 'confere a *FURAÇÃO* agora', null)).toBe('confere a FURAÇÃO agora')
  })
})

describe('chat-push: o pedido do banco até o serviço de push (simulado)', () => {
  async function cena(destinos: unknown, respostas: Record<string, number> = {}) {
    const v = await parVapid()
    const navs = { bia: await navegador(), bia2: await navegador(), caio: await navegador() }
    const recebidos: { endpoint: string; conteudo: ConteudoPush; cab: Record<string, string> }[] = []
    const chamadasRpc: { nome: string; args: Record<string, unknown> }[] = []
    const ambiente: AmbientePush = {
      vapid: { publica: v.publica, privada: v.privada, contato: v.contato },
      rpc: async (nome, args) => {
        chamadasRpc.push({ nome, args })
        if (args.p_segredo !== 'segredo-certo') return { data: null, error: { message: 'Segredo do push não confere.' } }
        if (nome === 'plt_fn_chat_push_resultado') return { data: null, error: null }
        return { data: typeof destinos === 'function' ? destinos(navs) : destinos, error: null }
      },
      enviar: async (url, init) => {
        const cab = init.headers as Record<string, string>
        const nome = url.split('/').pop()! as keyof typeof navs
        const r = await conferirVapid(cab.Authorization, v.chave, v.publica, url)
        expect(r.ok).toBe(true)
        const { texto } = await decifrar(new Uint8Array(init.body as Uint8Array), navs[nome])
        recebidos.push({ endpoint: url, conteudo: JSON.parse(texto), cab })
        return { status: respostas[nome] ?? 201 }
      },
      urlFoto: (c) => (c ? `https://exemplo/fotos/${c}` : null),
      registro: () => undefined,
    }
    return { ambiente, recebidos, chamadasRpc }
  }
  const ass = (navs: Record<string, { p256dh: string; auth: string }>, nome: string, id: number) => ({
    id,
    endpoint: `https://fcm.googleapis.com/fcm/send/${nome}`,
    p256dh: navs[nome].p256dh,
    auth: navs[nome].auth,
  })
  const cabX = new Headers({ 'x-segredo': 'segredo-certo' })

  it('mensagem no grupo: um aviso por aparelho, com nome do grupo, autor, prévia do tipo, foto e quantas não lidas; a morta (410) volta ao banco', async () => {
    const { ambiente, recebidos, chamadasRpc } = await cena(
      (navs: Record<string, { p256dh: string; auth: string }>) => ({
        conversa_id: 7, tipo_conversa: 'canal', nome_conversa: 'Expedição', autor_nome: 'Ana', autor_foto: 'u/ana.webp',
        tipo: 'audio', previa: '', previa_dados: { duracao_s: 65 },
        destinos: [
          { usuario_id: 'b', menciona: false, nao_lidas: 3, assinaturas: [ass(navs, 'bia', 1), ass(navs, 'bia2', 2)] },
          { usuario_id: 'c', menciona: true, nao_lidas: 1, assinaturas: [ass(navs, 'caio', 3)] },
        ],
      }),
      { bia2: 410 },
    )
    const r = await tratarPedido('POST', cabX, JSON.stringify({ mensagem_id: 99 }), ambiente)
    expect(r).toEqual({ status: 200, corpo: { enviados: 2, mortas: 1, falhas: 0 } })
    const bia = recebidos.find((x) => x.endpoint.endsWith('/bia'))!
    expect(bia.conteudo).toMatchObject({
      tipo: 'mensagem', titulo: 'Expedição', corpo: 'Ana: 🎤 Áudio 1:05 (+2)', icone: 'https://exemplo/fotos/u/ana.webp',
      etiqueta: 'c-7', url: '/inicio/chat?c=7',
    })
    expect(bia.cab.Topic).toBe('c7')
    expect(bia.cab.Urgency).toBe('normal')
    const caio = recebidos.find((x) => x.endpoint.endsWith('/caio'))!
    expect(caio.conteudo.corpo).toBe('Mencionou você · Ana: 🎤 Áudio 1:05')
    expect(caio.cab.Urgency).toBe('high')
    const fim = chamadasRpc.find((x) => x.nome === 'plt_fn_chat_push_resultado')!
    expect(fim.args.p_ok).toEqual(expect.arrayContaining([1, 3]))
    expect(fim.args.p_mortas).toEqual([2])
  })

  it('particular: o título é o nome de quem escreveu', async () => {
    const { ambiente, recebidos } = await cena((navs: Record<string, { p256dh: string; auth: string }>) => ({
      conversa_id: 4, tipo_conversa: 'particular', nome_conversa: null, autor_nome: 'Ana', tipo: 'texto', previa: 'oi', previa_dados: null,
      destinos: [{ usuario_id: 'b', nao_lidas: 1, assinaturas: [ass(navs, 'bia', 1)] }],
    }))
    await tratarPedido('POST', cabX, JSON.stringify({ mensagem_id: 5 }), ambiente)
    expect(recebidos[0].conteudo).toMatchObject({ titulo: 'Ana', corpo: 'oi' })
  })

  it('chamada tocando: prioridade alta, vida curta (45 s), abre a tela da chamada; o fim avisa "perdida" a quem não atendeu', async () => {
    const dados = (evento: string) => (navs: Record<string, { p256dh: string; auth: string }>) => ({
      chamada_id: 31, conversa_id: 4, tipo_conversa: 'particular', video: true, quem_nome: 'Ana', situacao: evento === 'tocando' ? 'tocando' : 'perdida',
      destinos: [{ usuario_id: 'b', resposta: evento === 'tocando' ? 'tocando' : 'perdeu', assinaturas: [ass(navs, 'bia', 1)] }],
    })
    const a = await cena(dados('tocando'))
    await tratarPedido('POST', cabX, JSON.stringify({ chamada_id: 31, evento: 'tocando' }), a.ambiente)
    expect(a.recebidos[0].conteudo).toMatchObject({ tipo: 'chamada', titulo: 'Ana', corpo: '📹 Chamada de vídeo chegando', etiqueta: 'chamada-31', url: '/inicio/chat?c=4&chamada=31&video=1&tc=particular&nome=Ana' })
    expect(a.recebidos[0].cab).toMatchObject({ Urgency: 'high', TTL: '45' })
    const b = await cena(dados('fim'))
    await tratarPedido('POST', cabX, JSON.stringify({ chamada_id: 31, evento: 'fim' }), b.ambiente)
    expect(b.recebidos[0].conteudo).toMatchObject({ tipo: 'chamada_fim', perdida: true, corpo: '📹 Chamada de vídeo perdida', etiqueta: 'chamada-31' })
  })

  it('segredo errado ou ausente: 401 e nada enviado; GET devolve só a chave pública', async () => {
    const { ambiente, recebidos } = await cena({ destinos: [] })
    expect((await tratarPedido('POST', new Headers(), '{"mensagem_id":1}', ambiente)).status).toBe(401)
    expect((await tratarPedido('POST', new Headers({ 'x-segredo': 'errado' }), '{"mensagem_id":1}', ambiente)).status).toBe(401)
    expect(recebidos).toHaveLength(0)
    const g = await tratarPedido('GET', new Headers(), '', ambiente)
    expect(g.status).toBe(200)
    expect(Object.keys(g.corpo as object)).toEqual(['publica'])
  })

  it('sem as chaves configuradas: 503 com mensagem humana; pedido estranho: 400', async () => {
    const { ambiente } = await cena({ destinos: [] })
    expect((await tratarPedido('POST', cabX, '{"x":1}', ambiente)).status).toBe(400)
    expect((await tratarPedido('POST', cabX, 'não é json', ambiente)).status).toBe(400)
    const semChave = { ...ambiente, vapid: null }
    const g = await tratarPedido('GET', new Headers(), '', semChave)
    expect(g.status).toBe(503)
    expect(JSON.stringify(g.corpo)).toMatch(/ainda não foram ligados/)
  })

  it('SESSAO-67 (auditoria): 45 aparelhos — no máximo 20 envios ao mesmo tempo, todos chegam', async () => {
    const { ambiente } = await cena((navs: Record<string, { p256dh: string; auth: string }>) => ({
      conversa_id: 1, tipo_conversa: 'avisos', nome_conversa: 'Avisos gerais', autor_nome: 'Ana', tipo: 'texto', previa: 'oi',
      destinos: Array.from({ length: 45 }, (_, i) => ({ usuario_id: `u${i}`, nao_lidas: 1, assinaturas: [ass(navs, 'bia', i + 1)] })),
    }))
    let agora = 0
    let pico = 0
    const enviarDeVerdade = ambiente.enviar
    ambiente.enviar = async (url, init) => {
      agora++
      pico = Math.max(pico, agora)
      await new Promise((r) => setTimeout(r, 1))
      const r = await enviarDeVerdade(url, init)
      agora--
      return r
    }
    const r = await tratarPedido('POST', cabX, JSON.stringify({ mensagem_id: 9 }), ambiente)
    expect(r.corpo).toEqual({ enviados: 45, mortas: 0, falhas: 0 })
    expect(pico).toBeLessThanOrEqual(20)
  })

  it('o serviço de push fora do ar (500/rede): conta como falha, não apaga a assinatura', async () => {
    const { ambiente, chamadasRpc } = await cena(
      (navs: Record<string, { p256dh: string; auth: string }>) => ({
        conversa_id: 4, tipo_conversa: 'particular', autor_nome: 'Ana', tipo: 'texto', previa: 'oi',
        destinos: [{ usuario_id: 'b', nao_lidas: 1, assinaturas: [ass(navs, 'bia', 1)] }],
      }),
      { bia: 500 },
    )
    const r = await tratarPedido('POST', cabX, JSON.stringify({ mensagem_id: 5 }), ambiente)
    expect(r.corpo).toEqual({ enviados: 0, mortas: 0, falhas: 1 })
    expect(chamadasRpc.some((x) => x.nome === 'plt_fn_chat_push_resultado')).toBe(false)
  })
})

describe('só os serviços de push dos navegadores (revisão r1)', () => {
  it('Google, Mozilla, Apple e Microsoft sim; qualquer outro endereço não', () => {
    expect(servicoDePushConhecido('https://fcm.googleapis.com/fcm/send/abc')).toBe(true)
    expect(servicoDePushConhecido('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true)
    expect(servicoDePushConhecido('https://web.push.apple.com/abc')).toBe(true)
    expect(servicoDePushConhecido('https://wns2-par02p.notify.windows.com/w/?token=abc')).toBe(true)
    expect(servicoDePushConhecido('https://exemplo.com/fcm.googleapis.com/x')).toBe(false)
    expect(servicoDePushConhecido('https://push.apple.com.exemplo.com/x')).toBe(false)
    expect(servicoDePushConhecido('http://fcm.googleapis.com/x')).toBe(false)
  })
})

describe('SESSAO-68 · ligar a chave "Avisos com o sistema fechado" (só depois de conferir)', () => {
  const ADMIN = '00000000-0000-4000-8000-0000000000aa'
  function amb(vapid: AmbientePush['vapid'], negar = false) {
    const chamadas: { nome: string; args: Record<string, unknown> }[] = []
    const a: AmbientePush = {
      vapid,
      conferirToken: async (t) => (t === 'tok-bom' ? ADMIN : null),
      rpc: async (nome, args) => {
        chamadas.push({ nome, args })
        if (negar) return { data: null, error: { message: 'Só o administrador liga as chaves do chat.' } }
        return { data: { chamadas: false, gravacao: false, avisos: true }, error: null }
      },
      enviar: async () => ({ status: 201 }),
      urlFoto: () => null,
      registro: () => undefined,
    }
    return { a, chamadas }
  }
  const pedir = (a: AmbientePush, token = 'tok-bom') =>
    tratarPedido('POST', new Headers({ authorization: `Bearer ${token}` }), JSON.stringify({ acao: 'conferir' }), a)

  it('sem as chaves VAPID: mensagem humana e o banco NÃO liga', async () => {
    const { a, chamadas } = amb(null)
    const r = await pedir(a)
    expect(r.status).toBe(503)
    expect((r.corpo as { erro: string }).erro).toMatch(/ainda não foram criadas/)
    expect(chamadas).toHaveLength(0)
  })

  it('sem login conferido: recusa', async () => {
    const { a, chamadas } = amb(await parVapid())
    expect((await pedir(a, 'tok-falso')).status).toBe(401)
    expect(chamadas).toHaveLength(0)
  })

  it('chave em formato errado: não liga', async () => {
    const { a, chamadas } = amb({ publica: 'abc', privada: 'def', contato: 'x@y.com' })
    const r = await pedir(a)
    expect(r.status).toBe(503)
    expect(chamadas).toHaveLength(0)
  })

  it('chaves boas: o banco liga pela chave de serviço, com o login de quem pediu; devolve as três chaves', async () => {
    const { a, chamadas } = amb(await parVapid())
    const r = await pedir(a)
    expect(r.status).toBe(200)
    expect(chamadas).toEqual([{ nome: 'plt_fn_chat_recurso_ligar', args: { p_auth: ADMIN, p_recurso: 'avisos' } }])
    expect((r.corpo as { recursos: { avisos: boolean } }).recursos.avisos).toBe(true)
  })

  it('quem não é administrador: 403 com a frase humana', async () => {
    const { a } = amb(await parVapid(), true)
    const r = await pedir(a)
    expect(r.status).toBe(403)
    expect((r.corpo as { erro: string }).erro).toMatch(/Só o administrador/)
  })
})
