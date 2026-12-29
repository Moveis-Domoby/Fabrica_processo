// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  canonicoCorte,
  classificar,
  ehFalha,
  gunzipCorte,
  gzipCorte,
  impressaoDoProjeto,
  lerProjeto,
  nomeDoMaterial,
  porNoLugar,
  receberProjeto,
  type PortaDoCorte,
  type ProjetoLido,
} from '../../../supabase/functions/_shared/projeto-factory.ts'
import { decidirEscopo, type Escopo } from '../../../supabase/functions/api/escopo.ts'

/**
 * SESSAO-96 — o leitor do projeto de corte do FACTORY (o mesmo da porta e do
 * roteiro do PC), com os dois projetos de verdade dos anexos (pedidos 14218 e
 * 14214). Os números batem com o LEIA.md dos anexos.
 */
const EXEMPLOS = path.resolve(__dirname, '../../../scripts/factory/cortes/exemplos')
const ler = (f: string) => JSON.parse(readFileSync(path.join(EXEMPLOS, f), 'utf8')) as Record<string, unknown>
const P14218 = ler('0069-14218.factorypcp.json')
const P14214 = ler('0068-14214-e-nicho-duplo.factorypcp.json')
const lido = (j: unknown) => {
  const r = lerProjeto(j)
  if (ehFalha(r)) throw new Error(r.erro)
  return r
}
const soma = (p: ProjetoLido, m: 'cnc' | 'sec') =>
  p.chapas.filter((c) => c.maquina === m).reduce((s, c) => s + c.pecas, 0)
const clonar = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

describe('o projeto do FACTORY: os números batem com o LEIA.md', () => {
  it('14218: 1 chapa na CNC (uma sobra) com 10 peças + 1 na seccionadora com 1; 14 min previstos', () => {
    const p = lido(P14218)
    expect(p.cod).toBe('0069')
    const cnc = p.chapas.filter((c) => c.maquina === 'cnc')
    const sec = p.chapas.filter((c) => c.maquina === 'sec')
    expect(cnc).toHaveLength(1)
    expect(cnc[0].sobra).toBe(true)
    expect(sec).toHaveLength(1)
    expect(soma(p, 'cnc')).toBe(10)
    expect(soma(p, 'sec')).toBe(1)
    expect(Math.round((p.tempo_total_s ?? 0) / 60)).toBe(14)
    expect(cnc[0].tempo_s).toBe(p.tempo_total_s)
    expect(p.aferido).toBe(false)
  })

  it('14214: 4 chapas na CNC (uma é sobra) com 49 peças + 1 na seccionadora com 7; 58 min; 4 móveis (3 com o mesmo nome)', () => {
    const p = lido(P14214)
    const cnc = p.chapas.filter((c) => c.maquina === 'cnc')
    expect(cnc).toHaveLength(4)
    expect(cnc.filter((c) => c.sobra)).toHaveLength(1)
    expect(p.chapas.filter((c) => c.maquina === 'sec')).toHaveLength(1)
    expect(soma(p, 'cnc')).toBe(49)
    expect(soma(p, 'sec')).toBe(7)
    expect(Math.round((p.tempo_total_s ?? 0) / 60)).toBe(58)
    // a soma das chapas é o total do FACTORY (operação + carregar cada chapa)
    expect(Math.round(cnc.reduce((s, c) => s + (c.tempo_s ?? 0), 0))).toBe(Math.round(p.tempo_total_s ?? 0))
    expect(p.moveis).toHaveLength(4)
    expect(p.moveis.filter((m) => m.nome === 'Armário Alto com Lateral Passante')).toHaveLength(3)
    // a chave do móvel é o começo do v3, e é ela que separa os três módulos
    expect(new Set(p.moveis.map((m) => m.chave)).size).toBe(4)
    expect(p.chapas.every((c) => c.moveis.every((k) => p.moveis.some((m) => m.chave === k)))).toBe(true)
  })

  it('chapa sem peça existe no arquivo e não conta; a ordem segue o plano e o número é o do FACTORY', () => {
    const p = lido(P14218)
    expect(p.chapas.every((c) => c.pecas > 0)).toBe(true)
    expect(p.chapas.map((c) => `${c.maquina}${c.ordem}`)).toEqual(['cnc1', 'sec1'])
  })

  it('o desenho: cada peça da chapa com o contorno no lugar, o giro e o lado; o pesado é pequeno', async () => {
    const p = lido(P14214)
    const total = p.desenho.chapas.reduce((s, c) => s + c.pecas.length, 0)
    expect(total).toBe(56)
    for (const c of p.desenho.chapas)
      for (const pc of c.pecas) {
        expect(pc.cont.length).toBeGreaterThanOrEqual(3)
        expect(p.desenho.pecas[pc.id]).toBeDefined()
        // dentro da chapa
        for (const [x, y] of pc.cont) {
          expect(x).toBeGreaterThanOrEqual(-1)
          expect(y).toBeGreaterThanOrEqual(-1)
          expect(x).toBeLessThanOrEqual(c.largura + 1)
          expect(y).toBeLessThanOrEqual(c.altura + 1)
        }
      }
    expect(p.desenho.chapas.some((c) => c.pecas.some((pc) => pc.lado === 'B'))).toBe(true)
    const gz = await gzipCorte(canonicoCorte(p.desenho))
    expect(gz.length).toBeLessThan(20 * 1024)
    expect(JSON.parse(await gunzipCorte(gz))).toEqual(JSON.parse(canonicoCorte(p.desenho)))
  })

  it('a conta do lugar é a do FACTORY: confere com o contorno que ele grava (giro, deslocamento e o lado B espelhado)', () => {
    let conferidas = 0
    for (const j of [P14218, P14214]) {
      const planos = (j.projeto as { estado: { planos: Record<string, { pecas: Record<string, { cont: [number, number][] }>; grupos: { chapas: { pecas: { id: string; ang: number; dx: number; dy: number; lado: 'A' | 'B'; _g?: { cont: [number, number][] } }[] }[] }[] }> } }).estado.planos
      for (const pl of Object.values(planos))
        for (const g of pl.grupos)
          for (const c of g.chapas)
            for (const pc of c.pecas) {
              if (!pc._g?.cont) continue
              const calc = porNoLugar(pl.pecas[pc.id].cont, pc.ang, pc.dx, pc.dy, pc.lado)
              calc.forEach(([x, y], i) => {
                expect(Math.abs(x - pc._g!.cont[i][0])).toBeLessThan(0.6)
                expect(Math.abs(y - pc._g!.cont[i][1])).toBeLessThan(0.6)
              })
              conferidas += 1
            }
    }
    expect(conferidas).toBe(67)
  })

  it('sem o contorno no lugar (projetos antigos), a peça é posta no lugar pela mesma conta', () => {
    const j = clonar(P14218)
    const pl = (j.projeto as { estado: { planos: { cnc: { grupos: { chapas: { pecas: { _g?: unknown }[] }[] }[] } } } }).estado.planos.cnc
    const original = lido(P14218).desenho.chapas[0].pecas[0].cont
    delete pl.grupos[0].chapas[0].pecas[0]._g
    const p = lido(j)
    p.desenho.chapas[0].pecas[0].cont.forEach(([x, y], i) => {
      expect(Math.abs(x - original[i][0])).toBeLessThan(0.6)
      expect(Math.abs(y - original[i][1])).toBeLessThan(0.6)
    })
  })
})

describe('o projeto do FACTORY: o que é recusado (com o motivo)', () => {
  it('outro formato, outra versão, sem projeto, sem planos', () => {
    expect(lerProjeto({ formato: 'domoby-movel', versao: 1 })).toMatchObject({ status: 422, campo: 'formato' })
    expect(lerProjeto({ ...P14218, versao: 3 })).toMatchObject({ status: 422, campo: 'versao' })
    expect(lerProjeto({ formato: 'factory-pcp', versao: 2 })).toMatchObject({ status: 422, campo: 'projeto' })
    expect(lerProjeto([1, 2])).toMatchObject({ status: 422 })
    const j = clonar(P14218) as { projeto: { estado: Record<string, unknown> } }
    delete j.projeto.estado.planos
    expect(lerProjeto(j)).toMatchObject({ status: 422, campo: 'projeto.estado.planos' })
  })

  it('peça na chapa que não existe no projeto; chapa sem medida', () => {
    const j = clonar(P14218) as { projeto: { estado: { planos: { cnc: { grupos: { chapas: { x?: unknown; pecas: { id: string }[] }[] }[] } } } } }
    j.projeto.estado.planos.cnc.grupos[0].chapas[0].pecas[0].id = 'nao-existe'
    expect(lerProjeto(j)).toMatchObject({ status: 422 })
    const k = clonar(P14218) as typeof j
    delete k.projeto.estado.planos.cnc.grupos[0].chapas[0].x
    expect(lerProjeto(k)).toMatchObject({ status: 422 })
  })

  it('a porta recusa o arquivo enorme antes de ler', async () => {
    const porta = portaDeMentira()
    const r = await receberProjeto(porta, P14218, 5 * 1024 * 1024, { pasta: null, arquivoHora: null }, { chaveId: 1, origem: 'teste' })
    expect(r.status).toBe(413)
    expect(porta.subidos).toHaveLength(0)
  })
})

describe('o que entra (decisão do dono, 23/12)', () => {
  it('o número do pedido no nome (o código do projeto não conta)', () => {
    expect(classificar('0069', '0069 14218', null).numeros).toEqual([14218])
    expect(classificar('0068', '0068 14214 e nicho duplo', null).numeros).toEqual([14214])
    expect(classificar('0071', '0071 14300 14301', null).numeros).toEqual([14300, 14301])
    // datas e partes não são pedido
    expect(classificar('0054', '0054 Mini marcenaria 28 12 pt1', null).numeros).toEqual([])
  })

  it('a Minimarcenaria: pela pasta da tela do FACTORY ou pelo nome (com ou sem espaço)', () => {
    expect(classificar('0019', '0019 Minimarcenaria', null).minimarcenaria).toBe(true)
    expect(classificar('0054', '0054 Mini marcenaria 28 12 pt1', null).minimarcenaria).toBe(true)
    expect(classificar('0099', '0099 qualquer', 'Minimarcenaria').minimarcenaria).toBe(true)
    expect(classificar('0061', '0061 - Bruno FINAL', null).minimarcenaria).toBe(false)
  })

  // SESSAO-96 mais-1: os nomes da pasta do Drive de 29/12 (21 pastas)
  it('um nome com dois pedidos liga nos dois ("0074 14231 e 14242")', () => {
    const c = classificar('0074', '0074 14231 e 14242', null)
    expect(c.numeros).toEqual([14231, 14242])
    expect(c.minimarcenaria).toBe(false)
  })

  it('"0071 14025 - Bruno" entra pelo pedido; os do Bruno sem número ficam de fora', () => {
    expect(classificar('0071', '0071 14025 - Bruno', null).numeros).toEqual([14025])
    for (const [cod, nome] of [['0049', '0049 - Bruno 2'], ['0061', '0061 - Bruno FINAL']]) {
      const c = classificar(cod, nome, null)
      expect(c.numeros).toEqual([])
      expect(c.minimarcenaria).toBe(false)
      expect(c.pareceMinimarcenaria).toBe(false)
    }
  })

  it('"0055 Mini marcenaria 28 12 pt2" entra como Minimarcenaria, sem número de pedido', () => {
    const c = classificar('0055', '0055 Mini marcenaria 28 12 pt2', null)
    expect(c.minimarcenaria).toBe(true)
    expect(c.numeros).toEqual([])
  })

  it('data no nome nunca vira número de pedido', () => {
    for (const nome of ['0090 entrega 28 12', '0090 entrega 28-12', '0090 entrega 28/12/2026', '0090 entrega 28.12.26', '0090 entrega 28-12-2026', '0090 8/1/2027'])
      expect(classificar('0090', nome, null).numeros).toEqual([])
    // a data some, o pedido fica
    expect(classificar('0091', '0091 14300 entrega 28/12/2026', null).numeros).toEqual([14300])
    expect(classificar('0092', '0092 28 12 14301', null).numeros).toEqual([14301])
  })

  it('as quantidades ("2und", "3und") e as cópias não são pedido', () => {
    expect(classificar('0079', '0079 Cômodas - 2und', null).numeros).toEqual([])
    expect(classificar('0080', '0080 Cômoda - 3und', null).numeros).toEqual([])
    expect(classificar('0070', '0070 teste parizot (cópia)', null).numeros).toEqual([])
  })

  it('os dois "JP" de 28-12 continuam fora, com a sugestão', () => {
    for (const [cod, nome] of [['0057', '0057 JP 28-12 R3 UpMobb v2-parte01'], ['0058', '0058 JP 28-12 R3 UpMobb v2-parte02']]) {
      const c = classificar(cod, nome, null)
      expect(c.minimarcenaria).toBe(false)
      expect(c.pareceMinimarcenaria).toBe(true)
      expect(c.numeros).toEqual([])
    }
  })

  it('o "JP" parece da Minimarcenaria mas NÃO entra sozinho', () => {
    const c = classificar('0058', '0058 JP 28-12 R3 UpMobb v2-parte02', null)
    expect(c.minimarcenaria).toBe(false)
    expect(c.pareceMinimarcenaria).toBe(true)
    expect(classificar('0061', '0061 - Bruno FINAL', null).pareceMinimarcenaria).toBe(false)
  })
})

describe('a impressão digital e o caminho da gravação', () => {
  it('o mesmo conteúdo, a mesma impressão — a hora de salvar e do cálculo não contam', async () => {
    const a = await impressaoDoProjeto(lido(P14218))
    const j = clonar(P14218) as { projeto: { data: string; tempo: { em: string } } }
    j.projeto.data = '24/12/2026 08:00'
    j.projeto.tempo.em = '24/12/2026 08:00'
    expect(await impressaoDoProjeto(lido(j))).toBe(a)
    const k = clonar(P14218) as { projeto: { estado: { planos: { cnc: { grupos: { chapas: { pecas: { dx: number }[] }[] }[] } } } } }
    k.projeto.estado.planos.cnc.grupos[0].chapas[0].pecas[0].dx += 10
    expect(await impressaoDoProjeto(lido(k))).not.toBe(a)
  })

  it('fora do sistema: nada sobe ao armário e nada das peças vai ao banco', async () => {
    const porta = portaDeMentira('fora')
    const r = await receberProjeto(porta, P14218, 50_000, { pasta: null, arquivoHora: null }, { chaveId: 1, origem: 'teste' })
    expect(r).toMatchObject({ status: 200, corpo: { situacao: 'fora_do_sistema' } })
    expect(porta.subidos).toHaveLength(0)
    expect(porta.recebidos).toHaveLength(0)
    // a conferência leva só o código, o nome, a pasta e a classificação
    expect(Object.keys(porta.conferidos[0]).sort()).toEqual(
      ['codigo', 'impressao', 'minimarcenaria', 'nome', 'numeros', 'parece_minimarcenaria', 'pasta'].sort(),
    )
  })

  it('novo: sobe o pesado e grava o leve; a linha falhou, o que subiu agora é apagado', async () => {
    const porta = portaDeMentira('novo')
    const r = await receberProjeto(porta, P14214, 211_818, { pasta: null, arquivoHora: '2026-12-23T19:57:00.000Z' }, { chaveId: 7, origem: 'teste' })
    expect(r).toMatchObject({ status: 201, corpo: { situacao: 'nova_versao', chapas: 5, pecas: 56 } })
    expect(porta.subidos[0]).toMatch(/^projetos\/0068\/[0-9a-f]{32}\.json\.gz$/)
    const linha = porta.recebidos[0] as { chapas: unknown[]; resumo: { moveis: { nome: string | null }[] }; numeros: number[]; arquivo_hora: string }
    expect(linha.chapas).toHaveLength(5)
    expect(linha.numeros).toEqual([14214])
    expect(linha.arquivo_hora).toBe('2026-12-23T19:57:00.000Z')
    expect(linha.resumo.moveis.every((m) => m.nome)).toBe(true)

    const quebra = portaDeMentira('novo', true)
    await expect(
      receberProjeto(quebra, P14214, 211_818, { pasta: null, arquivoHora: null }, { chaveId: 7, origem: 'teste' }),
    ).rejects.toThrow()
    expect(quebra.apagados).toEqual(quebra.subidos)
  })

  it('Minimarcenaria: o resumo da versão NÃO leva o nome dos móveis (pode ter nome de cliente)', async () => {
    const porta = portaDeMentira('novo', false, 'minimarcenaria')
    await receberProjeto(porta, P14214, 211_818, { pasta: 'Minimarcenaria', arquivoHora: null }, { chaveId: 7, origem: 'teste' })
    const linha = porta.recebidos[0] as { resumo: { moveis: { nome: string | null }[] } }
    expect(linha.resumo.moveis.every((m) => m.nome === null)).toBe(true)
  })
})

describe('o material na tela (a regra do FACTORY: a cor; a marca à parte)', () => {
  it('separa a marca do fim do código', () => {
    expect(nomeDoMaterial('MDF_FREIJO_PLACAS')).toBe('MDF Freijo · Placas do Brasil')
    expect(nomeDoMaterial('BRANCO_TX')).toBe('Branco TX')
    expect(nomeDoMaterial('')).toBe('sem material')
  })
})

describe('o escopo "cortes" da chave (fechado nos dois sentidos)', () => {
  const casos: [Escopo, string, string[], boolean][] = [
    ['cortes', 'POST', ['cortes'], true],
    ['cortes', 'GET', ['setores'], false],
    ['cortes', 'POST', ['modelos'], false],
    ['cortes', 'GET', ['cards'], false],
    ['escrita', 'POST', ['cortes'], false],
    ['leitura', 'POST', ['cortes'], false],
    ['modelos', 'POST', ['cortes'], false],
  ]
  for (const [escopo, metodo, rota, passa] of casos)
    it(`${escopo} ${metodo} /${rota.join('/')} → ${passa ? 'passa' : '403'}`, () => {
      const r = decidirEscopo(escopo, metodo, rota)
      if (passa) expect(r).toBeNull()
      else expect(r?.status).toBe(403)
    })
})

function portaDeMentira(acao: 'novo' | 'repetido' | 'fora' = 'novo', quebrarNaLinha = false, tipo: 'pedido' | 'minimarcenaria' = 'pedido') {
  const p = {
    subidos: [] as string[],
    apagados: [] as string[],
    recebidos: [] as Record<string, unknown>[],
    conferidos: [] as Record<string, unknown>[],
    async conferir(d: Record<string, unknown>) {
      p.conferidos.push(d)
      return { acao, tipo }
    },
    async subir(caminho: string) {
      p.subidos.push(caminho)
      return true
    },
    async apagar(caminho: string) {
      p.apagados.push(caminho)
    },
    async receber(linha: Record<string, unknown>) {
      if (quebrarNaLinha) throw new Error('o banco caiu')
      p.recebidos.push(linha)
      return { projeto_id: 1, versao: 1, repetido: false, tipo, ligados: [] }
    },
  }
  return p as typeof p & PortaDoCorte
}
