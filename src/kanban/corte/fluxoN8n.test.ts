// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * SESSAO-96 — o fluxo do n8n que leva os projetos de corte do FACTORY até a porta,
 * conferido SEM n8n (como os da gravação): ligações certas, só leitura no Drive,
 * não guarda execução, nada de e-mail, senha ou chave dentro, e o código dos nós
 * "Code" rodado com entradas simuladas. Importar e ativar fica com o dono (handoff).
 */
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
const FLUXO = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../../_docs/Fabrica n8n/domoby-factory-cortes.json'), 'utf8'),
) as Fluxo
const no = (nome: string) => FLUXO.nodes.find((n) => n.name === nome)!

/** Roda o código de um nó Code com o $input, o $('Nó') e a memória do fluxo simulados. */
function rodar(
  nome: string,
  entrada: Array<{ json: Record<string, unknown> }>,
  outros: Record<string, unknown> = {},
  memoria: Record<string, unknown> = {},
) {
  const $input = { first: () => entrada[0], all: () => entrada }
  const $ = (n: string) => ({ first: () => ({ json: outros[n] }) })
  const $getWorkflowStaticData = () => memoria
  return new Function('$input', '$', '$getWorkflowStaticData', no(nome).parameters.jsCode as string)(
    $input,
    $,
    $getWorkflowStaticData,
  ) as Array<{ json: Record<string, unknown> }>
}

describe('o fluxo do n8n dos projetos de corte (arquivo para importar)', () => {
  it('todas as ligações apontam para nós que existem, numa linha só, do relógio do n8n até guardar a hora', () => {
    const nomes = new Set(FLUXO.nodes.map((n) => n.name))
    for (const [de, c] of Object.entries(FLUXO.connections)) {
      expect(nomes.has(de)).toBe(true)
      for (const saida of c.main) for (const x of saida) expect(nomes.has(x.node)).toBe(true)
    }
    const ordem: string[] = []
    let atual: string | undefined = 'A cada 10 minutos'
    while (atual) {
      ordem.push(atual)
      atual = FLUXO.connections[atual]?.main[0]?.[0]?.node
    }
    expect(ordem).toEqual([
      'A cada 10 minutos',
      'Configuração (preencha)',
      'Lembrar a última vez',
      'Listar a pasta Projetos',
      'Achar os projetos mudados',
      'Baixar as pastas da tela',
      'Escolher o que mandar',
      'Baixar o projeto',
      'Mandar para a porta',
      'Guardar a hora',
    ])
  })

  it('só leitura no Drive: todo pedido ao Google é GET; a escrita é só na porta da plataforma, com a chave no cabeçalho', () => {
    const doGoogle = FLUXO.nodes.filter((n) => JSON.stringify(n.parameters).includes('googleapis.com'))
    expect(doGoogle).toHaveLength(4)
    for (const n of doGoogle) {
      expect(n.parameters.method).toBe('GET')
      expect(n.credentials?.googleDriveOAuth2Api).toBeDefined()
    }
    const porta = no('Mandar para a porta')
    expect(porta.parameters.method).toBe('POST')
    expect(String(porta.parameters.url)).toBe('={{ $env.SUPABASE_FABRICA_URL }}/functions/v1/api/cortes')
    expect(porta.parameters.genericAuthType).toBe('httpHeaderAuth')
    expect(porta.credentials?.httpHeaderAuth).toBeDefined()
    expect(JSON.stringify(porta.parameters)).toContain('X-Factory-Pasta')
    expect(JSON.stringify(porta.parameters)).toContain('X-Factory-Hora')
    // nenhum nó apaga, move ou renomeia nada no Drive
    expect(JSON.stringify(FLUXO)).not.toMatch(/"method":"(DELETE|PATCH|PUT)"/)
  })

  it('nada de e-mail, senha ou chave dentro; credenciais só pelo nome (o dono escolhe na importação)', () => {
    const texto = JSON.stringify(FLUXO)
    expect(texto).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i)
    expect(texto).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}|sk_[a-z0-9]|AIza[0-9A-Za-z_-]{10,}|pltk_[a-z0-9]{6,}/i)
    expect(texto).not.toMatch(/https:\/\/[a-z0-9]+\.supabase\.co/)
    for (const n of FLUXO.nodes) for (const c of Object.values(n.credentials ?? {})) expect(c.id).toBe('')
  })

  it('não guarda as execuções (o projeto da Minimarcenaria tem nome de cliente)', () => {
    expect(FLUXO.settings.saveDataSuccessExecution).toBe('none')
    expect(FLUXO.settings.saveDataErrorExecution).toBe('none')
    expect(FLUXO.settings.saveManualExecutions).toBe(false)
  })

  it('lembrar: sem o id da pasta, para com o que fazer; na primeira vez olha desde o começo; depois, da última hora guardada', () => {
    expect(() => rodar('Lembrar a última vez', [{ json: { pasta_projetos_id: '' } }])).toThrow(/id da pasta Projetos/)
    const primeira = rodar('Lembrar a última vez', [{ json: { pasta_projetos_id: '1AbCdEfGhIjKlMnOp' } }])[0].json
    expect(primeira.desde).toBe('2000-01-01T00:00:00Z')
    const depois = rodar('Lembrar a última vez', [{ json: { pasta_projetos_id: '1AbCdEfGhIjKlMnOp' } }], {}, { ultimo: '2026-12-23T22:00:00.000Z' })[0].json
    expect(depois.desde).toBe('2026-12-23T22:00:00.000Z')
  })

  it('escolher: só o .factorypcp de uma pasta de projeto dentro de Projetos, com a pasta da tela do FACTORY', () => {
    const saida = rodar('Escolher o que mandar', [{ json: {} }], {
      'Achar os projetos mudados': {
        body: {
          files: [
            { id: 'a', name: '0069 14218.factorypcp', parents: ['p69'], modifiedTime: '2026-12-23T19:51:00Z', size: '50222' },
            { id: 'b', name: '0038 Minimarcenaria 16 12 FINAL.factorypcp', parents: ['p38'], modifiedTime: '2026-12-12T16:36:00Z', size: '794515' },
            { id: 'c', name: 'outro.factorypcp', parents: ['fora-da-pasta'], modifiedTime: '2026-12-23T00:00:00Z', size: '10' },
            { id: 'd', name: '.aberto-PC.json', parents: ['p54'], modifiedTime: '2026-12-23T00:00:00Z', size: '78' },
            { id: 'e', name: '0099 enorme.factorypcp', parents: ['p69'], modifiedTime: '2026-12-23T00:00:00Z', size: String(5 * 1024 * 1024) },
          ],
        },
      },
      'Listar a pasta Projetos': {
        body: {
          files: [
            { id: 'p69', name: '0069 14218', mimeType: 'application/vnd.google-apps.folder' },
            { id: 'p38', name: '0038 Minimarcenaria 16 12 FINAL', mimeType: 'application/vnd.google-apps.folder' },
            { id: 'p54', name: '0054 Mini marcenaria 28 12 pt1', mimeType: 'application/vnd.google-apps.folder' },
            { id: 'j', name: 'factory_pcp_pastas.json', mimeType: 'application/json' },
          ],
        },
      },
      'Baixar as pastas da tela': {
        body: JSON.stringify({
          versao: 1,
          pastas: [
            { id: 'p1', nome: 'Minimarcenaria', pai: '' },
            { id: 'p4', nome: 'Acrivan', pai: '' },
            { id: 'p6', nome: 'Moveis', pai: 'p4' },
          ],
          onde: { 'proj/0038': 'p1', 'proj/0069': 'p6' },
        }),
      },
    })
    expect(saida.map((s) => s.json)).toEqual([
      { id: 'a', codigo: '0069', pasta: 'Acrivan/Moveis', hora: '2026-12-23T19:51:00Z' },
      { id: 'b', codigo: '0038', pasta: 'Minimarcenaria', hora: '2026-12-12T16:36:00Z' },
    ])
  })

  it('guardar: tudo certo → guarda a hora; 429, 5xx ou rede → não guarda (a próxima volta manda de novo); recusado → erro sem nome de projeto', () => {
    const lembrar = { 'Lembrar a última vez': { agora: '2026-12-24T03:00:00.000Z' } }
    const memoria: Record<string, unknown> = {}
    rodar('Guardar a hora', [{ json: { statusCode: 201, body: { situacao: 'nova_versao' } } }, { json: { statusCode: 200, body: { situacao: 'repetido' } } }], lembrar, memoria)
    expect(memoria.ultimo).toBe('2026-12-24T03:00:00.000Z')

    const m2: Record<string, unknown> = { ultimo: 'antes' }
    expect(() => rodar('Guardar a hora', [{ json: { statusCode: 503 } }], lembrar, m2)).toThrow()
    expect(m2.ultimo).toBe('antes')

    const m3: Record<string, unknown> = { ultimo: 'antes' }
    let mensagem = ''
    try {
      rodar('Guardar a hora', [{ json: { statusCode: 422, body: { erro: 'O arquivo não é JSON válido' } } }], lembrar, m3)
    } catch (e) {
      mensagem = (e as Error).message
    }
    expect(mensagem).toContain('recusados')
    expect(m3.ultimo).toBe('2026-12-24T03:00:00.000Z')
  })

  it('a porta recebe um projeto por vez, devagar (o limite da porta é 60 por minuto)', () => {
    const opcoes = no('Mandar para a porta').parameters.options as { batching: { batch: { batchSize: number; batchInterval: number } } }
    expect(opcoes.batching.batch.batchSize).toBe(1)
    expect(opcoes.batching.batch.batchInterval).toBeGreaterThanOrEqual(1000)
  })
})
