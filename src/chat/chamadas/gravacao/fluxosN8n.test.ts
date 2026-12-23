// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * SESSAO-64 — os 3 fluxos do n8n da gravação, conferidos SEM n8n: o arquivo
 * importável (ligações, configuração de não guardar execuções, nada de
 * e-mail/senha/chave dentro) e o código de cada nó "Code" rodado com entradas
 * simuladas. Importar e rodar no n8n de verdade fica com o dono (handoff).
 */
const PASTA = path.resolve(__dirname, '../../../../_docs/Fabrica n8n')
interface No {
  name: string
  type: string
  parameters: Record<string, unknown>
  credentials?: Record<string, { id: string; name: string }>
}
interface Fluxo {
  name: string
  nodes: No[]
  connections: Record<string, { main: Array<Array<{ node: string }>> }>
  settings: Record<string, unknown>
}
const ler = (f: string) => JSON.parse(readFileSync(path.join(PASTA, f), 'utf8')) as Fluxo
const ABRIR = ler('domoby-gravacao-abrir-sessao.json')
const CONCLUIR = ler('domoby-gravacao-concluir.json')
const PARTE = ler('domoby-gravacao-repassar-parte.json')

/** Roda o código de um nó Code com o $input e o $('Nó') simulados. */
function rodar(
  f: Fluxo,
  nome: string,
  entrada: Record<string, unknown>,
  outros: Record<string, unknown> = {},
) {
  const no = f.nodes.find((n) => n.name === nome)!
  const $input = { first: () => entrada }
  const $ = (n: string) => ({ first: () => ({ json: outros[n] }) })
  return new Function('$input', '$', no.parameters.jsCode as string)($input, $) as Array<{
    json: Record<string, unknown>
  }>
}

describe('os fluxos do n8n da gravação (arquivos para importar)', () => {
  it('os 3 existem, todas as ligações apontam para nós que existem, e o webhook é protegido pelo segredo', () => {
    for (const f of [ABRIR, CONCLUIR, PARTE]) {
      const nomes = new Set(f.nodes.map((n) => n.name))
      for (const [de, c] of Object.entries(f.connections)) {
        expect(nomes.has(de)).toBe(true)
        for (const saida of c.main) for (const x of saida) expect(nomes.has(x.node)).toBe(true)
      }
      const w = f.nodes.find((n) => n.type === 'n8n-nodes-base.webhook')!
      expect(w.parameters.authentication).toBe('headerAuth')
      expect(String(w.parameters.path)).toMatch(/^plt-gravacao\/(abrir|concluir|parte)$/)
    }
  })

  it('nada de e-mail, senha ou chave dentro; credenciais só pelo nome (o dono escolhe na importação)', () => {
    for (const f of [ABRIR, CONCLUIR, PARTE]) {
      const texto = JSON.stringify(f)
      expect(texto).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i)
      expect(texto).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}|sk_[a-z0-9]|AIza[0-9A-Za-z_-]{10,}/)
      for (const n of f.nodes)
        for (const c of Object.values(n.credentials ?? {})) expect(c.id).toBe('')
    }
  })

  it('não guarda os dados das execuções que deram certo; o de partes binárias não guarda nenhuma', () => {
    expect(ABRIR.settings.saveDataSuccessExecution).toBe('none')
    expect(CONCLUIR.settings.saveDataSuccessExecution).toBe('none')
    expect(PARTE.settings.saveDataSuccessExecution).toBe('none')
    expect(PARTE.settings.saveDataErrorExecution).toBe('none')
  })

  it('abrir: confere o pedido e passa a ORIGEM do site ao Google', () => {
    const ok = rodar(ABRIR, 'Conferir o pedido', {
      json: {
        body: {
          gravacao_id: 1,
          nome_arquivo: 'a.mp4',
          pasta_mes: '2026-12',
          mime: 'video/mp4',
          origem: 'https://sistema-domoby.vercel.app',
        },
      },
    })
    expect(ok[0].json.origem).toBe('https://sistema-domoby.vercel.app')
    expect(() =>
      rodar(ABRIR, 'Conferir o pedido', { json: { body: { gravacao_id: 1, mime: 'text/html' } } }),
    ).toThrow()
    const s = ABRIR.nodes.find((n) => n.name === 'Abrir a sessão de envio no Drive')!
    expect(JSON.stringify(s.parameters)).toContain('"name":"Origin"')
    expect(
      rodar(ABRIR, 'Ler o endereço da sessão', {
        json: { statusCode: 200, headers: { location: 'https://www.googleapis.com/upload/x' } },
      })[0].json.sessao,
    ).toBe('https://www.googleapis.com/upload/x')
  })

  it('concluir: pronto → id; interrompida com dados → fecha com o que chegou; sem nada → nada', () => {
    const d = (r: Record<string, unknown>) =>
      rodar(CONCLUIR, 'Decidir: pronto ou fechar com o que chegou', { json: r })[0].json
    expect(d({ statusCode: 200, body: { id: 'abc' } })).toMatchObject({
      arquivo_id: 'abc',
      fechar: false,
    })
    expect(d({ statusCode: 308, headers: { range: 'bytes=0-1048575' } })).toMatchObject({
      fechar: true,
      total: 1048576,
    })
    expect(d({ statusCode: 308, headers: {} })).toMatchObject({ fechar: false, nada: true })
    expect(() => d({ statusCode: 404 })).toThrow()
  })

  it('concluir: o e-mail escapa o que veio de fora (nome com <script> não vira HTML)', () => {
    const e = rodar(
      CONCLUIR,
      'Montar o e-mail',
      { json: {} },
      {
        'O arquivo': {
          arquivo_id: 'arquivo_123456',
          destino: 'x@y.com',
          video: true,
          iniciada_em: '2026-12-01T17:05:00Z',
          duracao_s: 125,
          gravada_por: '<script>alert(1)</script>',
          participantes: ['Ana', 'Bia'],
          titulo: 'Montagem',
          compartilhar: true,
        },
        'Ler o arquivo (nome e link)': {
          body: {
            name: '2026-12-01 14h05 · Montagem · vídeo.mp4',
            webViewLink: 'https://drive.google.com/file/d/arquivo_123456/view',
          },
        },
      },
    )[0].json
    expect(String(e.html)).toContain('&lt;script&gt;')
    expect(String(e.html)).not.toContain('<script>')
    expect(String(e.html)).toContain('2 min')
    expect(String(e.html)).toContain('Compartilhados comigo')
    expect(e.para).toBe('x@y.com')
  })

  it('parte (plano B): só repassa a sessão do Google, com a faixa certa', () => {
    const cab = (sessao: string, faixa: string) => ({
      json: { headers: { 'x-plt-sessao': sessao, 'x-plt-faixa': faixa } },
      binary: {},
    })
    expect(
      rodar(
        PARTE,
        'Conferir a parte',
        cab('https://www.googleapis.com/upload/drive/v3/files?upload_id=1', 'bytes 0-262143/*'),
      )[0].json.tem_dados,
    ).toBe(true)
    expect(
      rodar(
        PARTE,
        'Conferir a parte',
        cab('https://www.googleapis.com/upload/drive/v3/files?upload_id=1', 'bytes */*'),
      )[0].json.tem_dados,
    ).toBe(false)
    expect(() =>
      rodar(PARTE, 'Conferir a parte', cab('http://169.254.169.254/', 'bytes */*')),
    ).toThrow()
    expect(() =>
      rodar(
        PARTE,
        'Conferir a parte',
        cab('https://www.googleapis.com/upload/drive/v3/files?x', 'bytes 0-1/2; rm'),
      ),
    ).toThrow()
  })
})

describe('SESSAO-68 · o fluxo do código de confirmação (e-mail de fora)', () => {
  const CODIGO = ler('domoby-gravacao-codigo.json')

  it('existe, ligações certas, webhook com o segredo, credenciais só pelo nome, nada de e-mail ou chave dentro', () => {
    const nomes = new Set(CODIGO.nodes.map((n) => n.name))
    for (const [de, c] of Object.entries(CODIGO.connections)) {
      expect(nomes.has(de)).toBe(true)
      for (const saida of c.main) for (const x of saida) expect(nomes.has(x.node)).toBe(true)
    }
    const w = CODIGO.nodes.find((n) => n.type === 'n8n-nodes-base.webhook')!
    expect(w.parameters.authentication).toBe('headerAuth')
    expect(w.parameters.path).toBe('plt-gravacao/codigo')
    const texto = JSON.stringify(CODIGO)
    expect(texto).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i)
    expect(texto).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}|sk_[a-z0-9]|AIza[0-9A-Za-z_-]{10,}/)
    for (const n of CODIGO.nodes) for (const c of Object.values(n.credentials ?? {})) expect(c.id).toBe('')
    expect(CODIGO.nodes.some((n) => n.type === 'n8n-nodes-base.gmail')).toBe(true)
  })

  it('o código NUNCA fica guardado nas execuções do n8n (nem nas que dão erro)', () => {
    expect(CODIGO.settings.saveDataSuccessExecution).toBe('none')
    expect(CODIGO.settings.saveDataErrorExecution).toBe('none')
  })

  it('monta o e-mail "Seu código … vale 10 minutos"; recusa pedido torto; "conferir" não manda e-mail', () => {
    const ok = rodar(CODIGO, 'Conferir o pedido', {
      json: { body: { email: 'fulano@gmail.com', codigo: '012345', validade_min: 10 } },
    })[0].json
    expect(ok.conferir).toBe(false)
    expect(ok.para).toBe('fulano@gmail.com')
    expect(String(ok.html)).toContain('Seu código para receber a gravação da chamada: ')
    expect(String(ok.html)).toContain('012345')
    expect(String(ok.html)).toContain('vale 10 minutos')
    expect(() => rodar(CODIGO, 'Conferir o pedido', { json: { body: { email: 'x@gmail', codigo: '012345' } } })).toThrow()
    expect(() => rodar(CODIGO, 'Conferir o pedido', { json: { body: { email: 'x@gmail.com', codigo: '12a456' } } })).toThrow()
    expect(rodar(CODIGO, 'Conferir o pedido', { json: { body: { conferir: true } } })[0].json).toEqual({ conferir: true })
  })
})

describe('SESSAO-72 · a conversão da voz (WebM → MP4), preparada e DESLIGADA', () => {
  const CONVERTER = ler('domoby-gravacao-converter-mp4.json')
  it('o fluxo de conversão: ligações certas, nada de segredo dentro, não guarda execuções', () => {
    const nomes = new Set(CONVERTER.nodes.map((n) => n.name))
    for (const [de, c] of Object.entries(CONVERTER.connections)) {
      expect(nomes.has(de)).toBe(true)
      for (const saida of c.main) for (const x of saida) expect(nomes.has(x.node)).toBe(true)
    }
    const texto = JSON.stringify(CONVERTER)
    expect(texto).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i)
    for (const n of CONVERTER.nodes) for (const c of Object.values(n.credentials ?? {})) expect(c.id).toBe('')
    expect(CONVERTER.settings.saveDataSuccessExecution).toBe('none')
    expect(CONVERTER.settings.saveDataErrorExecution).toBe('none')
    // sem recomprimir (mesmo tamanho) e no MESMO arquivo do Drive (o link do e-mail continua valendo)
    expect(texto).toMatch(/-c copy -movflags \+faststart/)
    expect(texto).toMatch(/upload\/drive\/v3\/files\/' \+ .*uploadType=media/)
  })
  it('só converte WebM com id e nome conferidos (vídeo em MP4 e pedido estranho: nada)', () => {
    const r = rodar(CONVERTER, 'Só WebM (a voz)', { json: { arquivo_id: 'abcDEF123_-xyz', nome: '2026-12-04 05h59 · Grupo · voz.webm' } })
    expect(r[0].json).toEqual({ arquivo_id: 'abcDEF123_-xyz', nome_mp4: '2026-12-04 05h59 · Grupo · voz.mp4', tmp: '/tmp/plt-gravacao-abcDEF123_-xyz' })
    expect(rodar(CONVERTER, 'Só WebM (a voz)', { json: { arquivo_id: 'abcDEF123_-xyz', nome: 'x · vídeo.mp4' } })).toEqual([])
    expect(rodar(CONVERTER, 'Só WebM (a voz)', { json: { arquivo_id: 'a; rm -rf /', nome: 'x.webm' } })).toEqual([])
  })
  it('no fluxo concluir, o passo que chama a conversão vem DEPOIS de responder e está DESLIGADO', () => {
    const no = CONCLUIR.nodes.find((n) => n.name === 'Converter para MP4 (desligado)') as No & { disabled?: boolean }
    expect(no.type).toBe('n8n-nodes-base.executeWorkflow')
    expect(no.disabled).toBe(true)
    expect(CONCLUIR.connections['Responder com o arquivo'].main[0][0].node).toBe('Converter para MP4 (desligado)')
  })
})
