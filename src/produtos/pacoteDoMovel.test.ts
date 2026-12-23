// @vitest-environment node
// SESSAO-88: o validador ÚNICO do pacote do móvel (o mesmo arquivo da função da
// API e da carga inicial), o caminho da gravação e o escopo da chave fechado nos
// dois sentidos.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ConflitoDeVersao,
  canonico,
  caminhoDoPacote,
  compararResumos,
  gunzip,
  impressaoDoPacote,
  receberPacote,
  resumirPacote,
  validarPacote,
  type Pacote,
  type PortaDoPacote,
} from '../../supabase/functions/_shared/pacote-do-movel.ts'
import { decidirEscopo, type Escopo } from '../../supabase/functions/api/escopo.ts'

const EXEMPLO: Pacote = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../scripts/produtos/exemplo-pacote-v1.json'), 'utf8'),
)
const copia = (): Pacote => JSON.parse(JSON.stringify(EXEMPLO))

describe('o exemplo do pacote', () => {
  it('passa no validador (é o arquivo que vai para o Parizot)', () => {
    expect(validarPacote(EXEMPLO)).toBeNull()
  })
  it('o resumo é pequeno e conta as peças, o m² e as ferragens', () => {
    const r = resumirPacote(EXEMPLO)
    expect(JSON.stringify(r).length).toBeLessThan(2048)
    expect(r.pecas.total).toBe(15)
    expect(r.chapas_m2.some((g) => g.material === 'BRANCO_TX' && g.espessura_mm === 15.5)).toBe(true)
    expect(r.tem_forma3d).toBe(true)
    expect(r.ferragens.total).toBe(12)
  })
})

describe('o validador recusa o que está fora do contrato (422 com o campo)', () => {
  const casos: [string, (p: Record<string, unknown> & Pacote) => void, string, number?][] = [
    ['campo desconhecido no topo', (p) => (p.preco = 10), 'preco'],
    ['formato errado', (p) => ((p as Record<string, unknown>).formato = 'outro'), 'formato'],
    ['versão do formato', (p) => ((p as Record<string, unknown>).versao_formato = 2), 'versao_formato'],
    ['código com maiúscula', (p) => (p.modelo.codigo = 'ABC12345'), 'modelo.codigo'],
    ['código curto', (p) => (p.modelo.codigo = 'ab'), 'modelo.codigo'],
    ['versão zero (só a carga inicial)', (p) => (p.modelo.versao = 0), 'modelo.versao'],
    ['versão em texto', (p) => ((p.modelo as Record<string, unknown>).versao = '2'), 'modelo.versao'],
    ['data sem fuso', (p) => (p.modelo.alterado_em = '2026-12-22T10:15:00'), 'modelo.alterado_em'],
    ['nome com quebra de linha', (p) => (p.modelo.nome = 'Balcão\n2PT'), 'modelo.nome'],
    ['medida negativa', (p) => (p.medidas_mm.largura = -1), 'medidas_mm.largura'],
    ['peso em texto', (p) => ((p as Record<string, unknown>).peso_kg = '28,3'), 'peso_kg'],
    ['ref repetida', (p) => (p.pecas[1].ref = p.pecas[0].ref), 'pecas[1].ref'],
    ['tipo de peça', (p) => (p.pecas[0].tipo = 'vidro'), 'pecas[0].tipo'],
    ['chapa sem veio', (p) => delete p.pecas[0].veio, 'pecas[0].veio'],
    ['fita faltando um lado', (p) => delete (p.pecas[0].fitas as Record<string, unknown>).l2, 'pecas[0].fitas.l2'],
    ['campo a mais na peça', (p) => (p.pecas[0].preco = 1), 'pecas[0].preco'],
    ['unidade da ferragem', (p) => (p.ferragens[0].unidade = 'caixa'), 'ferragens[0].unidade'],
    ['forma 3D de outra versão', (p) => ((p.forma3d as Record<string, unknown>).v = 2), 'forma3d.v'],
    ['foto que não é PNG', (p) => (p.foto_png_base64 = btoa('GIF89a qualquer coisa')), 'foto_png_base64'],
    ['pacote sem peças (sem ser teste)', (p) => (p.pecas = []), 'pecas'],
    ['corpo que não é objeto', () => {}, '(corpo)'],
  ]
  for (const [nome, mexer, campo] of casos) {
    it(nome, () => {
      const p = copia() as Record<string, unknown> & Pacote
      mexer(p)
      const falha = validarPacote(campo === '(corpo)' ? [p] : p)
      expect(falha?.status).toBe(422)
      expect(falha?.campo).toBe(campo)
      expect(falha?.erro.length).toBeGreaterThan(10)
    })
  }
  it('pacote sem peças passa quando a instalação é "teste" (vira rascunho)', () => {
    const p = copia()
    p.pecas = []
    p.origem.instalacao = 'teste'
    expect(validarPacote(p)).toBeNull()
  })
  it('a carga inicial aceita sem peças e a versão 0', () => {
    const p = copia()
    p.pecas = []
    p.modelo.versao = 0
    expect(validarPacote(p, { cargaInicial: true })).toBeNull()
  })
  it('foto grande demais e forma 3D grande demais: 413', () => {
    const p = copia()
    p.foto_png_base64 = 'A'.repeat(500_000)
    expect(validarPacote(p)?.status).toBe(413)
    const q = copia()
    ;(q.forma3d as Record<string, unknown>).malhas = [Array.from({ length: 400_000 }, (_, i) => i * 1000)]
    expect(validarPacote(q)?.status).toBe(413)
  })
})

describe('a impressão digital', () => {
  it('a ordem das chaves e os espaços não mudam a impressão; o conteúdo muda', async () => {
    const a = await impressaoDoPacote(EXEMPLO)
    const { peso_kg, ...resto } = EXEMPLO
    const reordenado = JSON.parse(JSON.stringify({ peso_kg, ...resto }, null, 4)) as Pacote
    expect(await impressaoDoPacote(reordenado)).toBe(a)
    expect(await impressaoDoPacote({ ...EXEMPLO, peso_kg: 1 })).not.toBe(a)
    expect(canonico({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe('{"a":[2,{"c":2,"d":1}],"b":1}')
  })
})

/** Uma porta de mentira: o banco e o armário na memória. */
function portaNaMemoria() {
  const versoes = new Map<string, { impressao: string; situacao: 'pendente' | 'rascunho' | 'substituida' }>()
  const armario = new Map<string, Uint8Array>()
  let falhar = false
  const porta: PortaDoPacote = {
    async conferir(codigo, versao, impressao) {
      const mesma = versoes.get(`${codigo}@${versao}`)
      const ultima = Math.max(-1, ...[...versoes.keys()].filter((k) => k.startsWith(`${codigo}@`)).map((k) => Number(k.split('@')[1])))
      if (mesma) return mesma.impressao === impressao ? { acao: 'repetido', situacao: mesma.situacao } : { acao: 'conflito', ultima_versao: ultima }
      if (ultima >= versao) return { acao: 'conflito', ultima_versao: ultima }
      return { acao: 'novo' }
    },
    async subir(a, caminho, bytes) {
      if (armario.has(`${a}:${caminho}`)) return false
      armario.set(`${a}:${caminho}`, bytes)
      return true
    },
    async apagar(a, caminho) {
      armario.delete(`${a}:${caminho}`)
    },
    async receber(linha) {
      if (falhar) throw new Error('caiu')
      const codigo = String(linha.codigo)
      const versao = Number(linha.versao)
      const ultima = Math.max(-1, ...[...versoes.keys()].filter((k) => k.startsWith(`${codigo}@`)).map((k) => Number(k.split('@')[1])))
      if (ultima >= versao) throw new ConflitoDeVersao(ultima)
      for (const [k, v] of versoes) if (k.startsWith(`${codigo}@`) && v.situacao === 'pendente') v.situacao = 'substituida'
      const resumo = linha.resumo as { pecas: { linhas: number } }
      const situacao = resumo.pecas.linhas > 0 ? 'pendente' : 'rascunho'
      versoes.set(`${codigo}@${versao}`, { impressao: String(linha.impressao), situacao })
      return { codigo, versao, situacao, repetido: false }
    },
  }
  return { porta, versoes, armario, falhar: (v: boolean) => (falhar = v) }
}

describe('o caminho da gravação (o mesmo da porta e da carga)', () => {
  const mandar = (porta: PortaDoPacote, p: unknown) =>
    receberPacote(porta, p, JSON.stringify(p).length, { origem: 'factory', chaveId: 7 })

  it('201 pendente → 200 repetido → 409 com outro conteúdo → versão maior substitui a pendente', async () => {
    const m = portaNaMemoria()
    const r1 = await mandar(m.porta, EXEMPLO)
    expect(r1).toMatchObject({ status: 201, corpo: { situacao: 'pendente' } })
    expect(await mandar(m.porta, EXEMPLO)).toMatchObject({ status: 200, corpo: { repetido: true } })
    expect(await mandar(m.porta, { ...EXEMPLO, peso_kg: 30 })).toMatchObject({ status: 409, corpo: { ultima_versao: 1 } })
    const v2 = { ...EXEMPLO, peso_kg: 30, modelo: { ...EXEMPLO.modelo, versao: 2 } }
    expect(await mandar(m.porta, v2)).toMatchObject({ status: 201 })
    expect(m.versoes.get('8ed8c55b@1')?.situacao).toBe('substituida')
    expect(m.versoes.get('8ed8c55b@2')?.situacao).toBe('pendente')
  })
  it('o arquivo vai compactado ao armário, com o conteúdo inteiro', async () => {
    const m = portaNaMemoria()
    await mandar(m.porta, EXEMPLO)
    const caminho = caminhoDoPacote('8ed8c55b', 1, await impressaoDoPacote(EXEMPLO))
    const bytes = m.armario.get(`pacote:${caminho}`)!
    expect(bytes.length).toBeLessThan(JSON.stringify(EXEMPLO).length / 2)
    expect(JSON.parse(await gunzip(bytes))).toEqual(JSON.parse(canonico(EXEMPLO)))
    expect([...m.armario.keys()].some((k) => k.startsWith('foto:modelos/8ed8c55b/'))).toBe(true)
  })
  it('a linha falhou: o que subiu agora é apagado (nada órfão), e a nova tentativa entra', async () => {
    const m = portaNaMemoria()
    m.falhar(true)
    await expect(mandar(m.porta, EXEMPLO)).rejects.toThrow('caiu')
    expect(m.armario.size).toBe(0)
    m.falhar(false)
    expect(await mandar(m.porta, EXEMPLO)).toMatchObject({ status: 201 })
  })
  it('grande demais: 413 sem tocar o banco nem o armário', async () => {
    const m = portaNaMemoria()
    expect(await receberPacote(m.porta, EXEMPLO, 4 * 1024 * 1024 + 1, { origem: 'factory', chaveId: 7 })).toMatchObject({ status: 413 })
    expect(m.armario.size + m.versoes.size).toBe(0)
  })
})

describe('o escopo da chave, fechado nos dois sentidos (os seis casos)', () => {
  const MODELOS = ['modelos']
  const ANTIGAS = [['setores'], ['cards'], ['cards', '10', 'mover'], ['automacoes', '3', 'disparar']]
  const casos: [Escopo, string, string[], boolean][] = [
    // 1–2: a chave de leitura e a de escrita, barradas em modelos (as duas rotas)
    ['leitura', 'POST', MODELOS, false],
    ['leitura', 'GET', ['modelos', '8ed8c55b'], false],
    ['escrita', 'POST', MODELOS, false],
    ['escrita', 'GET', ['modelos', '8ed8c55b'], false],
    // 3: a chave de modelos passa em modelos
    ['modelos', 'POST', MODELOS, true],
    ['modelos', 'GET', ['modelos', '8ed8c55b'], true],
    // 4–6: a chave de modelos barrada em setores, cards e automações — até nas de leitura
    ...ANTIGAS.flatMap((r): [Escopo, string, string[], boolean][] => [
      ['modelos', 'GET', r, false],
      ['modelos', 'POST', r, false],
    ]),
    // e as antigas continuam como eram
    ['leitura', 'GET', ['setores'], true],
    ['leitura', 'POST', ['cards'], false],
    ['escrita', 'POST', ['cards'], true],
    ['escrita', 'DELETE', ['cards', '10'], true],
  ]
  for (const [escopo, metodo, rota, passa] of casos) {
    it(`${escopo} · ${metodo} /${rota.join('/')} → ${passa ? 'passa' : '403'}`, () => {
      const r = decidirEscopo(escopo, metodo, rota)
      if (passa) expect(r).toBeNull()
      else expect(r?.status).toBe(403)
    })
  }
})

describe('a comparação da versão que espera com a aprovada', () => {
  it('mostra o que mudou (peso e m² da chapa) e esconde o que é igual', () => {
    const a = resumirPacote(EXEMPLO)
    const p = copia()
    p.peso_kg = 52
    p.pecas[0].comprimento_mm = 1900
    const d = compararResumos(a, resumirPacote(p))
    expect(d.map((x) => x.campo)).toContain('Peso')
    expect(d.some((x) => x.campo.startsWith('Chapa BRANCO_TX'))).toBe(true)
    expect(d.map((x) => x.campo)).not.toContain('Ferragens')
  })
})
