/**
 * VITRINE DA SESSAO-64 — o "Google Drive + n8n" FALSO, local, para testar a
 * gravação de ponta a ponta na mesa (nunca vai para o site: só roda à mão).
 *
 *   node vitrine-s64/servidorGoogleFalso.ts <porta> <pasta-de-saída>
 *
 * · POST /abrir      (faz o papel do n8n "abrir sessão"): nasce a sessão
 *                    retomável com o nome do arquivo → { sessao }
 * · PUT  /upload/drive/v3/files?…upload_id=…  (a sessão retomável, com as
 *                    regras do Google: partes múltiplas de 256 kB, 308 + Range,
 *                    "bytes *\/*" para perguntar, 200 + id no fim). Ao fechar,
 *                    o arquivo é GRAVADO NO DISCO da mesa, na pasta de saída.
 * · POST /concluir   (o n8n "concluir"): registra o "e-mail" que sairia
 * · POST /parte      (o plano B: a parte passa pelo "n8n")
 * · POST /expirar     as sessões somem (o envio recebe 404: gravação interrompida)
 * · POST /derrubar?n=3  os próximos 3 pedidos de envio caem (prova da retomada)
 * · GET  /estado     o que aconteceu (sessões, pedidos, e-mails)
 *
 * CORS como o do Google: a origem do site é aceita e o cabeçalho Range fica
 * legível para o navegador.
 */
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { GoogleSimulado } from '../src/chat/chamadas/gravacao/googleSimulado.ts'

const porta = Number(process.argv[2] ?? 8764)
const saida = process.argv[3] ?? path.resolve('gravacoes-vitrine')
mkdirSync(saida, { recursive: true })
const google = new GoogleSimulado(`http://127.0.0.1:${porta}`)
const emails: unknown[] = []
const gravados: Array<{ arquivo: string; bytes: number }> = []

const cors = (origem: string | undefined) => ({
  'Access-Control-Allow-Origin': origem ?? '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, content-range, x-plt-sessao, x-plt-faixa',
  'Access-Control-Expose-Headers': 'Range, Location',
})

createServer(async (req, res) => {
  const partes: Buffer[] = []
  for await (const p of req) partes.push(p as Buffer)
  const corpo = new Uint8Array(Buffer.concat(partes))
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${porta}`)
  const h = cors(req.headers.origin)
  const json = (status: number, dados: unknown) => {
    res.writeHead(status, { ...h, 'Content-Type': 'application/json' })
    res.end(JSON.stringify(dados))
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, h)
    return res.end()
  }
  if (url.pathname === '/abrir') {
    const b = JSON.parse(Buffer.from(corpo).toString('utf8')) as {
      nome_arquivo: string
      mime: string
      origem?: string
    }
    return json(200, { sessao: google.abrir(b.nome_arquivo, b.mime, b.origem ?? null) })
  }
  if (url.pathname === '/expirar') {
    // todas as sessões somem: o próximo envio recebe 404 (a gravação é interrompida)
    google.sessoes.clear()
    return json(200, { ok: true })
  }
  if (url.pathname === '/derrubar') {
    google.cair(Number(url.searchParams.get('n') ?? 3))
    return json(200, { ok: true })
  }
  if (url.pathname === '/concluir') {
    const b = JSON.parse(Buffer.from(corpo).toString('utf8'))
    emails.push({ quando: new Date().toISOString(), ...b })
    return json(200, {
      arquivo_id: b.arquivo_id,
      link: `https://drive.google.com/file/d/${b.arquivo_id}/view`,
    })
  }
  if (url.pathname === '/estado') {
    return json(200, {
      sessoes: [...google.sessoes.values()].map((s) => ({ ...s, partes: s.partes.length })),
      emails,
      gravados,
    })
  }
  const responder = (metodo: string, faixa: string | null, sessao: string) => {
    const r = google.responder(metodo, sessao, { 'content-range': faixa }, corpo)
    const id = /upload_id=([^&]+)/.exec(sessao)?.[1] ?? ''
    const s = google.sessoes.get(id)
    if (s?.arquivoId && !gravados.some((g) => g.arquivo.includes(s.id))) {
      const arquivo = path.join(saida, `${s.id} - ${s.nome.replace(/[\\/:*?"<>|]/g, '_')}`)
      writeFileSync(arquivo, google.arquivo(id))
      gravados.push({ arquivo, bytes: s.guardado })
      console.log(`gravado no disco: ${arquivo} (${s.guardado} bytes)`)
    }
    return r
  }
  if (url.pathname === '/parte') {
    // o plano B: a "função + n8n" repassam ao Google e devolvem o que ele disse
    const r = responder(
      'PUT',
      String(req.headers['x-plt-faixa'] ?? ''),
      String(req.headers['x-plt-sessao'] ?? ''),
    )
    if (r.perdida) return json(502, { erro: 'caiu' })
    const m = /bytes=0-(\d+)/.exec(r.cabecalhos.Range ?? '')
    return json(200, {
      status: r.status,
      recebido_ate: m ? Number(m[1]) + 1 : null,
      arquivo_id: r.corpo ? ((JSON.parse(r.corpo) as { id?: string }).id ?? null) : null,
    })
  }
  if (url.pathname.startsWith('/upload/')) {
    const r = responder(
      req.method ?? 'PUT',
      (req.headers['content-range'] as string) ?? null,
      url.toString(),
    )
    if (r.perdida) {
      req.socket.destroy() // a "rede" caiu: o navegador vê falha de rede
      return
    }
    res.writeHead(r.status, {
      ...h,
      ...r.cabecalhos,
      ...(r.corpo ? { 'Content-Type': 'application/json' } : {}),
    })
    return res.end(r.corpo ?? undefined)
  }
  json(404, { erro: 'nada aqui' })
}).listen(porta, '127.0.0.1', () =>
  console.log(`Google falso em http://127.0.0.1:${porta} → ${saida}`),
)
