/** Os cards e os arquivos de mentira da vitrine — enviados por `anexarAoCard`, o caminho de verdade. */
import { anexarAoCard } from '@/kanban/janela/api'
import { pedirLocal, supabase } from './supabaseLocal'

async function desenho(largura: number, altura: number, cor: string, texto: string, mime: string): Promise<File> {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(0, 0, largura, altura)
  g.addColorStop(0, cor)
  g.addColorStop(1, '#f3ead9')
  x.fillStyle = g
  x.fillRect(0, 0, largura, altura)
  // ruído de foto (senão o arquivo fica leve demais para medir o peso da miniatura)
  for (let i = 0; i < 9000; i += 1) {
    x.fillStyle = `rgba(${(i * 37) % 255},${(i * 91) % 255},${(i * 53) % 255},.12)`
    x.fillRect((i * 7919) % largura, (i * 104729) % altura, 14, 14)
  }
  x.strokeStyle = '#3b2a1a'
  x.lineWidth = largura / 100
  x.strokeRect(largura * 0.15, altura * 0.15, largura * 0.7, altura * 0.7)
  for (let i = 1; i < 4; i += 1) x.strokeRect(largura * 0.15, altura * (0.15 + i * 0.175), largura * 0.7, 1)
  x.fillStyle = '#1d1d1d'
  x.font = `bold ${Math.round(largura / 14)}px sans-serif`
  x.fillText(texto, largura * 0.2, altura * 0.3)
  const b = await new Promise<Blob>((ok) => c.toBlob((v) => ok(v!), mime, 0.9))
  return new File([b], `${texto}.${mime.split('/')[1].replace('jpeg', 'jpg')}`, { type: mime })
}

/** Um PDF de verdade, escrito à mão (Helvetica sem a fonte dentro — pede as fontes de apoio). */
function pdf(nome: string, paginas: number): File {
  const obj: string[] = []
  obj[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  obj[2] = `<< /Type /Pages /Count ${paginas} /Kids [${Array.from({ length: paginas }, (_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`
  obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  for (let i = 0; i < paginas; i += 1) {
    const linhas = Array.from({ length: 22 }, (_, k) => `BT /F1 11 Tf 60 ${640 - k * 24} Td (Peca ${k + 1}  -  MDF 15 mm  -  ${600 + k * 10} x ${300 + i * 5} mm  -  fita nos 4 lados) Tj ET`).join('\n')
    const c = `0.1 0.3 0.6 rg 40 720 515 70 re f 1 1 1 rg BT /F1 24 Tf 60 745 Td (${nome} - folha ${i + 1}) Tj ET 0 0 0 rg\n${linhas}\n1 w 50 90 495 580 re S`
    obj[4 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${5 + i * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`
    obj[5 + i * 2] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`
  }
  let t = '%PDF-1.4\n'
  const pos: number[] = []
  for (let i = 1; i < obj.length; i += 1) {
    pos[i] = t.length
    t += `${i} 0 obj\n${obj[i]}\nendobj\n`
  }
  const x = t.length
  t += `xref\n0 ${obj.length}\n0000000000 65535 f \n${pos.slice(1).map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${obj.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
  return new File([t], `${nome}.pdf`, { type: 'application/pdf' })
}

/** 2 s de apito (WAV). */
function audio(): File {
  const n = 16000
  const b = new DataView(new ArrayBuffer(44 + n))
  const txt = (o: number, s: string) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)))
  txt(0, 'RIFF'); b.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true)
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); txt(36, 'data'); b.setUint32(40, n, true)
  for (let i = 0; i < n; i += 1) b.setUint8(44 + i, 128 + 60 * Math.sin(i / 3))
  return new File([b.buffer], 'recado.wav', { type: 'audio/wav' })
}

export async function semear(dizer: (t: string) => void) {
  const saida: string[] = []
  const diz = (t: string) => { saida.push(t); dizer(saida.join('\n')) }
  const { data: setores } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_setores', filtros: [], ordem: [['ordem', true]] }))
  const id = (codigo: string) => (setores as { id: number; codigo: string }[]).find((s) => s.codigo === codigo)!.id
  const card = async (titulo: string, setor: number | null, prioridade: string | null = null) => {
    const r = await supabase.rpc('plt_fn_avulso_criar', { p_titulo: titulo, ...(setor ? { p_setor_id: setor } : {}), ...(prioridade ? { p_prioridade: prioridade } : {}) })
    if (r.error) throw new Error(r.error.message)
    return r.data.card_id as number
  }
  const word = () => new File(['PK de mentira'], 'Lista de ferragens.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
  const heic = () => new File(['heic de mentira'], 'IMG_2044.heic', { type: 'image/heic' })
  const L = id('limpeza_embalagem')

  const c1 = await card('Estante Nicho Louro Freijó — 3 unidades', L, 'urgente')
  for (const f of [await desenho(1600, 1200, '#b07b3f', 'Estante', 'image/jpeg'), pdf('Projeto da estante', 12), await desenho(700, 1400, '#4d7a5a', 'Lateral', 'image/png'), word(), audio()]) await anexarAoCard(c1, f, f.type.startsWith('audio') ? { duracaoS: 2 } : {})
  await anexarAoCard(await card('Mesa de cabeceira — desenho em PDF', L), pdf('Mesa de cabeceira', 3))
  const velho = await card('Painel ripado — PDF de antes', L)
  await anexarAoCard(velho, pdf('Painel ripado', 5))
  await anexarAoCard(await card('Rack Minimal — lista em Word', L), word())
  await anexarAoCard(await card('Foto do iPhone (HEIC)', L), heic())
  await anexarAoCard(await card('Só com áudio', L), audio(), { duracaoS: 2 })
  await card('Sem anexo nenhum', L)
  for (let i = 1; i <= 12; i += 1) await anexarAoCard(await card(`Nicho avulso ${i}`, L), await desenho(1200, 900, `hsl(${i * 30} 45% 55%)`, `Nicho ${i}`, 'image/jpeg'))
  // os anexos de antes não têm miniatura nem prévia borrada
  await pedirLocal('/sql', `update public.plt_anexos set miniatura = null, thumbhash = null, largura = null, altura = null where card_id = ${velho} or nome_arquivo in ('Nicho 1.jpg', 'Nicho 2.jpg'); delete from storage.objects where name like '${velho}/mini/%'`)
  for (const s of ['secc', 'cnc', 'furacao', 'fitamento', 'metalurgica', 'montagem']) {
    const st = (setores as { id: number; codigo: string }[]).find((x) => x.codigo === s)
    if (st) await anexarAoCard(await card(`Card do ${s.toUpperCase()}`, st.id), await desenho(1000, 800, '#7a8fb0', s.toUpperCase(), 'image/png'))
  }
  // o PCP: um avulso ainda não lançado e um card de pedido, os dois com imagem
  await anexarAoCard(await card('Avulso ainda não lançado', null), await desenho(900, 700, '#a05050', 'No PCP', 'image/jpeg'))
  const r = await pedirLocal('/sql', `
    insert into public.clientes (nome) values ('Cliente de mentira');
    insert into public.pedidos (tiny_id, numero, cliente_id, situacao, data_pedido, data_prevista) select 973001, 973001, max(id), 'Aprovado', current_date, current_date + 10 from public.clientes;
    insert into public.pedido_itens (pedido_id, seq, id_produto, codigo, descricao, unidade, quantidade, valor_unitario) select id, 1, 555, '555', 'Mesa de jantar de mentira', 'UN', 1, 100 from public.pedidos where numero = 973001;`)
  diz(`pedido: ${JSON.stringify(r.error)}`)
  const { data: cards } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_cards', filtros: [['tipo', 'eq', 'pedido']], ordem: [] }))
  for (const c of cards as { id: number }[]) await anexarAoCard(c.id, await desenho(900, 700, '#a05050', 'Pedido', 'image/jpeg'))
  const { data: anexos } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_anexos', filtros: [], ordem: [['id', true]] }))
  diz(`cards de pedido: ${(cards as unknown[]).length}`)
  for (const a of anexos as { id: number; card_id: number; nome_arquivo: string; tamanho: number; miniatura: string | null; thumbhash: string | null }[]) {
    const peso = a.miniatura ? (await (await fetch(`/local/arquivo?c=${encodeURIComponent(a.miniatura)}`)).blob()).size : null
    diz(`${a.card_id} · ${a.nome_arquivo} · ${a.tamanho} B · miniatura ${peso ?? '—'} B · ${a.thumbhash ?? '—'}`)
  }
  diz('PRONTO')
}
