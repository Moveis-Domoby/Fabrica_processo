/**
 * SESSAO-76 · O AMBIENTE DE TESTE DAS PERMISSÕES — o "Supabase de mentira".
 *
 * Um servidor HTTP no próprio computador que fala a língua que a plataforma
 * espera (o supabase-js): o login (/auth/v1), as consultas e as portas
 * (/rest/v1), o armário de arquivos (/storage/v1), as funções do servidor
 * (/functions/v1) e o ao vivo (/realtime/v1, websocket). Por trás, o banco
 * local (PGlite) com TODAS as atualizações; cada chamada roda como a pessoa do
 * login (papel e regras de verdade).
 *
 * As funções do servidor:
 *  · `autenticacao` é a DE VERDADE (supabase/functions/autenticacao/nucleo.ts),
 *    ligada a este servidor — o login, o PIN, o tablet, criar e editar pessoa;
 *  · `disparar-membro-individual` e `interleads` são a INTERLEADS FALSA: confere a
 *    permissão como a de verdade, marca o cliente como enviado e anota em
 *    /local/saidas — nada sai do computador;
 *  · as demais respondem "no ambiente de teste, nada sai do computador".
 *
 * Nada aqui conversa com a internet nem com a Supabase da fábrica.
 */
import { createHash, createHmac, randomUUID } from 'node:crypto'
import http from 'node:http'
import { atenderRest, erroRest, lerCatalogo } from './rest.mjs'

const b64url = (b) => Buffer.from(b).toString('base64url')

export function criarChaves(segredo) {
  const assinar = (carga) => {
    const cab = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const corpo = b64url(JSON.stringify(carga))
    const sig = createHmac('sha256', segredo).update(`${cab}.${corpo}`).digest('base64url')
    return `${cab}.${corpo}.${sig}`
  }
  const ler = (token) => {
    const [cab, corpo, sig] = String(token ?? '').split('.')
    if (!sig) return null
    const certo = createHmac('sha256', segredo).update(`${cab}.${corpo}`).digest('base64url')
    if (certo !== sig) return null
    const carga = JSON.parse(Buffer.from(corpo, 'base64url').toString())
    if (carga.exp && carga.exp < Date.now() / 1000) return null
    return carga
  }
  const longe = Math.floor(Date.now() / 1000) + 10 * 365 * 86400
  return {
    assinar,
    ler,
    anon: assinar({ role: 'anon', iss: 'teste-permissoes', exp: longe }),
    servico: assinar({ role: 'service_role', iss: 'teste-permissoes', exp: longe }),
  }
}

// ------------------------------------------------------------------ websocket mínimo
function wsAceitar(req, socket) {
  const chave = req.headers['sec-websocket-key']
  const aceite = createHash('sha1').update(`${chave}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite}\r\n\r\n`)
}
function wsQuadro(texto, opcode = 1) {
  const dados = Buffer.from(texto)
  const n = dados.length
  const cab = n < 126 ? Buffer.from([0x80 | opcode, n]) : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x80 | opcode, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b })()])
  return Buffer.concat([cab, dados])
}
function wsLer(buffer) {
  const msgs = []
  let i = 0
  while (buffer.length - i >= 2) {
    const op = buffer[i] & 0x0f
    const mascara = (buffer[i + 1] & 0x80) !== 0
    let n = buffer[i + 1] & 0x7f
    let p = i + 2
    if (n === 126) { if (buffer.length < p + 2) break; n = buffer.readUInt16BE(p); p += 2 }
    else if (n === 127) { if (buffer.length < p + 8) break; n = Number(buffer.readBigUInt64BE(p)); p += 8 }
    const m = mascara ? buffer.subarray(p, p + 4) : null
    if (mascara) p += 4
    if (buffer.length < p + n) break
    const dados = Buffer.from(buffer.subarray(p, p + n))
    if (m) for (let k = 0; k < dados.length; k += 1) dados[k] ^= m[k % 4]
    msgs.push({ op, dados })
    i = p + n
  }
  return { msgs, resto: buffer.subarray(i) }
}

/** O multipart do upload do armário (um arquivo só). */
function arquivoDoMultipart(corpo, tipo) {
  const fronteira = /boundary=(?:"([^"]+)"|([^;]+))/.exec(tipo ?? '')
  if (!fronteira) return { dados: corpo, tipo: tipo ?? 'application/octet-stream' }
  const sep = Buffer.from(`--${fronteira[1] ?? fronteira[2]}`)
  let ini = corpo.indexOf(sep)
  while (ini >= 0) {
    const prox = corpo.indexOf(sep, ini + sep.length)
    if (prox < 0) break
    const parte = corpo.subarray(ini + sep.length + 2, prox - 2)
    const fimCab = parte.indexOf('\r\n\r\n')
    const cab = parte.subarray(0, fimCab).toString()
    if (/filename=|name=""/.test(cab)) {
      const ct = /content-type:\s*([^\r\n]+)/i.exec(cab)?.[1] ?? 'application/octet-stream'
      return { dados: parte.subarray(fimCab + 4), tipo: ct }
    }
    ini = prox
  }
  return { dados: Buffer.alloc(0), tipo: 'application/octet-stream' }
}

/**
 * Sobe o servidor. `bd` é o PGlite já montado e semeado; `logins` é o mapa
 * e-mail → { id, senha } (o "servidor de login" de mentira).
 */
export async function subirServidor({ bd, porta, segredo, logins, senhaPadrao, arquivosIniciais = [], registrar = () => {}, aoDesligar = () => {} }) {
  const chaves = criarChaves(segredo)
  let cat = await lerCatalogo(bd)
  const usuarios = new Map() // id → { id, email, senha }
  for (const [email, u] of logins) usuarios.set(u.id, { id: u.id, email, senha: u.senha })
  const porEmail = (email) => [...usuarios.values()].find((u) => u.email.toLowerCase() === String(email ?? '').toLowerCase())
  const arquivos = new Map() // bucket/caminho → { dados, tipo }
  // SESSAO-76c: os arquivos que a semente já deixou no armário (fotos dos cards, prints das sugestões)
  for (const a of arquivosIniciais) arquivos.set(`${a.bucket}/${a.nome}`, { dados: a.dados, tipo: a.tipo })
  const saidas = [] // o que teria saído do sistema (a Interleads falsa, os avisos)
  const sockets = new Set()
  const base = `http://127.0.0.1:${porta}`

  // -------------------------------------------------------------- a fila do banco
  let fila = Promise.resolve()
  async function comoPessoa(carga, f) {
    const vez = fila.then(async () => {
      try {
        const r = await bd.transaction(async (tx) => {
          const papel = carga?.role ?? 'anon'
          await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true), set_config('request.jwt.claim.role', $3, true)`,
            [carga?.sub ?? '', JSON.stringify(carga ?? { role: 'anon' }), papel])
          if (papel !== 'postgres') await tx.exec(`set local role ${papel === 'service_role' ? 'service_role' : papel === 'authenticated' ? 'authenticated' : 'anon'}`)
          return f(tx)
        })
        const avisos = (await bd.query('delete from realtime.messages returning topic, event, payload')).rows
        for (const a of avisos) transmitir(`realtime:${a.topic}`, { type: 'broadcast', event: a.event, payload: a.payload })
        return r
      } catch (e) {
        throw e
      }
    })
    fila = vez.catch(() => undefined)
    return vez
  }

  // -------------------------------------------------------------- o ao vivo
  function transmitir(topico, payload, exceto) {
    for (const s of sockets) {
      if (s === exceto || !s.topicos.has(topico)) continue
      s.enviar([null, null, topico, 'broadcast', payload])
    }
  }

  // -------------------------------------------------------------- sessão
  function sessaoPara(u) {
    const agora = Math.floor(Date.now() / 1000)
    const exp = agora + 3600
    const access = chaves.assinar({ sub: u.id, role: 'authenticated', aud: 'authenticated', email: u.email, exp, iat: agora, session_id: randomUUID() })
    const refresh = chaves.assinar({ sub: u.id, tipo: 'refresh', iat: agora, n: randomUUID() })
    return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: refresh, user: usuarioJson(u) }
  }
  const usuarioJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: '2026-01-01T00:00:00Z',
    app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z', updated_at: new Date().toISOString() })

  async function atenderAuth(metodo, caminho, busca, corpo, carga) {
    if (caminho === 'token' && busca.get('grant_type') === 'password') {
      const u = porEmail(corpo?.email)
      if (!u || u.senha !== corpo?.password) return [400, { error: 'invalid_grant', error_description: 'Invalid login credentials', code: 'invalid_credentials', msg: 'Invalid login credentials' }]
      return [200, sessaoPara(u)]
    }
    if (caminho === 'token' && busca.get('grant_type') === 'refresh_token') {
      const r = chaves.ler(corpo?.refresh_token)
      const u = r && usuarios.get(r.sub)
      if (!u) return [400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token', code: 'refresh_token_not_found' }]
      return [200, sessaoPara(u)]
    }
    if (caminho === 'user' && metodo === 'GET') {
      const u = carga?.sub && usuarios.get(carga.sub)
      if (!u) return [401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' }]
      return [200, usuarioJson(u)]
    }
    if (caminho === 'logout') return [204, null]
    if (caminho.startsWith('admin/users')) {
      if (carga?.role !== 'service_role') return [403, { msg: 'User not allowed' }]
      const alvo = caminho.split('/')[2]
      if (metodo === 'POST') {
        if (porEmail(corpo.email)) return [422, { code: 'email_exists', msg: 'A user with this email address has already been registered' }]
        const u = { id: randomUUID(), email: corpo.email, senha: corpo.password ?? randomUUID() }
        usuarios.set(u.id, u)
        return [200, usuarioJson(u)]
      }
      const u = usuarios.get(alvo)
      if (!u) return [404, { code: 'user_not_found', msg: 'User not found' }]
      if (metodo === 'GET') return [200, usuarioJson(u)]
      if (metodo === 'PUT') {
        if (corpo.email) u.email = corpo.email
        if (corpo.password) u.senha = corpo.password
        return [200, usuarioJson(u)]
      }
      if (metodo === 'DELETE') {
        usuarios.delete(alvo)
        return [200, {}]
      }
    }
    return [404, { msg: `o ambiente de teste não tem /auth/v1/${caminho}` }]
  }

  // -------------------------------------------------------------- armário
  async function atenderStorage(metodo, caminho, busca, corpoBruto, cabecalhos, carga) {
    const partes = caminho.split('/')
    const json = () => JSON.parse(corpoBruto.toString() || '{}')
    const enxerga = async (bucket, nomes) => (await comoPessoa(carga, async (tx) =>
      (await tx.query(`select name from storage.objects where bucket_id = $1 and name = any ($2::text[])`, [bucket, nomes])).rows.map((r) => r.name)))
    // object/sign/<bucket>[/<caminho>]
    if (partes[0] === 'object' && partes[1] === 'sign') {
      const bucket = partes[2]
      const nome = partes.slice(3).join('/')
      if (metodo === 'GET') {
        const ok = chaves.ler(busca.get('token'))
        const a = ok && arquivos.get(`${bucket}/${nome}`)
        if (!a) return [404, { error: 'not_found', message: 'Object not found' }]
        return [200, a]
      }
      const corpo = json()
      const nomes = nome ? [nome] : corpo.paths ?? []
      const vistos = await enxerga(bucket, nomes)
      const assinado = (n) => `/object/sign/${bucket}/${n}?token=${chaves.assinar({ url: `${bucket}/${n}`, exp: Math.floor(Date.now() / 1000) + (corpo.expiresIn ?? 3600) })}`
      if (nome) return vistos.includes(nome) ? [200, { signedURL: assinado(nome) }] : [400, { statusCode: '404', error: 'not_found', message: 'Object not found' }]
      return [200, nomes.map((n) => (vistos.includes(n) ? { path: n, signedURL: assinado(n), error: null } : { path: n, signedURL: null, error: 'Either the object does not exist or you do not have access to it' }))]
    }
    if (partes[0] === 'object' && partes[1] === 'list') {
      const bucket = partes[2]
      const { prefix = '', limit = 100 } = json()
      const r = await comoPessoa(carga, async (tx) => (await tx.query(`select name, id, created_at from storage.objects where bucket_id = $1 and name like $2 limit $3`, [bucket, `${prefix}${prefix && !prefix.endsWith('/') ? '/' : ''}%`, limit])).rows)
      return [200, r.map((o) => ({ name: o.name.slice(prefix.length).replace(/^\//, ''), id: o.id, created_at: o.created_at, metadata: {} }))]
    }
    if (partes[0] === 'object' && partes[1] === 'public') {
      const a = arquivos.get(partes.slice(2).join('/'))
      return a ? [200, a] : [404, { error: 'not_found' }]
    }
    if (partes[0] === 'object') {
      const autent = partes[1] === 'authenticated'
      const bucket = partes[autent ? 2 : 1]
      const nome = partes.slice(autent ? 3 : 2).join('/')
      if (metodo === 'DELETE' && !nome) {
        const { prefixes = [] } = json()
        const apagados = await comoPessoa(carga, async (tx) => (await tx.query(`delete from storage.objects where bucket_id = $1 and name = any ($2::text[]) returning name`, [bucket, prefixes])).rows)
        for (const o of apagados) arquivos.delete(`${bucket}/${o.name}`)
        return [200, apagados.map((o) => ({ name: o.name, bucket_id: bucket }))]
      }
      if (metodo === 'GET') {
        const vistos = await enxerga(bucket, [nome])
        const a = vistos.length && arquivos.get(`${bucket}/${nome}`)
        return a ? [200, a] : [404, { error: 'not_found', message: 'Object not found' }]
      }
      if (metodo === 'POST' || metodo === 'PUT') {
        const { dados, tipo } = arquivoDoMultipart(corpoBruto, cabecalhos['content-type'])
        const upsert = cabecalhos['x-upsert'] === 'true' || metodo === 'PUT'
        await comoPessoa(carga, async (tx) => {
          const ja = (await tx.query(`select 1 from storage.objects where bucket_id = $1 and name = $2`, [bucket, nome])).rows.length
          if (ja && !upsert) throw erroRest(400, '409', 'The resource already exists')
          // SESSAO-76c: o mesmo $3 como uuid e como texto dava "inconsistent types deduced
          // for parameter $3" (o 400 de todo envio de arquivo): o texto vem de $3::uuid.
          if (!ja) await tx.query(`insert into storage.objects (bucket_id, name, owner, owner_id, metadata) values ($1, $2, $3::uuid, $3::uuid::text, jsonb_build_object('mimetype', $4::text, 'size', $5::int))`,
            [bucket, nome, carga?.sub || null, tipo, dados.length])
        })
        arquivos.set(`${bucket}/${nome}`, { dados, tipo })
        return [200, { Key: `${bucket}/${nome}`, Id: randomUUID() }]
      }
    }
    return [404, { error: 'not_found', message: `o ambiente de teste não tem /storage/v1/${caminho}` }]
  }

  // -------------------------------------------------------------- funções do servidor
  const { criarAtendimento } = await import('../../supabase/functions/autenticacao/nucleo.ts')
  const { createClient } = await import('@supabase/supabase-js')
  const servidorSupa = createClient(base, chaves.servico, { auth: { persistSession: false, autoRefreshToken: false } })
  const autenticacao = criarAtendimento({
    servidor: servidorSupa, urlSupabase: base, chaveServico: chaves.servico, chaveAnon: chaves.anon,
    segredo: (nome) => (nome === 'PLT_SENHA_PADRAO' ? senhaPadrao : undefined), tempoLimiteMs: 20_000,
    registro: (l) => registrar(`[autenticacao] ${l}`),
  })
  const NADA_SAI = { erro: 'No ambiente de teste, nada sai do computador.', codigo: 'ambiente_de_teste' }

  // SESSAO-76c: a Interleads FALSA responde como a de verdade (modelos aprovados, atendentes,
  // times, etiquetas, o cadastro do aviso) — as funções do servidor de VERDADE rodam por
  // cima dela (a regra de quem pode e o "nada sai de dentro do teste"); nada sai do computador.
  const MODELO_FALSO = { name: 'teste_ambiente_recompra', status: 'APPROVED', category: 'MARKETING', language: 'pt_BR',
    components: [{ type: 'BODY', text: 'Olá, {{1}}! Este é o modelo do ambiente de teste (nada sai do computador).' }] }
  const MODELO_VESPERA = { name: 'teste_ambiente_vespera', status: 'APPROVED', category: 'UTILITY', language: 'pt_BR',
    components: [{ type: 'BODY', text: 'Olá, {{1}}! Sua entrega é amanhã, entre {{2}} e {{3}}.' },
                 { type: 'BUTTONS', buttons: [{ type: 'QUICK_REPLY', text: 'Confirmo' }, { type: 'QUICK_REPLY', text: 'Não estarei' }] }] }
  let webhookFalso = null
  async function buscarInterleads(url, init = {}) {
    const caminho = new URL(url).pathname.replace(/^\/api\/v1\/accounts\/\d+/, '') + new URL(url).search
    const metodo = (init.method ?? 'GET').toUpperCase()
    saidas.push({ quando: new Date().toISOString(), oque: `Interleads FALSA: ${metodo} ${caminho}` })
    const json = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } })
    if (metodo === 'GET' && /^\/inboxes\/\d+$/.test(caminho)) return json({ id: 187, message_templates: [MODELO_FALSO, MODELO_VESPERA] })
    if (metodo === 'GET' && caminho === '/agents') return json([{ id: 1, name: 'TESTE Atendente', available_name: 'TESTE Atendente' }])
    if (metodo === 'GET' && caminho === '/teams') return json([{ id: 1, name: 'TESTE Time da loja' }])
    if (metodo === 'GET' && caminho === '/labels') return json({ payload: [{ title: 'teste_ambiente', color: '#888888' }] })
    if (metodo === 'GET' && caminho.startsWith('/custom_attribute_definitions')) return json([])
    if (metodo === 'GET' && caminho === '/webhooks') return json({ payload: { webhooks: webhookFalso ? [webhookFalso] : [] } })
    if (metodo === 'POST' && caminho === '/webhooks') {
      webhookFalso = { id: 1, ...(JSON.parse(init.body ?? '{}').webhook ?? {}) }
      return json({ payload: { webhook: webhookFalso } })
    }
    if (metodo === 'PATCH' && caminho.startsWith('/webhooks/')) return json({})
    if (metodo === 'DELETE' && caminho.startsWith('/webhooks/')) { webhookFalso = null; return json({}) }
    if (metodo === 'GET' && caminho.startsWith('/contacts/search')) return json({ payload: [] })
    return json({})
  }
  const { criarInterleads } = await import('../../supabase/functions/_shared/interleads.ts')
  const { tratarPedido: tratarInterleads } = await import('../../supabase/functions/interleads/nucleo.ts')
  const { tratarAviso } = await import('../../supabase/functions/aviso-entrega/nucleo.ts')
  const { tratarPedido: tratarChamada } = await import('../../supabase/functions/chat-chamada/nucleo.ts')
  const { tratarPedido: tratarGravacao } = await import('../../supabase/functions/chat-gravacao/nucleo.ts')
  const apiFalsa = criarInterleads({ chave: 'chave-do-ambiente-de-teste', url: 'https://interleads.falsa', contaId: 48, caixaId: 187, buscar: buscarInterleads })

  async function atenderFuncao(nome, req, corpoBruto, carga) {
    if (nome === 'autenticacao') {
      const r = await autenticacao(new Request(`${base}/functions/v1/autenticacao`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : corpoBruto }))
      return [r.status, Buffer.from(await r.arrayBuffer()), r.headers.get('content-type') ?? 'application/json']
    }
    if (nome === 'disparar-membro-individual') {
      // a Interleads FALSA: as mesmas conferências da de verdade, e nada sai
      const corpo = JSON.parse(corpoBruto.toString() || '{}')
      // SESSAO-76c (B-X13): a mesma pergunta da de verdade — a permissão E "não está num teste"
      const quem = await comoPessoa({ role: 'service_role' }, async (tx) =>
        (await tx.query(`select public.plt_fn_servidor_pode_sair($1, array['comercial.listas.enviar_membro']) as r`, [carga?.sub ?? ''])).rows[0]?.r)
      if (!quem?.pessoa_id) return [403, { error: 'sem_permissao', mensagem: 'Você não tem a permissão de enviar para um cliente da lista.' }]
      if (quem.no_teste) return [409, { error: 'espiao', mensagem: 'No teste, isto não sai do sistema.' }]
      const membro = await comoPessoa({ role: 'service_role' }, async (tx) =>
        (await tx.query(`select m.id, m.status, m.espiao is not null or l.espiao is not null as teste, m.telefone, m.nome_cliente, l.nome as lista
           from public.listas_disparo_membros m join public.listas_disparo l on l.id = m.lista_id where m.id::text = $1`, [String(corpo.membro_id ?? '')])).rows[0])
      if (!membro) return [404, { error: 'membro_nao_encontrado' }]
      if (membro.teste) return [409, { error: 'espiao', mensagem: 'No teste, isto não sai do sistema.' }]
      if (membro.status !== 'aguardando_envio') return [409, { error: `status_invalido: membro está em "${membro.status}", não em "aguardando_envio"` }]
      await comoPessoa({ role: 'service_role' }, (tx) => tx.query(`update public.listas_disparo_membros set status = 'aguardando_resposta', data_envio = now() where id::text = $1`, [String(membro.id)]))
      saidas.push({ quando: new Date().toISOString(), oque: 'Interleads FALSA: mensagem para um cliente', para: `${membro.nome_cliente} (${membro.telefone})`, lista: membro.lista })
      registrar(`[interleads falsa] "enviou" para ${membro.nome_cliente} — nada saiu do computador`)
      return [200, { ok: true, aviso: 'Ambiente de teste: a Interleads é de mentira, nada saiu do computador.' }]
    }
    if (nome === 'chat-chamada' || nome === 'chat-gravacao') {
      // SESSAO-76c: as chamadas de MENTIRA — as funções de verdade (a permissão, o "nada sai
      // de dentro do teste" e as portas do banco), com um LiveKit e um n8n falsos por trás:
      // a chamada nasce no banco e a credencial vem, mas nada liga de verdade
      const conferirToken = async (t) => chaves.ler(t)?.sub ?? null
      const rpc = (n, a) => servidorSupa.rpc(n, a)
      const buscar = async (url) => {
        saidas.push({ quando: new Date().toISOString(), oque: `${nome} FALSO: ${new URL(url).pathname}` })
        return new Response(JSON.stringify({ rooms: [] }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      const cabecalhos = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'))
      const r = nome === 'chat-chamada'
        ? await tratarChamada(req.method, `${base}${req.url}`, cabecalhos, corpoBruto.toString(), {
            conferirToken, rpc, buscar, livekit: { url: 'wss://livekit.falso.local', chave: 'chave-falsa-76', segredo: 'segredo-falso-do-ambiente-de-teste-76' },
            registro: (l) => registrar(`[chat-chamada] ${l}`) })
        : await tratarGravacao(req.method, `${base}${req.url}`, cabecalhos, corpoBruto.toString(), {
            conferirToken, rpc, buscar, n8n: null, modo: 'direto', esperar: async () => {},
            registro: (l) => registrar(`[chat-gravacao] ${l}`) })
      return [r.status, r.corpo ?? {}]
    }
    if (nome === 'interleads' || nome === 'aviso-entrega') {
      // as funções de VERDADE, com a Interleads falsa por trás
      const autorizacao = req.headers.authorization ?? null
      const conferirToken = async (t) => chaves.ler(t)?.sub ?? null
      const r = nome === 'interleads'
        ? await tratarInterleads(req.method, autorizacao, corpoBruto.toString(), {
            conferirToken, banco: servidorSupa, api: apiFalsa, urlWebhook: `${base}/functions/v1/webhook-interleads`,
            registro: (l) => registrar(`[interleads] ${l}`) })
        : await tratarAviso(req.method, { segredo: null, autorizacao }, corpoBruto.toString(), {
            banco: servidorSupa, api: apiFalsa, conferirToken, lerSegredo: async () => null,
            intervaloMs: 0, dormir: async () => {}, registro: (l) => registrar(`[aviso-entrega] ${l}`) })
      return [r.status, r.corpo ?? {}]
    }
    saidas.push({ quando: new Date().toISOString(), oque: `função ${nome} (não sai: ambiente de teste)` })
    return [503, NADA_SAI]
  }

  // -------------------------------------------------------------- o servidor HTTP
  const CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
    'access-control-expose-headers': 'content-range, content-type, x-total-count',
  }
  const servidor = http.createServer(async (req, res) => {
    const responder = (status, corpo, extra = {}) => {
      if (Buffer.isBuffer(corpo?.dados)) {
        res.writeHead(status, { ...CORS, 'content-type': corpo.tipo, ...extra })
        return res.end(corpo.dados)
      }
      res.writeHead(status, { ...CORS, 'content-type': 'application/json', ...extra })
      res.end(status === 204 || corpo === undefined ? undefined : JSON.stringify(corpo, (_k, v) => (typeof v === 'bigint' ? Number(v) : v)))
    }
    if (req.method === 'OPTIONS') return responder(204)
    const partes = []
    for await (const p of req) partes.push(p)
    const corpoBruto = Buffer.concat(partes)
    const url = new URL(req.url, base)
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '') || req.headers.apikey
    const carga = chaves.ler(token) ?? { role: 'anon' }
    try {
      if (url.pathname.startsWith('/auth/v1/')) {
        const corpo = corpoBruto.length ? JSON.parse(corpoBruto.toString()) : {}
        const [s, c] = await atenderAuth(req.method, url.pathname.slice(9), url.searchParams, corpo, carga)
        return responder(s, c)
      }
      if (url.pathname.startsWith('/rest/v1/')) {
        const corpo = corpoBruto.length ? JSON.parse(corpoBruto.toString()) : null
        const r = await comoPessoa(carga, (tx) => atenderRest(tx, cat, { metodo: req.method, caminho: url.pathname.slice(9), busca: url.searchParams, corpo, cabecalhos: req.headers }))
        return responder(r.status, r.corpo, r.cabecalhos)
      }
      if (url.pathname.startsWith('/storage/v1/')) {
        const [s, c] = await atenderStorage(req.method, url.pathname.slice(12), url.searchParams, corpoBruto, req.headers, carga)
        return responder(s, c)
      }
      if (url.pathname.startsWith('/functions/v1/')) {
        const [s, c, tipo] = await atenderFuncao(url.pathname.slice(14), req, corpoBruto, carga)
        if (Buffer.isBuffer(c)) {
          res.writeHead(s, { ...CORS, 'content-type': tipo })
          return res.end(c)
        }
        return responder(s, c)
      }
      if (url.pathname === '/realtime/v1/api/broadcast') return responder(202, {})
      if (url.pathname === '/local/saidas') return responder(200, saidas)
      if (url.pathname === '/local/desligar' && req.method === 'POST') {
        // o "desligar" do comando: só deste ambiente (quem chama é o npm run teste:permissoes:desligar)
        responder(200, { ok: true })
        setTimeout(() => aoDesligar(), 50)
        return
      }
      if (url.pathname === '/local/recarregar-catalogo') {
        cat = await lerCatalogo(bd)
        return responder(200, { ok: true })
      }
      return responder(404, { message: `o ambiente de teste não tem ${url.pathname}` })
    } catch (e) {
      if (e.rest) return responder(e.rest.status, e.rest.corpo)
      const status = e.code === '42501' ? 403 : e.code === 'P0002' ? 404 : e.code === '23505' ? 409 : 400
      registrar(`[erro ${status}] ${req.method} ${url.pathname}: ${e.message}`)
      return responder(status, { code: e.code ?? 'PGRST000', message: e.message, details: e.detail ?? null, hint: e.hint ?? null })
    }
  })

  servidor.on('upgrade', (req, socket) => {
    if (!req.url.startsWith('/realtime/v1/websocket')) return socket.destroy()
    wsAceitar(req, socket)
    const s = { topicos: new Set(), enviar: (m) => socket.write(wsQuadro(JSON.stringify(m))) }
    sockets.add(s)
    let pendente = Buffer.alloc(0)
    socket.on('data', (pedaco) => {
      const { msgs, resto } = wsLer(Buffer.concat([pendente, pedaco]))
      pendente = resto
      for (const { op, dados } of msgs) {
        if (op === 8) return socket.end()
        if (op === 9) { socket.write(wsQuadro(dados, 10)); continue }
        if (op !== 1) continue
        let m
        try { m = JSON.parse(dados.toString()) } catch { continue }
        const [joinRef, ref, topico, evento, payload] = Array.isArray(m) ? m : [m.join_ref, m.ref, m.topic, m.event, m.payload]
        const ok = (resp = {}) => s.enviar([joinRef, ref, topico, 'phx_reply', { status: 'ok', response: resp }])
        if (evento === 'heartbeat') ok()
        else if (evento === 'phx_join') { s.topicos.add(topico); ok({ postgres_changes: [] }) }
        else if (evento === 'phx_leave') { s.topicos.delete(topico); ok() }
        else if (evento === 'broadcast') { transmitir(topico, payload, payload?.self ? undefined : s); if (ref) ok() }
        else if (ref) ok()
      }
    })
    socket.on('close', () => sockets.delete(s))
    socket.on('error', () => sockets.delete(s))
  })

  await new Promise((ok, falha) => {
    servidor.once('error', falha)
    servidor.listen(porta, '127.0.0.1', ok)
  })
  return { servidor, chaves, base, saidas, fechar: () => new Promise((ok) => { for (const s of sockets) void s; servidor.close(() => ok()) }) }
}
