import { describe, expect, it } from 'vitest'
import exemplo from '../../scripts/produtos/exemplo-pacote-v1.json'
import {
  codigoDoArquivo,
  conferirComA3d,
  conteudoDoPacote,
  fitasDaPeca,
  montarPacote,
  pecaDeChapa,
} from '../../scripts/produtos/puxar-do-factory/montar-pacote.mjs'
import { pecasDaVersao, validarPacote } from '../../supabase/functions/_shared/pacote-do-movel.ts'
import { colagemCurta, colagemPorExtenso, materialLegivel, rotuloDasFitas } from './formatar'

// SESSAO-93 · o puxador do FACTORY: as regras puras do pacote (sem o FACTORY, sem disco)

const forma = exemplo.forma3d as unknown as { pecas: { n: number; nome: string; c: number; l: number; e: number; mat: string }[] }

/** O que o leitor do FACTORY devolveria para o Armário Multiuso: uma linha por peça da forma 3D. */
function lidoDoExemplo() {
  return {
    ok: true,
    pecas: forma.pecas.map((p) => ({
      n: p.n,
      nome: p.nome,
      material: p.mat,
      esp: p.e,
      comprimento: Math.max(p.c, p.l),
      largura: Math.min(p.c, p.l),
      veio: false,
      veio_na_largura: false,
      fitas: {
        borda_f: { lado: 'y0', borda_mm: Math.max(p.c, p.l), fita: '19x045branco tx' },
        borda_e: { lado: 'x0', borda_mm: Math.min(p.c, p.l), fita: '19x045branco tx' },
      },
      furos: [{ face: 1, depth: 10 }],
      rasgos: [],
      colagem: p.n === 1 ? { tipo: 'D', par: 1 } : null,
    })),
    tubos: [{ comp: 717, bitola: '50x30', acab: 'PINT_ESTRU_PRETO_FOSCO', origem: 'Lateral esquerda' }],
  }
}

const movel = {
  codigo: '8ed8c55b',
  nome: 'Armário Multiuso 630x189x38',
  linha: 'DOMOBY/Armários Altos',
  medidas_mm: { largura: 630, altura: 1890, profundidade: 424 },
  peso_kg: 49.1,
}

describe('o puxador do FACTORY (as regras puras)', () => {
  it('o código do móvel é o da ficha da Carga do FACTORY (as 8 letras do catálogo)', () => {
    expect(codigoDoArquivo('DOMOBY/Armários Altos/Armário Multiuso 630x189x38.skp')).toBe('8ed8c55b')
    expect(codigoDoArquivo('DOMOBY\\Armários Altos\\Armário Multiuso 630x189x38.skp')).toBe('8ed8c55b')
  })

  it('as fitas vão para c1/c2 ou l1/l2 pela medida da borda, nunca pelo rótulo', () => {
    const f = fitasDaPeca(
      {
        borda_f: { lado: 'y0', borda_mm: 1820, fita: 'A' },
        borda_t: { lado: 'y1', borda_mm: 1820, fita: 'B' },
        borda_e: { lado: 'x1', borda_mm: 380, fita: 'C' },
      },
      1820,
      380,
    )
    expect(f).toEqual({ c1: 'A', c2: 'B', l1: 'C', l2: null })
    // veio na largura: a peça troca as medidas e a borda de 380 passa a ser o comprimento
    expect(fitasDaPeca({ borda_e: { lado: 'x0', borda_mm: 380, fita: 'C' } }, 380, 1820)).toEqual({ c1: 'C', c2: null, l1: null, l2: null })
  })

  it('o veio na largura troca o comprimento com a largura (o comprimento é o sentido do veio)', () => {
    const p = pecaDeChapa({ n: 3, nome: 'porta', comprimento: 600, largura: 400, esp: 15.5, material: 'FREIJO', veio: true, veio_na_largura: true, fitas: {} })
    expect([p.comprimento_mm, p.largura_mm, p.veio]).toEqual([400, 600, true])
  })

  it('monta o pacote 1.1: uma linha por peça física, o número da forma 3D, a colagem, os tubos depois — e passa no validador da porta', () => {
    const { pacote, avisos } = montarPacote({ lido: lidoDoExemplo(), forma, movel, versao: 1, alteradoEm: '2026-12-23T23:00:00-03:00', versaoPrograma: '0.1.0 · 2026-12-23' })
    expect(validarPacote(pacote)).toBeNull()
    expect(pacote.versao_formato).toBe(1.1)
    const chapas = pacote.pecas.filter((p: { tipo: string }) => p.tipo === 'chapa')
    expect(chapas.map((p: { ref: number }) => p.ref)).toEqual(forma.pecas.map((p) => p.n))
    expect(chapas.every((p: { qtd: number }) => p.qtd === 1)).toBe(true)
    expect(chapas[0].colagem).toEqual({ tipo: 'D', par: 1 })
    expect(chapas[1].colagem).toBeUndefined()
    const tubo = pacote.pecas.find((p: { tipo: string }) => p.tipo === 'tubo')
    expect(tubo.ref).toBe(forma.pecas.length + 1)
    expect(avisos.join(' ')).toMatch(/tubo/)
    expect(pacote.consumos[0]).toMatchObject({ codigo: '19x045branco tx', unidade: 'm' })
    // as peças no banco: uma por peça física, com o mesmo número
    expect(pecasDaVersao(pacote).length).toBe(pacote.pecas.length)
  })

  it('o móvel fica de fora quando o número não bate com a peça da forma 3D', () => {
    const lido = lidoDoExemplo()
    lido.pecas[0].n = lido.pecas[1].n // duas peças com o mesmo número
    expect(() => montarPacote({ lido, forma, movel, versao: 1, alteradoEm: '2026-12-23T23:00:00-03:00', versaoPrograma: 'x' })).toThrow(/duas peças/)
    const torta = lidoDoExemplo()
    torta.pecas[0].comprimento += 50
    expect(() => montarPacote({ lido: torta, forma, movel, versao: 1, alteradoEm: '2026-12-23T23:00:00-03:00', versaoPrograma: 'x' })).toThrow(/forma 3D/)
    expect(conferirComA3d({ n: 99, nome: 'x', comprimento: 1, largura: 1, esp: 1, material: 'M' }, undefined)).toMatch(/não existe/)
  })

  it('o "mudou?" não olha a versão, a data nem a versão do programa', () => {
    const a = montarPacote({ lido: lidoDoExemplo(), forma, movel, versao: 1, alteradoEm: '2026-12-23T23:00:00-03:00', versaoPrograma: 'a' }).pacote
    const b = montarPacote({ lido: lidoDoExemplo(), forma, movel, versao: 2, alteradoEm: '2026-12-24T10:00:00-03:00', versaoPrograma: 'b' }).pacote
    expect(JSON.stringify(conteudoDoPacote(a))).toBe(JSON.stringify(conteudoDoPacote(b)))
  })
})

describe('a tela das peças (o texto)', () => {
  it('as fitas como no galpão', () => {
    expect(rotuloDasFitas({ c1: 'x', c2: 'x', l1: 'x', l2: null })).toBe('2C + 1L')
    expect(rotuloDasFitas({ c1: 'x', c2: 'x', l1: 'x', l2: 'x' })).toBe('4 lados')
    expect(rotuloDasFitas({ c1: null, c2: null, l1: null, l2: null })).toBe('sem fita')
    expect(rotuloDasFitas({ c1: 'x', c2: null, l1: null, l2: null })).toBe('1C')
  })
  it('a colagem curta e por extenso (duplado e engrossado)', () => {
    expect(colagemCurta({ tipo: 'D', par: 1 })).toBe('D1')
    expect(colagemPorExtenso({ tipo: 'E', par: 2 })).toBe('engrossado, par 2')
    expect(colagemCurta(null)).toBe('')
  })
  it('o material como o 3D mostra, sem o sublinhado', () => {
    expect(materialLegivel('PINT_ESTRU_PRETO_FOSCO')).toBe('PINT ESTRU PRETO FOSCO')
    expect(materialLegivel('BRANCO_TX')).toBe('BRANCO TX')
  })
})
