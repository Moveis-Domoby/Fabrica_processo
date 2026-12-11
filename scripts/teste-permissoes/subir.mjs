/**
 * SESSAO-76 · O AMBIENTE DE TESTE DAS PERMISSÕES — UM COMANDO SÓ
 *
 *   npm run teste:permissoes                 sobe tudo e fica no ar (Ctrl+C derruba)
 *   npm run teste:permissoes -- --porta 5300 começa a procurar porta livre daqui
 *   npm run teste:permissoes -- --conferir   sobe, confere que o login e uma tela respondem, e derruba
 *   npm run teste:permissoes:desligar        derruba o(s) ambiente(s) que ESTA mesa subiu (pelos PIDs guardados)
 *
 * ⚠️ NUNCA derrube pelo nome do programa nem por um pedaço do comando ("node",
 * "vite", "sessao-76"…): o processo do Escritório e o do próprio agente também
 * têm isso no comando (a queda de 11/12, 05:53). Cada ambiente guarda os SEUS
 * PIDs em .teste-permissoes/<porta>.pid (fora do git) e o "desligar" mata só eles.
 *
 * 1. monta o banco local (PGlite, na memória deste processo) com TODAS as atualizações;
 * 2. cria a fábrica de mentira e as pessoas de teste (scripts/teste-permissoes/semente.mjs);
 * 3. sobe o "Supabase de mentira" (scripts/teste-permissoes/servidor.mjs) numa porta livre;
 * 4. define os PINs pela função de login DE VERDADE (o tablet e as pessoas);
 * 5. sobe o app (o mesmo código do site) numa outra porta livre, apontado para ele;
 * 6. imprime a tabela de logins.
 *
 * Duas mesas ao mesmo tempo: cada processo tem o próprio banco (na memória) e
 * procura as próprias portas — uma não enxerga a outra. Nada sai do computador:
 * o app não conhece o endereço da Supabase da fábrica (o .env.local não é lido).
 */
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { montarBancoLocal, semear, RAIZ, SENHA, SENHA_PADRAO, PESSOAS, PINS, PIN_SETOR, PIN_SETOR_ESPIAR } from './semente.mjs'
import { subirServidor } from './servidor.mjs'

const arg = (nome) => {
  const i = process.argv.indexOf(nome)
  return i > 0 ? process.argv[i + 1] : undefined
}
const CONFERIR = process.argv.includes('--conferir')
const inicio = Date.now()
const passo = (t) => console.log(`\x1b[36m[${((Date.now() - inicio) / 1000).toFixed(0).padStart(3)}s]\x1b[0m ${t}`)

/** A próxima porta livre a partir de `de` (e que ninguém pegue na hora: segura até o fim). */
async function portaLivre(de) {
  for (let p = de; p < de + 400; p += 1) {
    const livre = await new Promise((ok) => {
      const s = net.createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true)))
      s.listen(p, '127.0.0.1')
    })
    if (livre) return p
  }
  throw new Error(`nenhuma porta livre entre ${de} e ${de + 400}`)
}

// o erro do banco local traz o código inteiro do PGlite na pilha: só a mensagem interessa
process.on('uncaughtException', (e) => { console.error(`[31mFALHOU:[0m ${e.message}${e.where ? ` (${e.where})` : ''}`); process.exit(1) })
process.on('unhandledRejection', (e) => { console.error(`[31mFALHOU:[0m ${e?.message ?? e}${e?.where ? ` (${e.where})` : ''}`); process.exit(1) })
const deBase = Number(arg('--porta') ?? 5300) + Math.floor(Math.random() * 200)
passo('montando o banco local com todas as atualizações (leva uns 20 s)…')
const bd = await montarBancoLocal()
passo('criando a fábrica de mentira e as pessoas de teste…')
const { logins, ids, auth, setor, dados, arquivos } = await semear(bd)

const portaApi = await portaLivre(deBase)
const segredo = randomBytes(32).toString('hex')
let desligarPedido = () => {}
const api = await subirServidor({ bd, porta: portaApi, segredo, logins, senhaPadrao: SENHA_PADRAO, arquivosIniciais: arquivos, registrar: (l) => console.log(`\x1b[2m${l}\x1b[0m`), aoDesligar: () => desligarPedido() })
passo(`o "Supabase de mentira" está no ar em ${api.base}`)

// os PINs, pela função de login de verdade (como o dono faria na tela)
const comoSuper = api.chaves.assinar({ sub: auth.super, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 600 })
const chamar = async (acao, dadosAcao) => {
  const r = await fetch(`${api.base}/functions/v1/autenticacao`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${comoSuper}`, apikey: api.chaves.anon },
    body: JSON.stringify({ acao, ...dadosAcao }),
  })
  const corpo = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`${acao}: ${r.status} ${JSON.stringify(corpo)}`)
  return corpo
}
await chamar('setor-pin-definir', { setor_id: setor[PIN_SETOR.codigo], pin: PIN_SETOR.pin })
await chamar('setor-pin-definir', { setor_id: setor[PIN_SETOR_ESPIAR.codigo], pin: PIN_SETOR_ESPIAR.pin })
for (const [quem, pin] of Object.entries(PINS)) await chamar('pin-definir', { usuario_id: ids[quem], pin })
passo(`PINs definidos (o da MONTAGEM, o da SECC e o de ${Object.keys(PINS).length} pessoas)`)

// o app, numa porta livre, apontado para o Supabase de mentira
const portaApp = await portaLivre(portaApi + 1)
const pastaEnv = await mkdtemp(path.join(os.tmpdir(), 'teste-permissoes-'))
await writeFile(path.join(pastaEnv, '.env'), `VITE_SUPABASE_URL=${api.base}\nVITE_SUPABASE_ANON_KEY=${api.chaves.anon}\n`)
const vite = spawn(process.execPath, [path.join(RAIZ, 'node_modules/vite/bin/vite.js'), '--config', path.join(RAIZ, 'vite.teste-permissoes.config.ts'), '--port', String(portaApp), '--strictPort', '--host', '127.0.0.1'], {
  cwd: RAIZ,
  env: { ...process.env, TESTE_PERMISSOES_ENVDIR: pastaEnv, TESTE_PERMISSOES_PORTA: String(portaApp), VITE_SUPABASE_URL: api.base, VITE_SUPABASE_ANON_KEY: api.chaves.anon },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const app = `http://127.0.0.1:${portaApp}`
await new Promise((ok, falha) => {
  const fim = setTimeout(() => falha(new Error('o app não subiu em 90 s')), 90_000)
  const olhar = (b) => {
    const t = b.toString()
    if (/ready in|Local:/i.test(t)) { clearTimeout(fim); ok() }
  }
  vite.stdout.on('data', olhar)
  vite.stderr.on('data', (b) => process.stderr.write(b))
  vite.once('exit', (c) => falha(new Error(`o app parou (código ${c})`)))
})
passo(`o app está no ar em ${app}`)

// ------------------------------------------------------------------ a tabela de logins
const linha = (a, b, c, d) => `  ${a.padEnd(24)} ${b.padEnd(30)} ${c.padEnd(10)} ${d}`
console.log(`\n\x1b[1mAMBIENTE DE TESTE DAS PERMISSÕES\x1b[0m — só neste computador; nada sai daqui.`)
console.log(`  App:      ${app}`)
console.log(`  Servidor: ${api.base}   (o que "teria saído": ${api.base}/local/saidas)\n`)
console.log(linha('Pessoa', 'Login (usuário)', 'Senha', 'Observação'))
const OBS = {
  super: `super admin (o dono): modo espião, só super admin · PIN ${PINS.super}`,
  admin: `admin completo · PIN ${PINS.admin}`,
  adminfin: 'admin com área Financeiro (lista curta)',
  gestor: `gestor da MONTAGEM, time: operador e personalizado · PIN ${PINS.gestor}`,
  pcp: 'Administrativo de PCP e Logística',
  logistica: 'Administrativo da Logística',
  vendedor: 'Vendedor (Comercial e disparo; Interleads falsa)',
  operador: `operador em MONTAGEM e FITAMENTO · PIN ${PINS.operador}`,
  personalizado: `operador MONTAGEM + criar avulso − comentar · PIN ${PINS.personalizado}`,
  rotas: 'Operador de Rotas (equipe de hoje e de amanhã)',
  entregador: 'modo entregador (equipe de hoje e de amanhã)',
  tv: 'modo TV',
  arquivado: 'arquivada: o login tem que ser recusado',
  espia: `operador MONTAGEM + espiar outro setor com o PIN dele, sem ver todos · PIN ${PINS.espia}`,
}
for (const [chave, nome] of PESSOAS) console.log(linha(nome.replace('TESTE ', ''), `teste.${chave}`, SENHA, OBS[chave] ?? ''))
console.log(linha('Tablet da MONTAGEM', `(modo tablet: PIN do setor)`, PIN_SETOR.pin, 'na tela de login, "Entrar no modo tablet"'))
console.log(linha('PIN do setor SECC', '(a Espia espia com ele)', PIN_SETOR_ESPIAR.pin, 'também entra no modo tablet da SECC'))
console.log(`\n  Dados: PCP com ${dados.pcp.length} pedidos (${dados.pcp.map((p) => p.numero).join(', ')}), cards em ${Object.keys(dados.producao).length} setores,`)
console.log(`  rotas de hoje (${dados.rotas.hoje.join(', ')}) e de amanhã (${dados.rotas.amanha.join(', ')}), ${dados.listas.length} listas de disparo, o grupo "TESTE Grupo da Fábrica".`)
console.log(`  Quem é criado pela tela entra com a senha padrão "${SENHA_PADRAO}" (e troca no 1º login).\n`)
// SESSAO-76c: o que cada linha "pulada" da matriz agora tem para testar
const N = dados.novos
console.log(`  \x1b[1mPara as linhas que faltavam\x1b[0m (o guia lista tudo):`)
for (const l of [
  `A-009 peça ${N.chegandoMontagem.numero} chegando na MONTAGEM (pede o parecer); mover da MONTAGEM pede o estado`,
  `A-018 etiquetas "TESTE Urgente" e "TESTE Conferir" · A-061 campo de pedido "TESTE Andar do prédio"`,
  `A-021/031/032/033 card ${N.anexos.numero} (MONTAGEM) com 2 fotos e 1 foto já tirada`,
  `A-026 peça ${N.cancelados[0].numero} cancelada (MONTAGEM › TESTE CANCELADOS) · A-050 aviso do PCP no ${N.cancelados[1].numero}`,
  `A-046 cancelar 976001–976003 ("Entregue vai ao Tiny" ligado; a fila fica no banco) · A-058 ${N.adiantado.numero} Faturado no Tiny, ainda no PCP`,
  `A-063 "usar?" ao liberar 976001–976003 no PCP · A-065 ${N.canceladoTiny.numero} cancelado no Tiny, peça na CNC esperando destino`,
  `A-067/068 os 3 produtos TESTE são móveis no estoque · A-074/075 ${N.devolvido.numero} em decisão pós devolução`,
  `A-091 ${N.parcialPossivel.numero} com 2 peças prontas na rota de hoje · A-093 ${N.parcialFeita.numero} com entrega parcial feita (revogar)`,
  `A-096 ${N.entregaAntiga.numero} entregue há 3 dias · A-097 ${N.entregaDeHoje.numero} entregue hoje, chegou há 10 dias`,
  `A-100 aviso da liderança (peça ${N.avisoLideranca.numero} marcada 🟡) · B-067 tempo "rápida demais" do ${N.tempoDuvidoso.numero} na MONTAGEM`,
]) console.log(`   · ${l}`)
console.log('')

// os PIDs DESTE ambiente (o "desligar" mata só estes — nunca pelo nome)
const PASTA_PID = path.join(RAIZ, '.teste-permissoes')
const ARQ_PID = path.join(PASTA_PID, `${portaApp}.pid`)
await mkdir(PASTA_PID, { recursive: true })
await writeFile(ARQ_PID, JSON.stringify({ pid: process.pid, vite: vite.pid, app, api: api.base, desde: new Date().toISOString() }, null, 1))
console.log(`  Para desligar: npm run teste:permissoes:desligar   (PIDs em .teste-permissoes/${portaApp}.pid)\n`)

let derrubando = false
async function derrubar(codigo = 0) {
  if (derrubando) return
  derrubando = true
  await rm(ARQ_PID, { force: true }).catch(() => null)
  // só o PID do app que ESTE processo subiu (com os filhos dele)
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(vite.pid), '/T', '/F'], { stdio: 'ignore' })
  else vite.kill()
  await api.fechar().catch(() => null)
  await bd.close().catch(() => null)
  process.exit(codigo)
}
desligarPedido = () => derrubar(0)
process.on('SIGINT', () => derrubar(0))
process.on('SIGTERM', () => derrubar(0))

if (CONFERIR) {
  // a prova de que sobe: o login de verdade, a abertura e uma tela, pelo mesmo caminho do navegador
  const r = await fetch(`${api.base}/functions/v1/autenticacao`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${api.chaves.anon}`, apikey: api.chaves.anon },
    body: JSON.stringify({ acao: 'entrar', identificador: 'teste.gestor', senha: SENHA }) })
  const sessao = await r.json()
  const okLogin = r.ok && !!sessao.access_token
  const ab = await fetch(`${api.base}/rest/v1/rpc/plt_fn_abertura`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${sessao.access_token}`, apikey: api.chaves.anon }, body: '{}' })
  const abertura = await ab.json()
  const recusa = await fetch(`${api.base}/functions/v1/autenticacao`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${api.chaves.anon}`, apikey: api.chaves.anon },
    body: JSON.stringify({ acao: 'entrar', identificador: 'teste.arquivado', senha: SENHA }) })
  const pagina = await fetch(app)
  console.log(`  login do gestor: ${okLogin ? 'ok' : `FALHOU ${JSON.stringify(sessao)}`}`)
  console.log(`  abertura do gestor: ${ab.ok ? `ok (${abertura?.perfil?.nome})` : `FALHOU ${JSON.stringify(abertura).slice(0, 200)}`}`)
  console.log(`  login da pessoa arquivada: ${recusa.ok ? 'ENTROU (errado)' : 'recusado (certo)'}`)
  console.log(`  o app responde: ${pagina.ok ? 'ok' : 'FALHOU'}`)

  // As gravações diretas do navegador, pelo mesmo cliente do app (supabase-js, sem pedir a linha de volta):
  // fora do teste passam; dentro do teste, a do Meu Perfil recusa com a frase do modo espião.
  const { createClient } = await import('@supabase/supabase-js')
  const clienteDe = async (login) => {
    const s = await (await fetch(`${api.base}/functions/v1/autenticacao`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${api.chaves.anon}`, apikey: api.chaves.anon },
      body: JSON.stringify({ acao: 'entrar', identificador: login, senha: SENHA }) })).json()
    return createClient(api.base, api.chaves.anon, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${s.access_token}` } }, realtime: { params: {} } })
  }
  const gestor = await clienteDe('teste.gestor')
  const adm = await clienteDe('teste.admin')
  const sup = await clienteDe('teste.super')
  const idDe = (k) => ids[k]
  const direto = [
    ['o tema do Meu Perfil (gestor)', () => gestor.from('plt_usuarios').update({ tema: 'escuro' }).eq('id', idDe('gestor'))],
    ['a fila de prioridade do Meu Painel (gestor)', () => gestor.from('plt_usuarios').update({ fila_prioridade: [] }).eq('id', idDe('gestor'))],
    ['uma visão salva do painel (super)', () => sup.from('plt_visualizacoes').insert({ usuario_id: idDe('super'), nome: 'TESTE visão', configuracao: {} })],
    ['apagar a visão salva (super)', () => sup.from('plt_visualizacoes').delete().eq('nome', 'TESTE visão')],
    ['renomear um caminhão (admin)', () => adm.from('plt_caminhoes').update({ nome: 'TESTE Baú 1' }).eq('placa', 'TST7A60')],
    ['mexer num setor (admin)', () => adm.from('plt_setores').update({ ativo: true }).eq('id', setor.montagem)],
  ]
  // SESSAO-76c: o armário (enviar e baixar, como a tela) e a gravação em lote do supabase-js
  const vend = await clienteDe('teste.vendedor')
  const png = new Blob([arquivos[0].dados], { type: 'image/png' })
  const cardFotos = dados.novos.anexos.card
  direto.push(
    ['enviar uma foto a um card (gestor)', () => gestor.storage.from('plt-anexos').upload(`${cardFotos}/conferir-76.png`, png, { contentType: 'image/png', upsert: false })],
    ['baixar a foto semeada do card (gestor)', async () => {
      const foto = arquivos.find((a) => a.bucket === 'plt-anexos' && a.nome.startsWith(`${cardFotos}/`) && !a.nome.includes('/mini/'))
      const { data, error } = await gestor.storage.from('plt-anexos').createSignedUrl(foto.nome, 60)
      if (error) return { error }
      const r = await fetch(data.signedUrl.startsWith('http') ? data.signedUrl : `${api.base}/storage/v1${data.signedUrl}`)
      return { error: r.ok && (await r.arrayBuffer()).byteLength === foto.dados.length ? null : { message: `baixou ${r.status}` } }
    }],
    ['gravar membros em lote, sem repetir (vendedor)', async () => {
      const { error, count } = await vend.from('listas_disparo_membros')
        .upsert([{ lista_id: dados.listas[0], telefone: '84999997610', nome_cliente: 'TESTE Cliente Maria' }, { lista_id: dados.listas[0], telefone: '84999997699', nome_cliente: 'TESTE Cliente Novo' }],
          { onConflict: 'lista_id,telefone', ignoreDuplicates: true, count: 'exact' })
      return { error: error ?? (count === 1 ? null : { message: `entraram ${count}, era 1` }) }
    }],
  )
  let diretoOk = true
  for (const [oque, f] of direto) {
    const { error } = await f()
    if (error) diretoOk = false
    console.log(`  gravação direta, fora do teste — ${oque}: ${error ? `FALHOU (${error.message})` : 'ok'}`)
  }
  await sup.rpc('plt_fn_espiao_abrir')
  const dentro = await sup.from('plt_usuarios').update({ tema: 'escuro' }).eq('id', idDe('super'))
  const recusaCerta = /No modo espião só dá para mexer/.test(dentro.error?.message ?? '')
  console.log(`  o tema de dentro de um teste: ${recusaCerta ? 'recusado com a frase do modo espião (certo)' : `ERRADO (${dentro.error?.message ?? 'gravou'})`}`)
  await derrubar(okLogin && ab.ok && !recusa.ok && pagina.ok && diretoOk && recusaCerta ? 0 : 1)
}
