// @vitest-environment node
// SESSAO-89: o visualizador 3D sem a placa de vídeo — o validador da forma (o mesmo
// da porta), a montagem (os níveis de detalhe, as arestas, as unidades, os
// movimentos), a vista (girar na mesma distância, a câmera de 20°), o toque (a peça e
// as iguais, a ferragem marca a peça dela, a porta aberta) e os tempos nos 5 móveis.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  caminhoDaForma,
  conferirMedidas,
  medidasDaForma,
  validarForma3d,
  type Forma3d,
} from '../../../supabase/functions/_shared/forma3d.ts'
import { validarPacote, type Pacote } from '../../../supabase/functions/_shared/pacote-do-movel.ts'
import { VISTA_INICIAL, distanciaDePartida, montarCamera, naTela, tocar, type EstadoDaVista } from './camera'
import { arestasVivas, chaveDaPeca, montarCena, nomeDaPeca, posicionarMovimento, type Cena, type Unidade } from './montar'

const EXEMPLO: Pacote = JSON.parse(readFileSync(path.resolve(__dirname, '../../../scripts/produtos/exemplo-pacote-v1.json'), 'utf8'))
const ARMARIO = EXEMPLO.forma3d as unknown as Forma3d
const copia = (): Forma3d => JSON.parse(JSON.stringify(ARMARIO))

// os 5 dos anexos (na pasta principal); sem eles, só o Armário Multiuso do exemplo
const PASTA = process.env.ANEXOS_89
  ? path.join(process.env.ANEXOS_89, 'formas3d')
  : path.resolve(__dirname, '../../../_escritorio/handoffs/sessao-89-anexos/formas3d')
const FORMAS: [string, Forma3d][] = existsSync(PASTA)
  ? readdirSync(PASTA).filter((f) => f.endsWith('.json')).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(path.join(PASTA, f), 'utf8'))])
  : [['8ed8c55b', ARMARIO]]

const vista = (o: Partial<EstadoDaVista> = {}): EstadoDaVista => ({ ...VISTA_INICIAL, alvo: [0, 0, 0], explodir: 0, ...o })
const L = 1200
const A = 800

/** O ponto da tela (de -1 a 1) que cai no meio de uma unidade. */
function meioNaTela(cena: Cena, u: Unidade, v: EstadoDaVista) {
  const cam = montarCamera(v, cena.unidades, distanciaDePartida(cena.unidades, L, A), L, A)
  return { cam, ponto: naTela(cam, [u.meio[0] + u.vai[0] * v.explodir, u.meio[1] + u.vai[1] * v.explodir, u.meio[2] + u.vai[2] * v.explodir]) }
}

describe('o validador da forma (o mesmo da porta e da tela)', () => {
  it('as formas dos anexos e a do exemplo passam', () => {
    for (const [, f] of FORMAS) expect(validarForma3d(f)).toBeNull()
    expect(validarPacote(EXEMPLO)).toBeNull()
  })
  const casos: [string, (f: Forma3d) => void, RegExp][] = [
    ['outra versão do formato', (f) => ((f as unknown as { v: number }).v = 2), /forma3d\.v/],
    ['triângulo apontando para ponto que não existe', (f) => (f.malhas[0].t[0] = 9_999_999), /malhas\[0\]\.t\[0\]/],
    ['item com forma que não existe', (f) => (f.itens[0][0] = 9999), /itens\[0\]\[0\]/],
    ['item com peça que não existe', (f) => (f.itens[0][1] = 9999), /itens\[0\]\[1\]/],
    ['posição que não é número', (f) => ((f.itens[0] as unknown[])[13] = 'x'), /itens\[0\]\[13\]/],
    ['cor que não existe', (f) => (f.malhas[0].c[0] = 999), /malhas\[0\]\.c\[0\]/],
    ['movimento sem direção', (f) => (f.mov = [{ u: [1], g: [0, 0, 0, 0, 0, 0, 90] }]), /mov\[0\]\.g/],
    ['peça sem nome', (f) => ((f.pecas![0] as unknown as { nome: unknown }).nome = 3), /pecas\[0\]\.nome/],
  ]
  for (const [nome, mexer, campo] of casos) {
    it(`recusa: ${nome}`, () => {
      const f = copia()
      mexer(f)
      const falha = validarForma3d(f)
      expect(falha?.campo).toMatch(campo)
      expect(falha?.erro.length).toBeGreaterThan(10)
    })
  }
  it('não lança com qualquer coisa (o arquivo vem de fora)', () => {
    for (const lixo of [null, 1, 'x', [], { v: 3 }, { v: 3, malhas: [{}], itens: [] }]) expect(validarForma3d(lixo)).not.toBeNull()
  })
  it('campo a mais é aceito (o FACTORY pode mandar mais do que o sistema desenha)', () => {
    expect(validarForma3d({ ...copia(), extra: { qualquer: 1 } })).toBeNull()
  })
})

describe('as medidas da forma (a conferência da carga do 3D)', () => {
  it('o Armário Multiuso mede 630 × 1890 × 424 e bate com o modelo', () => {
    const m = medidasDaForma(ARMARIO)
    expect(Math.round(m.largura)).toBe(630)
    expect(Math.round(m.altura)).toBe(1890)
    expect(Math.round(m.profundidade)).toBe(424)
    expect(conferirMedidas(ARMARIO, { largura: 630, altura: 1890, profundidade: 424 })).toBeNull()
  })
  it('a forma trocada é recusada e diz qual medida não bateu (folga de 15 mm)', () => {
    const r = conferirMedidas(ARMARIO, { largura: 600, altura: 621, profundidade: 400 })
    expect(r).toMatch(/largura, altura/)
    expect(conferirMedidas(ARMARIO, { largura: 630, altura: 1890 - 14, profundidade: 424 })).toBeNull()
    expect(conferirMedidas(ARMARIO, { largura: 630, altura: 1890 - 16, profundidade: 424 })).toMatch(/altura/)
  })
  it('o caminho do arquivo muda com a impressão da forma', () => {
    expect(caminhoDaForma('8ed8c55b', 0, 'ab'.repeat(32))).toBe(`formas/8ed8c55b/v0-${'ab'.repeat(8)}.json.gz`)
  })
})

describe('a montagem: todos os níveis de detalhe do arquivo', () => {
  const cena = montarCena(ARMARIO)
  it('cada triângulo de cada item vai para o desenho (nada simplificado)', () => {
    let esperado = 0
    for (const it of ARMARIO.itens) esperado += ARMARIO.malhas[it[0]].t.length / 3
    expect(cena.triangulos).toBe(esperado)
    expect(cena.linhas).toBeGreaterThan(0)
  })
  it('o tamanho do móvel em mm e o meio na origem', () => {
    expect(cena.tamanho.map(Math.round)).toEqual([630, 1890, 424])
  })
  it('as peças com o nome de gente, as medidas e o material', () => {
    expect(cena.pecas).toHaveLength(ARMARIO.pecas!.length)
    expect(cena.pecas[0].nome).toBe('Lateral direita')
    expect(cena.pecas[0].material).toBe('BRANCO TX')
    expect(nomeDaPeca('chapa_porta_esquerda#12')).toBe('Porta esquerda')
  })
  it('o vidro vai no trecho transparente (cor com opacidade)', () => {
    const f = copia()
    f.cores = [...(f.cores ?? []), [200, 220, 255, 40]]
    const vidro = f.cores.length - 1
    f.malhas[f.itens[0][0]].c = [vidro, f.malhas[f.itens[0][0]].t.length / 3]
    const c = montarCena(f)
    const u = c.unidades.find((x) => x.numero === f.itens[0][2])!
    expect(u.trechos[1][1] + u.trechos[3][1]).toBeGreaterThan(0)
  })
  it('as arestas vivas: a caixa tem 12 (a diagonal da face lisa não aparece)', () => {
    // um cubo de 8 pontos e 12 triângulos
    const p = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]
    const t = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]
    expect(arestasVivas({ p, t, c: [] }).length / 2).toBe(12)
  })
  it('as portas e as gavetas do arquivo viram movimentos (o Armário tem 2 portas)', () => {
    expect(cena.movimentos.filter((m) => m.tipo === 'porta')).toHaveLength(2)
    expect(cena.unidades.filter((u) => u.movimento).length).toBeGreaterThanOrEqual(2)
  })
  it('a dobradiça como no SketchUp: só o caneco gira com a porta (o braço e o calço ficam)', () => {
    const giram = new Set(ARMARIO.mov!.flatMap((m) => m.u))
    // as unidades da porta e dos canecos giram; há ferragens de dobradiça soltas que NÃO giram
    const soltasQueFicam = cena.unidades.filter((u) => u.peca < 0 && !giram.has(u.numero))
    expect(soltasQueFicam.length).toBeGreaterThan(0)
    for (const n of giram) expect(cena.unidades.find((u) => u.numero === n)?.movimento).toBeTruthy()
  })
})

describe('a vista e o toque', () => {
  const cena = montarCena(ARMARIO)
  const base = distanciaDePartida(cena.unidades, L, A)
  it('girar é sempre na mesma distância (o olho anda numa esfera em volta do alvo)', () => {
    const d = [0, 1, 2, 3].map((i) => {
      const c = montarCamera(vista({ giro: i * 1.3, altura: -0.6 + i * 0.4 }), cena.unidades, base, L, A)
      return Math.hypot(c.olho[0], c.olho[1], c.olho[2])
    })
    for (const x of d) expect(x).toBeCloseTo(d[0], 6)
  })
  it('explodir não mexe na distância; a pinça (zoom) mexe', () => {
    const a = montarCamera(vista(), cena.unidades, base, L, A).distancia
    expect(montarCamera(vista({ explodir: 1 }), cena.unidades, base, L, A).distancia).toBe(a)
    expect(montarCamera(vista({ zoom: 0.5 }), cena.unidades, base, L, A).distancia).toBeCloseTo(a / 2)
  })
  it('câmera de 20°: 10° de meia abertura no lado menor da tela (deitada e em pé)', () => {
    const deitada = montarCamera(vista(), cena.unidades, base, L, A)
    expect(Math.atan(deitada.tv) * 2 * (180 / Math.PI)).toBeCloseTo(20, 5)
    const emPe = montarCamera(vista(), cena.unidades, base, 390, 844)
    expect(Math.atan(emPe.th) * 2 * (180 / Math.PI)).toBeCloseTo(20, 5)
  })
  it('o móvel montado cabe na tela de partida', () => {
    const cam = montarCamera(vista(), cena.unidades, base, L, A)
    for (const u of cena.unidades) for (const q of u.cantos) for (const k of naTela(cam, q)) expect(Math.abs(k)).toBeLessThanOrEqual(1)
  })
  it('o toque no meio de uma peça (explodida) acha a peça; as iguais têm a mesma chave', () => {
    const v = vista({ explodir: 1 })
    const alvo = cena.unidades.find((u) => u.peca >= 0)!
    const { cam, ponto } = meioNaTela(cena, alvo, v)
    const achada = tocar(cena, cam, ponto[0], ponto[1], 1)
    expect(achada).not.toBeNull()
    expect(achada!.peca).toBeGreaterThanOrEqual(0)
    const iguais = cena.pecas.filter((p) => chaveDaPeca(p) === chaveDaPeca(cena.pecas[achada!.peca]))
    expect(iguais.length).toBeGreaterThanOrEqual(1)
  })
  it('tocar no vazio não acha nada', () => {
    const cam = montarCamera(vista(), cena.unidades, base, L, A)
    expect(tocar(cena, cam, 0.99, 0.99, 0)).toBeNull()
  })
  it('a porta aberta: o toque acompanha a porta no lugar novo', () => {
    const porta = cena.unidades.find((u) => u.movimento?.tipo === 'porta' && u.peca >= 0)!
    const mv = porta.movimento!
    mv.aberto = 1
    posicionarMovimento(mv)
    const m = mv.matriz
    const p = porta.meio
    const novo: [number, number, number] = [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
    ]
    const cam = montarCamera(vista({ giro: 0.9 }), cena.unidades, base, L, A)
    const [x, y] = naTela(cam, novo)
    expect(tocar(cena, cam, x, y, 0)?.movimento).toBe(mv)
    mv.aberto = 0
    posicionarMovimento(mv)
  })
})

describe('os tempos nos móveis (sem a placa de vídeo)', () => {
  for (const [codigo, f] of FORMAS) {
    it(`${codigo} (${f.nome}): monta e responde ao toque`, () => {
      let t0 = performance.now()
      const cena = montarCena(f)
      const montar = performance.now() - t0
      const cam = montarCamera(vista(), cena.unidades, distanciaDePartida(cena.unidades, L, A), L, A)
      t0 = performance.now()
      tocar(cena, cam, 0, 0, 0)
      const toque = performance.now() - t0
      console.log(`  · ${codigo} ${f.nome}: ${cena.triangulos.toLocaleString('pt-BR')} triângulos, ${cena.linhas.toLocaleString('pt-BR')} linhas, ${cena.pecas.length} peças, ${cena.movimentos.length} movimentos — monta em ${montar.toFixed(0)} ms, toque em ${toque.toFixed(1)} ms`)
      expect(montar).toBeLessThan(1000)
      expect(toque).toBeLessThan(100)
    })
  }
})
