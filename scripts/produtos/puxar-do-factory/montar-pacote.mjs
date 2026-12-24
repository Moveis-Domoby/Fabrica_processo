/**
 * SESSAO-93 · O PUXADOR DO FACTORY — as regras PURAS (sem disco, sem processo, sem banco),
 * para o puxador (puxar.mjs) e para o `npm test`.
 *
 * Recebe o que o leitor do FACTORY devolveu para um móvel (ler_movel.rb) e monta o pacote
 * do contrato (versão 1.1: o mesmo da 1 + a colagem da peça), no formato que a porta do
 * sistema valida (supabase/functions/_shared/pacote-do-movel.ts).
 *
 *  - Uma linha por peça FÍSICA (qtd 1), com o número da peça na forma 3D como `ref`: é o
 *    número que vai na etiqueta e no QR. As peças iguais saem da comparação, nunca de uma
 *    quantidade.
 *  - O comprimento é a medida no sentido do veio (contrato, regra 3): a lista do FACTORY
 *    chama de comprimento a MAIOR medida; quando o veio corre na menor, as duas trocam.
 *  - As fitas: c1/c2 são os dois lados do comprimento; l1/l2, os da largura. O lado sai da
 *    geometria da chapa que o leitor mediu (o comprimento de cada borda com fita), nunca de
 *    um rótulo.
 *  - Os tubos (não estão na forma 3D) ganham os números depois das chapas.
 */
import { createHash } from 'node:crypto'

/** O código de 8 letras do móvel no sistema: o mesmo da ficha da Carga do FACTORY (carga/gera_todas.rb). */
export function codigoDoArquivo(relativoAMoveis) {
  const rel = relativoAMoveis.replace(/\\/g, '/')
  return createHash('md5').update(rel.toLowerCase(), 'utf8').digest('hex').slice(0, 8)
}

const arred = (n, casas = 1) => Math.round(Number(n) * 10 ** casas) / 10 ** casas

/** Os lados com fita de uma peça → { c1, c2, l1, l2 } pela medida de cada borda. */
export function fitasDaPeca(lados, comprimento, largura) {
  const fitas = { c1: null, c2: null, l1: null, l2: null }
  // ordem estável: o lado "0" (x0/y0) antes do "1"
  const lista = Object.values(lados ?? {})
    .filter((l) => l && l.fita)
    .sort((a, b) => String(a.lado).localeCompare(String(b.lado)))
  for (const l of lista) {
    const borda = Number(l.borda_mm)
    const ehC = !Number.isFinite(borda) || Math.abs(borda - comprimento) <= Math.abs(borda - largura)
    const [a, b] = ehC ? ['c1', 'c2'] : ['l1', 'l2']
    const vaga = fitas[a] === null ? a : fitas[b] === null ? b : null
    if (vaga) fitas[vaga] = String(l.fita).trim().slice(0, 60)
    else {
      // peça quadrada com três ou quatro lados no mesmo grupo: o que sobra vai para o outro
      const outra = ['c1', 'c2', 'l1', 'l2'].find((k) => fitas[k] === null)
      if (outra) fitas[outra] = String(l.fita).trim().slice(0, 60)
    }
  }
  return fitas
}

/** O rótulo das fitas para a tela ("2C + 1L", "4 lados", "sem fita"). */
export function rotuloDasFitas(fitas) {
  if (!fitas) return 'sem fita'
  const c = (fitas.c1 ? 1 : 0) + (fitas.c2 ? 1 : 0)
  const l = (fitas.l1 ? 1 : 0) + (fitas.l2 ? 1 : 0)
  if (c + l === 0) return 'sem fita'
  if (c + l === 4) return '4 lados'
  return [c ? `${c}C` : null, l ? `${l}L` : null].filter(Boolean).join(' + ')
}

const ordenadas = (v) => [...v].map(Number).sort((a, b) => a - b)

/**
 * Confere a linha contra a peça do mesmo número na forma 3D (medidas com folga de 1,6 mm,
 * a mesma do teste do FACTORY, e o material). Devolve o motivo ou null.
 */
export function conferirComA3d(linha, pecaDa3d) {
  if (!pecaDa3d) return `a peça ${linha.n} da lista não existe na forma 3D`
  const a = ordenadas([linha.comprimento, linha.largura, linha.esp])
  const b = ordenadas([pecaDa3d.c, pecaDa3d.l, pecaDa3d.e])
  if (a.some((x, i) => Math.abs(x - b[i]) > 1.6))
    return `a peça ${linha.n} (${linha.nome}) mede ${a.join(' × ')} mm na lista e ${b.join(' × ')} mm na forma 3D`
  if (String(pecaDa3d.mat ?? '') !== String(linha.material ?? ''))
    return `a peça ${linha.n} (${linha.nome}) é ${linha.material} na lista e ${pecaDa3d.mat} na forma 3D`
  return null
}

/** A peça de chapa do contrato a partir da linha do leitor (já com o número da 3D). */
export function pecaDeChapa(linha) {
  let comprimento = arred(linha.comprimento)
  let largura = arred(linha.largura)
  if (linha.veio_na_largura) [comprimento, largura] = [largura, comprimento]
  const usinagens = [
    ...(linha.furos ?? []).map((furo) => ({ furo })),
    ...(linha.rasgos ?? []).map((rasgo) => ({ rasgo })),
  ]
  const peca = {
    ref: linha.n,
    nome: String(linha.nome || 'peça').trim().slice(0, 80),
    qtd: 1,
    tipo: 'chapa',
    comprimento_mm: comprimento,
    largura_mm: largura,
    espessura_mm: arred(linha.esp),
    material: String(linha.material || 'MDF').trim().slice(0, 60),
    veio: Boolean(linha.veio),
    fitas: fitasDaPeca(linha.fitas, comprimento, largura),
    usinagens,
  }
  const col = linha.colagem
  if (col && (col.tipo === 'D' || col.tipo === 'E') && Number.isInteger(col.par) && col.par >= 1) {
    peca.colagem = { tipo: col.tipo, par: col.par }
  }
  return peca
}

/** As peças de tubo (depois das chapas). A parede é a estimativa do próprio FACTORY (1,2 mm, carga/gera_ficha.rb). */
export function pecasDeTubo(tubos, primeiroRef) {
  return (tubos ?? []).map((t, i) => ({
    ref: primeiroRef + i,
    nome: `tubo ${String(t.origem || '').trim()}`.trim().slice(0, 80),
    qtd: 1,
    tipo: 'tubo',
    perfil: String(t.bitola || '').slice(0, 20),
    parede_mm: 1.2,
    comprimento_mm: arred(t.comp),
    material: String(t.acab || 'METALON').trim().slice(0, 60),
    usinagens: [],
  }))
}

/** O consumo de fita de borda (metros por fita), somado das bordas com fita das chapas. */
export function consumoDeFita(linhas) {
  const porFita = new Map()
  for (const l of linhas) {
    for (const lado of Object.values(l.fitas ?? {})) {
      if (!lado?.fita || !Number.isFinite(Number(lado.borda_mm))) continue
      const k = String(lado.fita).trim().slice(0, 60)
      porFita.set(k, (porFita.get(k) ?? 0) + Number(lado.borda_mm))
    }
  }
  return [...porFita.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([fita, mm]) => ({ codigo: fita, nome: `Fita de borda ${fita}`.slice(0, 120), qtd: arred(mm / 1000, 3), unidade: 'm' }))
}

/**
 * Monta o pacote de um móvel. `lido` = a resposta do ler_movel.rb; `forma` = o arquivo
 * da forma 3D (já lido); `movel` = { codigo, nome, linha, medidas_mm, peso_kg }.
 * Devolve { pacote, avisos } ou lança Error com o motivo (o móvel fica de fora).
 */
export function montarPacote({ lido, forma, movel, versao, alteradoEm, versaoPrograma }) {
  if (!lido?.ok) throw new Error(lido?.erro ? `o leitor não abriu: ${lido.erro}` : 'o leitor não respondeu')
  const linhas = lido.pecas ?? []
  if (linhas.length === 0 && (lido.tubos ?? []).length === 0) throw new Error('o leitor não achou nenhuma peça')
  const avisos = []
  const semNumero = linhas.filter((l) => !Number.isInteger(l.n))
  if (semNumero.length) throw new Error(`${semNumero.length} peça(s) da lista sem a peça correspondente na forma 3D`)
  const numeros = new Set()
  const porNumero = new Map((forma?.pecas ?? []).map((p) => [p.n, p]))
  for (const l of linhas) {
    if (numeros.has(l.n)) throw new Error(`o número ${l.n} saiu para duas peças da lista`)
    numeros.add(l.n)
    const motivo = conferirComA3d(l, porNumero.get(l.n))
    if (motivo) throw new Error(motivo)
  }
  const soNa3d = (forma?.pecas ?? []).filter((p) => !numeros.has(p.n))
  if (soNa3d.length) avisos.push(`${soNa3d.length} peça(s) da forma 3D fora da lista de corte: ${soNa3d.map((p) => `${p.n} ${p.nome}`).join(', ')}`)

  const chapas = [...linhas].sort((a, b) => a.n - b.n).map(pecaDeChapa)
  const maior = Math.max(0, ...chapas.map((p) => p.ref), ...(forma?.pecas ?? []).map((p) => p.n))
  const tubos = pecasDeTubo(lido.tubos, maior + 1)
  if (tubos.length) avisos.push(`${tubos.length} tubo(s): números ${maior + 1} a ${maior + tubos.length} (o tubo não está na forma 3D; a parede é a estimativa de 1,2 mm do FACTORY)`)

  const pacote = {
    formato: 'domoby-movel',
    versao_formato: 1.1,
    origem: { programa: 'FACTORY', versao_programa: String(versaoPrograma).slice(0, 60), instalacao: 'puxador-domoby' },
    modelo: {
      codigo: movel.codigo,
      nome: String(movel.nome).trim().slice(0, 120),
      linha: movel.linha ? String(movel.linha).slice(0, 120) : null,
      versao,
      alterado_em: alteradoEm,
    },
    medidas_mm: movel.medidas_mm,
    peso_kg: movel.peso_kg,
    pecas: [...chapas, ...tubos],
    ferragens: [],
    consumos: consumoDeFita(linhas),
    forma3d: forma ?? null,
    ficha_transporte: null,
    foto_png_base64: null,
  }
  return { pacote, avisos }
}

/** O conteúdo que decide "mudou ou não": o pacote sem a versão, a data e a versão do programa. */
export function conteudoDoPacote(pacote) {
  return {
    ...pacote,
    origem: { ...pacote.origem, versao_programa: null },
    modelo: { ...pacote.modelo, versao: null, alterado_em: null },
  }
}

/** Data e hora com o fuso de Brasília (o formato que o contrato pede). */
export function agoraComFuso(d = new Date()) {
  const t = new Date(d.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 19)
  return `${t}-03:00`
}
