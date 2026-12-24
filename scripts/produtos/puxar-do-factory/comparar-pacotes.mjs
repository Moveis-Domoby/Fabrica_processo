/**
 * SESSAO-93 · COMPARAR DOIS PACOTES DO MESMO MÓVEL (o velho e o novo), peça a peça.
 *
 *   node scripts/produtos/puxar-do-factory/comparar-pacotes.mjs <pacote-velho.json> <pacote-novo.json>
 *
 * Casa as peças pelo número (o mesmo do 3D e da etiqueta) e diz o que entrou, o que saiu e o
 * que mudou em cada uma: nome, medidas, material, veio, fitas, colagem e as usinagens (furos e
 * rasgos, com a largura e a profundidade de cada rasgo). Também diz se as medidas do móvel,
 * o peso e a forma 3D mudaram. Só lê.
 */
import { readFile } from 'node:fs/promises'

const mm = (n) => (n == null ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }))

/** Um rasgo em texto: a face, a largura e a profundidade (como o FACTORY dá). */
function rasgoEmTexto(r) {
  // o FACTORY dá o rasgo como um polígono (pts, em mm, no desenho da chapa), a face e a profundidade (depth):
  // a largura é a menor medida do polígono; o comprimento, a maior
  let larg = r.largura ?? null
  let comp = null
  if (Array.isArray(r.pts) && r.pts.length) {
    const xs = r.pts.map((p) => p[0])
    const ys = r.pts.map((p) => p[1])
    const dx = Math.max(...xs) - Math.min(...xs)
    const dy = Math.max(...ys) - Math.min(...ys)
    larg = Math.min(dx, dy)
    comp = Math.max(dx, dy)
  }
  const prof = r.profundidade ?? r.depth ?? null
  const partes = [r.tipo ? String(r.tipo) : 'rasgo', larg != null ? `${mm(larg)} mm de largura` : null,
    prof != null ? `${mm(prof)} mm de fundo` : null, comp != null ? `${mm(comp)} mm de comprimento` : null, r.face != null ? `face ${r.face}` : null]
  return partes.filter(Boolean).join(', ')
}

export function resumoDaPeca(p) {
  const furos = (p.usinagens ?? []).filter((u) => u.furo).length
  const rasgos = (p.usinagens ?? []).filter((u) => u.rasgo).map((u) => u.rasgo)
  return {
    nome: p.nome,
    medidas: p.tipo === 'tubo' ? `${p.perfil} · ${mm(p.comprimento_mm)}` : `${mm(p.comprimento_mm)} × ${mm(p.largura_mm)} × ${mm(p.espessura_mm)}`,
    material: p.material,
    veio: p.veio,
    fitas: p.fitas ? ['c1', 'c2', 'l1', 'l2'].map((k) => `${k}:${p.fitas[k] ?? '-'}`).join(' ') : '',
    colagem: p.colagem ? `${p.colagem.tipo}${p.colagem.par}` : '',
    furos,
    rasgos: rasgos.map(rasgoEmTexto).sort(),
    rasgosCru: rasgos,
  }
}

export function compararPacotes(velho, novo) {
  const linhas = []
  const vM = velho.medidas_mm
  const nM = novo.medidas_mm
  if (JSON.stringify(vM) !== JSON.stringify(nM))
    linhas.push(`medidas do móvel: ${mm(vM.largura)} × ${mm(vM.altura)} × ${mm(vM.profundidade)} → ${mm(nM.largura)} × ${mm(nM.altura)} × ${mm(nM.profundidade)} mm`)
  if (velho.peso_kg !== novo.peso_kg) linhas.push(`peso: ${mm(velho.peso_kg)} → ${mm(novo.peso_kg)} kg`)
  if (velho.pecas.length !== novo.pecas.length) linhas.push(`peças: ${velho.pecas.length} → ${novo.pecas.length}`)
  const porRef = (ps) => new Map(ps.map((p) => [p.ref, p]))
  const v = porRef(velho.pecas)
  const n = porRef(novo.pecas)
  for (const ref of [...new Set([...v.keys(), ...n.keys()])].sort((a, b) => a - b)) {
    const a = v.get(ref)
    const b = n.get(ref)
    if (!a) {
      const rb = resumoDaPeca(b)
      linhas.push(`peça ${ref} ENTROU: ${rb.nome} ${rb.medidas} mm, ${rb.material}${rb.rasgos.length ? `, rasgos: ${rb.rasgos.join(' | ')}` : ''}`)
      continue
    }
    if (!b) {
      const ra = resumoDaPeca(a)
      linhas.push(`peça ${ref} SAIU: ${ra.nome} ${ra.medidas} mm, ${ra.material}${ra.rasgos.length ? `, rasgos: ${ra.rasgos.join(' | ')}` : ''}`)
      continue
    }
    const ra = resumoDaPeca(a)
    const rb = resumoDaPeca(b)
    const mud = []
    for (const k of ['nome', 'medidas', 'material', 'veio', 'fitas', 'colagem', 'furos']) {
      if (String(ra[k]) !== String(rb[k])) mud.push(`${k}: ${ra[k]} → ${rb[k]}`)
    }
    if (ra.rasgos.join('|') !== rb.rasgos.join('|')) mud.push(`rasgos: [${ra.rasgos.join(' | ') || 'nenhum'}] → [${rb.rasgos.join(' | ') || 'nenhum'}]`)
    if (mud.length) linhas.push(`peça ${ref} (${rb.nome}): ${mud.join('; ')}`)
  }
  if (JSON.stringify(velho.forma3d) !== JSON.stringify(novo.forma3d)) linhas.push('a forma 3D mudou')
  return linhas
}

const ehPrincipal = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())
if (ehPrincipal && process.argv[3]) {
  const velho = JSON.parse(await readFile(process.argv[2], 'utf8'))
  const novo = JSON.parse(await readFile(process.argv[3], 'utf8'))
  const linhas = compararPacotes(velho, novo)
  console.log(`${novo.modelo.nome} (${novo.modelo.codigo}):`)
  console.log(linhas.length ? linhas.map((l) => `  - ${l}`).join('\n') : '  nada mudou')
}
