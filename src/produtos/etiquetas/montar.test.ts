import { describe, expect, it } from 'vitest'
import {
  codigosDeColagem,
  corDoMaterial,
  enderecoDoQr,
  fitaDaPeca,
  medidasDaPeca,
  montarEtiquetas,
  nomeDoMovel,
  partesDaFita,
  resumoDaImpressao,
  type PecaDoBanco,
  type RespostaDasEtiquetas,
} from './montar'
import { htmlDaEtiqueta, medidorAproximado } from './desenho'
import { avisoDaPagina, paginaDeImpressao } from './imprimir'
import { enderecoDo3d } from '@/produtos/api'

const peca = (o: Partial<PecaDoBanco>): PecaDoBanco => ({
  numero: 1,
  copia: 1,
  nome: 'Lateral direita',
  tipo: 'chapa',
  comprimento_mm: 716,
  largura_mm: 550,
  espessura_mm: 15.5,
  perfil: null,
  parede_mm: null,
  material: 'BRANCO_TX',
  veio: false,
  fita_c1: null,
  fita_c2: null,
  fita_l1: null,
  fita_l2: null,
  colagem_tipo: null,
  colagem_par: null,
  ...o,
})

describe('a cor e a marca do material', () => {
  it('separa a marca do fim do código e deixa só a cor', () => {
    expect(corDoMaterial('BRANCO_TX')).toEqual({ cor: 'BRANCO TX', marca: '' })
    expect(corDoMaterial('PRETO_FLORA')).toEqual({ cor: 'PRETO', marca: 'Flora' })
    expect(corDoMaterial('CINZA_PLACAS_DO_BRASIL')).toEqual({ cor: 'CINZA', marca: 'Placas do Brasil' })
    // a marca sozinha não vira cor vazia
    expect(corDoMaterial('FLORA')).toEqual({ cor: 'FLORA', marca: '' })
  })
})

describe('a fita', () => {
  it('separa a medida da cor', () => {
    expect(partesDaFita('19x045branco tx')).toEqual({ medida: '19x045', cor: 'branco tx' })
    expect(partesDaFita('35 x 045 preto')).toEqual({ medida: '35x045', cor: 'preto' })
  })

  it('o resumo dos lados como na etiqueta do Parizot (2C + 1L · C1 C2 L1) e a medida para o rodapé', () => {
    const f = fitaDaPeca(peca({ fita_c1: '19x045branco tx', fita_c2: '19x045branco tx', fita_l1: '19x045branco tx' }))
    expect(f).toMatchObject({ cor: 'branco tx', resumo: '2C + 1L · C1 C2 L1', medida: '19x045', tem: true })
    expect(f.lados).toEqual({ c1: true, c2: true, l1: true, l2: false })
  })

  it('quatro lados e duas medidas, cada uma com os lados dela', () => {
    const f = fitaDaPeca(
      peca({ fita_c1: '35x045branco tx', fita_c2: '35x045branco tx', fita_l1: '19x045branco tx', fita_l2: '19x045branco tx' }),
    )
    expect(f.resumo).toBe('4 lados · C1 C2 L1 L2')
    expect(f.medida).toBe('35x045 C1 C2 · 19x045 L1 L2')
  })

  it('sem fita', () => {
    expect(fitaDaPeca(peca({}))).toMatchObject({ cor: 'Sem fita de borda', resumo: '', medida: '', tem: false })
  })
})

describe('a colagem', () => {
  it('numera por móvel: o mesmo par tem o mesmo código; D e E contam à parte', () => {
    const pecas = [
      peca({ numero: 1, colagem_tipo: 'E', colagem_par: 7 }),
      peca({ numero: 2, colagem_tipo: 'E', colagem_par: 7 }),
      peca({ numero: 3 }),
      peca({ numero: 4, colagem_tipo: 'D', colagem_par: 2 }),
      peca({ numero: 5, colagem_tipo: 'D', colagem_par: 2 }),
      peca({ numero: 6, colagem_tipo: 'E', colagem_par: 9 }),
    ]
    const c = codigosDeColagem(pecas)
    expect(pecas.map((p) => c.get(p) ?? '')).toEqual(['E1', 'E1', '', 'D1', 'D1', 'E2'])
  })
})

describe('o endereço do QR', () => {
  it('é o mesmo do 3D da tela de Modelos, com o domínio, a versão e a peça', () => {
    expect(enderecoDoQr('https://sistema.exemplo/', 'a4dba40c', 1, 12)).toBe(
      `https://sistema.exemplo${enderecoDo3d('a4dba40c', { versao: 1, peca: 12 })}`,
    )
  })
})

describe('as etiquetas da impressão', () => {
  const resposta: RespostaDasEtiquetas = {
    moveis: [
      { card_id: 10, pedido_numero: 14217, reposicao: false, movel: 'Balcão da pia', versao_id: 1 },
      { card_id: 11, pedido_numero: null, reposicao: true, movel: 'Balcão da pia', versao_id: 1 },
    ],
    versoes: [
      {
        id: 1,
        versao: 2,
        situacao: 'pendente',
        modelo: { id: 5, codigo: 'b41c0f3a', nome: 'Balcão 2PT' },
        pecas: [
          peca({ numero: 2, nome: 'Tampo', material: 'PRETO_FLORA', colagem_tipo: 'D', colagem_par: 1 }),
          peca({ numero: 1, fita_c1: '19x045branco tx', fita_c2: '19x045branco tx', fita_l1: '19x045branco tx' }),
          peca({ numero: 3, nome: 'Fundo', material: 'PRETO_GUARARAPES', colagem_tipo: 'D', colagem_par: 1 }),
          peca({ numero: 4, nome: 'tubo pé', tipo: 'tubo', comprimento_mm: 717, largura_mm: null, espessura_mm: null, perfil: '50x30', veio: null }),
        ],
      },
    ],
    sem_etiqueta: [],
  }

  it('na ordem dos cards e das peças, com o topo, o rodapé e a marca só onde a cor se repete', () => {
    const e = montarEtiquetas(resposta, 'https://s')
    expect(e).toHaveLength(8)
    expect(e.map((x) => x.numero).slice(0, 4)).toEqual(['1', '2', '3', '4'])
    expect(e[0]).toMatchObject({
      topo: 'PEDIDO 14217',
      movel: 'Balcão da pia',
      nome: 'Lateral direita',
      medidas: '716 × 550 × 15,5 mm',
      material: 'BRANCO TX',
      colagem: '',
      qr: 'https://s/fabrica/produtos/modelos/b41c0f3a/3d?versao=2&peca=1',
      rodape: { referencia: 'Pedido 14217', peca: 'peça 1', de: 'de 4', fita: 'fita 19x045' },
    })
    // PRETO de duas marcas na mesma impressão: a marca vai junto
    expect(e[1]).toMatchObject({ material: 'PRETO · Flora', colagem: 'D1' })
    expect(e[2]).toMatchObject({ material: 'PRETO · Guararapes', colagem: 'D1' })
    // o tubo não leva fita
    expect(e[3]).toMatchObject({ fita: null, medidas: '717 mm · tubo 50x30' })
    expect(e[4]).toMatchObject({ topo: 'REPOSIÇÃO', rodape: { referencia: 'Reposição' } })
  })

  it('o resumo diz quantas e quais modelos não estão aprovados', () => {
    expect(resumoDaImpressao(resposta)).toEqual({
      etiquetas: 8,
      moveis: 2,
      naoAprovados: [{ codigo: 'b41c0f3a', nome: 'Balcão 2PT', versao: 2 }],
    })
  })

  it('o nome do produto comprido demais dá lugar ao do modelo', () => {
    expect(nomeDoMovel('Balcão da pia', 'Balcão 2PT')).toBe('Balcão da pia')
    expect(nomeDoMovel('Balcão 2 portas 4 gavetas Branco TX 120 x 85 x 55 cm', 'Balcão 2PT_4GAV')).toBe('Balcão 2PT_4GAV')
    expect(nomeDoMovel(null, 'Balcão 2PT')).toBe('Balcão 2PT')
  })

  it('as medidas da chapa sem espessura', () => {
    expect(medidasDaPeca(peca({ espessura_mm: null }))).toBe('716 × 550 mm')
  })
})

describe('o desenho e a página', () => {
  const e = montarEtiquetas(
    {
      moveis: [{ card_id: 1, pedido_numero: 14217, reposicao: false, movel: 'Balcão da pia', versao_id: 1 }],
      versoes: [
        {
          id: 1,
          versao: 1,
          situacao: 'aprovada',
          modelo: { id: 1, codigo: 'abc12345', nome: 'Balcão' },
          pecas: [peca({ numero: 12, colagem_tipo: 'E', colagem_par: 1, fita_c1: '19x045branco tx' })],
        },
      ],
      sem_etiqueta: [],
    },
    'https://s',
  )

  it('a etiqueta traz o número, a colagem, o nome, as medidas, o material, a fita, o QR e o rodapé', () => {
    const html = htmlDaEtiqueta(e[0], { medir: medidorAproximado, qr: (t) => `<svg data-qr="${t}"></svg>` })
    for (const t of ['PEDIDO 14217', 'Balcão da pia', '>12<', '>E1<', 'Lateral direita', '716 × 550 × 15,5 mm', 'BRANCO TX', 'branco tx', '1C · C1'])
      expect(html).toContain(t)
    expect(html).toContain('data-qr="https://s/fabrica/produtos/modelos/abc12345/3d?versao=1&amp;peca=12"'.replace('&amp;', '&'))
    expect(html).toContain('<b>peça 12</b> de 1 · fita 19x045')
    // sem código de barras, a faixa não aparece
    expect(html).not.toContain('class="e barras"')
  })

  it('a página do rolo tem uma etiqueta por página de 100 × 50 mm; a da A4, 10 por folha', () => {
    const rolo = paginaDeImpressao(e, 'rolo', medidorAproximado)
    expect(rolo).toContain('@page{size:100mm 50mm;margin:0}')
    expect(rolo).toContain('1 etiqueta de 100 × 50 mm. Se a janela de impressão não abrir sozinha, aperte Ctrl+P.')
    const a4 = paginaDeImpressao(Array(12).fill(e[0]), 'a4', medidorAproximado)
    expect(a4).toContain('@page{size:A4 portrait')
    expect(a4.match(/class="folha"/g)).toHaveLength(2)
    expect(avisoDaPagina(12, 'a4')).toContain('em 2 folhas A4')
  })
})
