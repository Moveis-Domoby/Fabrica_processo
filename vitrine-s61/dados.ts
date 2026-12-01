/**
 * Os dados de MENTIRA da vitrine do Chat 2.0 (SESSAO-60 → SESSAO-61: + fotos,
 * vídeo, documentos e áudios; os arquivos são desenhados no navegador). Nomes inventados;
 * nada aqui vem do banco. As horas são relativas a "agora", para os
 * separadores (Hoje, Ontem, dia da semana) aparecerem como no uso real.
 */
const MIN = 60_000
const HORA = 60 * MIN
const DIA = 24 * HORA
export const agora = Date.now()
export const iso = (msAtras: number) => new Date(agora - msAtras).toISOString()

export const EU = '00000000-0000-4000-8000-000000000001'
export const PESSOAS = {
  eu: { id: EU, nome: 'Wellington Prado', foto_caminho: null },
  ana: { id: '00000000-0000-4000-8000-000000000002', nome: 'Ana Souza', foto_caminho: null },
  bruno: { id: '00000000-0000-4000-8000-000000000003', nome: 'Bruno Lima', foto_caminho: null },
  carla: { id: '00000000-0000-4000-8000-000000000004', nome: 'Carla Menezes de Albuquerque Figueiredo', foto_caminho: null },
  davi: { id: '00000000-0000-4000-8000-000000000005', nome: 'Davi Rocha', foto_caminho: null },
  elisa: { id: '00000000-0000-4000-8000-000000000006', nome: 'Elisa Fontes', foto_caminho: null },
}

type Linha = Record<string, unknown>

function conversa(parcial: Linha): Linha {
  return {
    foto_caminho: null,
    outro_id: null,
    outro_ativo: null,
    papel: 'membro',
    pode_escrever: true,
    administra: false,
    membros: 6,
    ultima_tipo: 'texto',
    ultima_previa_dados: null,
    ultima_apagada: false,
    ultima_autor_id: PESSOAS.ana.id,
    ultima_autor_nome: 'Ana Souza',
    nao_lidas: 0,
    mencoes_nao_lidas: 0,
    fixada_em: null,
    arquivada: false,
    silenciada_ate: null,
    marcada_nao_lida: false,
    total_nao_lidas: null,
    arquivadas: null,
    ...parcial,
  }
}

export const CONVERSAS: Linha[] = [
  conversa({ conversa_id: 1, tipo: 'avisos', titulo: 'Avisos gerais', pode_escrever: true, membros: 31, fixada_em: iso(30 * DIA), atividade_em: iso(3 * HORA), ultima_id: 900, ultima_previa: 'Amanhã a fábrica abre às 7h — tragam o EPI.', ultima_lida_id: 899, nao_lidas: 1 }),
  conversa({ conversa_id: 2, tipo: 'canal', titulo: 'Montagem — turno da manhã', administra: true, papel: 'administrador', fixada_em: iso(20 * DIA), atividade_em: iso(2 * MIN), ultima_id: 2040, ultima_previa: 'Chegou a chapa de MDF branco', ultima_lida_id: 2037, nao_lidas: 3, mencoes_nao_lidas: 1 }),
  conversa({ conversa_id: 3, tipo: 'particular', titulo: 'Bruno Lima', outro_id: PESSOAS.bruno.id, outro_ativo: true, membros: 2, fixada_em: iso(10 * DIA), atividade_em: iso(40 * MIN), ultima_id: 3010, ultima_previa: '', ultima_tipo: 'audio', ultima_previa_dados: { duracao_s: 42 }, ultima_autor_id: PESSOAS.bruno.id, ultima_autor_nome: 'Bruno Lima', ultima_lida_id: 3010 }),
  conversa({ conversa_id: 4, tipo: 'particular', titulo: 'Carla Menezes de Albuquerque Figueiredo', outro_id: PESSOAS.carla.id, outro_ativo: true, membros: 2, atividade_em: iso(15 * MIN), ultima_id: 4005, ultima_previa: 'Fechado! Mando o relatório amanhã cedo, com as medidas da cozinha planejada do cliente', ultima_autor_id: PESSOAS.carla.id, ultima_autor_nome: 'Carla Menezes', ultima_lida_id: 4005, marcada_nao_lida: true }),
  conversa({ conversa_id: 5, tipo: 'canal', titulo: 'FURAÇÃO e FITAMENTO', atividade_em: iso(55 * MIN), ultima_id: 5022, ultima_previa: '', ultima_tipo: 'anexo', ultima_previa_dados: { imagem: true }, ultima_autor_id: PESSOAS.davi.id, ultima_autor_nome: 'Davi Rocha', ultima_lida_id: 5010, nao_lidas: 12, silenciada_ate: 'infinity' }),
  conversa({ conversa_id: 6, tipo: 'particular', titulo: 'Davi Rocha', outro_id: PESSOAS.davi.id, outro_ativo: true, membros: 2, atividade_em: iso(3 * HORA), ultima_id: 6003, ultima_previa: '', ultima_tipo: 'chamada', ultima_previa_dados: { situacao: 'perdida' }, ultima_autor_id: PESSOAS.davi.id, ultima_autor_nome: 'Davi Rocha', ultima_lida_id: 6002, nao_lidas: 1 }),
  conversa({ conversa_id: 7, tipo: 'canal', titulo: 'PCP e Expedição', atividade_em: iso(1 * DIA + 2 * HORA), ultima_id: 7100, ultima_previa: 'Precisamos fechar a rota de quinta?', ultima_tipo: 'enquete', ultima_autor_id: PESSOAS.elisa.id, ultima_autor_nome: 'Elisa Fontes', ultima_lida_id: 7100 }),
  conversa({ conversa_id: 8, tipo: 'particular', titulo: 'Elisa Fontes', outro_id: PESSOAS.elisa.id, outro_ativo: true, membros: 2, atividade_em: iso(2 * DIA), ultima_id: 8004, ultima_previa: 'Mensagem apagada', ultima_apagada: true, ultima_autor_id: PESSOAS.elisa.id, ultima_autor_nome: 'Elisa Fontes', ultima_lida_id: 8004 }),
  conversa({ conversa_id: 9, tipo: 'canal', titulo: 'Logística — ROTAS', atividade_em: iso(4 * DIA), ultima_id: 9001, ultima_previa: 'Chat Líder adicionou Davi Rocha', ultima_tipo: 'sistema', ultima_autor_id: null, ultima_autor_nome: 'Sistema', ultima_lida_id: 9001 }),
  ...Array.from({ length: 12 }, (_, i) =>
    conversa({
      conversa_id: 100 + i,
      tipo: i % 3 === 0 ? 'particular' : 'canal',
      titulo: i % 3 === 0 ? `Pessoa da fábrica ${i + 1}` : `Grupo ${i + 1} — SECC`,
      outro_id: i % 3 === 0 ? `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}` : null,
      outro_ativo: i % 3 === 0 ? true : null,
      atividade_em: iso((6 + i) * DIA),
      ultima_id: 10000 + i,
      ultima_previa: `Mensagem antiga ${i + 1}`,
      ultima_lida_id: 10000 + i,
    }),
  ),
]
export const ARQUIVADAS: Linha[] = [
  conversa({ conversa_id: 50, tipo: 'canal', titulo: 'Inventário de outubro', atividade_em: iso(20 * DIA), ultima_id: 5000, ultima_previa: 'Contagem encerrada, obrigado a todos', ultima_lida_id: 5000, arquivada: true }),
]

type Msg = Record<string, unknown>
function m(id: number, autor: { id: string; nome: string } | null, texto: string, msAtras: number, extra: Msg = {}): Msg {
  return {
    id,
    conversa_id: 2,
    autor_id: autor?.id ?? null,
    autor_nome: autor?.nome ?? 'Sistema',
    autor_foto: null,
    tipo: 'texto',
    texto,
    dados: null,
    criada_em: iso(msAtras),
    card_id: null,
    editada_em: null,
    apagada_em: null,
    editada_vezes: 0,
    encaminhada: false,
    cliente_id: null,
    resposta: null,
    reacoes: [],
    favorita: false,
    ...extra,
  }
}

const { eu, ana, bruno, carla, davi } = PESSOAS
/** A conversa da vitrine: o grupo da Montagem, da mais nova para a mais antiga. */
export function mensagensDoGrupo(): Msg[] {
  const lista: Msg[] = [
    m(2048, bruno, '', 30_000, { tipo: 'audio', ouvido: false, dados: audio(bruno, 9, 1) }),
    m(2047, bruno, '', 60_000, { tipo: 'audio', ouvido: false, dados: audio(bruno, 42, 2) }),
    m(2046, eu, '', 70_000, { tipo: 'audio', ouvido: true, dados: audio(eu, 18, 3) }),
    m(2045, ana, 'Fotos da entrega de ontem — conferir o acabamento', 80_000, { tipo: 'anexo', dados: anexo(Array.from({ length: 6 }, (_, i) => foto(ana, i + 10, i % 2 ? 1200 : 1600, i % 2 ? 1600 : 1200))) }),
    m(2044, davi, '', 90_000, { tipo: 'anexo', dados: anexo([video(davi)]) }),
    m(2043, eu, 'O tampo ficou assim 👇', 100_000, { tipo: 'anexo', dados: anexo([foto(eu, 3, 1600, 900)]) }),
    m(2042, ana, '', 110_000, { tipo: 'anexo', dados: anexo([foto(ana, 4, 900, 1600), foto(ana, 5, 1600, 1200), foto(ana, 6, 1600, 1200)]) }),
    m(2041, carla, 'Planilha nova do PCP: https://docs.google.com/spreadsheets/d/exemplo e o manual em https://domoby.com.br/manual', 115_000),
    m(2040, ana, 'Chegou a chapa de MDF branco', 2 * MIN, {
      reacoes: [{ emoji: '👍', qtd: 2, minha: false }],
    }),
    m(2039, davi, '@Wellington confere a medida do tampo, por favor?', 4 * MIN, { dados: { mencoes: [EU] } }),
    m(2038, bruno, 'Vou descarregar com a empilhadeira 🚜', 5 * MIN),
    m(2037, eu, 'Ótimo, *obrigado*! Já estou indo ao galpão.', 20 * MIN, {
      resposta: { id: 2030, autor_id: ana.id, autor_nome: 'Ana Souza', tipo: 'texto', texto: 'A chapa chega antes do almoço', previa_dados: null, apagada: false },
      reacoes: [{ emoji: '❤️', qtd: 1, minha: false }],
    }),
    m(2036, eu, 'Lista para hoje:\n- 3 guarda-roupas 6 portas\n- 2 cômodas\n- 1 cozinha planejada\n\n_Prioridade:_ o pedido 13901', 25 * MIN, { favorita: true }),
    m(2035, eu, 'Segue o procedimento novo: https://domoby.com.br/procedimentos/montagem e o ~antigo~ não vale mais.', 30 * MIN, { editada_em: iso(29 * MIN), editada_vezes: 1 }),
    m(2034, carla, 'Mensagem encaminhada do PCP: a rota de quinta saiu', 35 * MIN, { encaminhada: true }),
    m(2033, davi, 'As medidas da cozinha do cliente', 40 * MIN, { tipo: 'anexo', dados: anexo([doc(davi, 'medidas-cozinha-planejada-do-cliente-13901.pdf', 'application/pdf', 1_240_000), doc(davi, 'pecas.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 48_000)]) }),
    m(2032, null, 'Ana Souza adicionou Davi Rocha', 45 * MIN, { tipo: 'sistema', dados: { acao: 'membro_adicionado' } }),
    m(2031, ana, 'Texto comprido para ver a bolha quebrar bem: ' + 'a montagem do guarda-roupa de seis portas precisa conferir o esquadro antes de fixar as dobradiças, '.repeat(3), 50 * MIN),
    m(2030, ana, 'A chapa chega antes do almoço', 2 * HORA),
    m(2029, eu, '```\nTampo: 1800 x 600 mm\nBorda: 22 mm\n```', 3 * HORA),
    m(2028, bruno, 'Bom dia, turma!', 26 * HORA, { reacoes: [{ emoji: '😂', qtd: 1, minha: true }, { emoji: '🙏', qtd: 3, minha: false }] }),
    m(2027, null, 'Hoje é aniversário da Ana Souza! 🎉 Deixe os parabéns aqui.', 27 * HORA, { tipo: 'aniversario' }),
    m(2026, eu, 'Mensagem apagada', 3 * DIA, { texto: null, apagada_em: iso(3 * DIA - MIN) }),
  ]
  for (let i = 0; i < 30; i++) {
    lista.push(m(2025 - i, i % 2 ? ana : eu, `Mensagem mais antiga número ${30 - i}`, 4 * DIA + i * HORA))
  }
  return lista
}

// --- os arquivos de mentira (o armário falso desenha cada um pelo caminho)
let n = 0
const uuid = (i: number) => `0000${String(i).padStart(4, '0')}-0000-4000-8000-${String(i).padStart(12, '0')}`
export function foto(autor: { id: string }, i: number, largura: number, altura: number) {
  const c = `2/${autor.id}/${uuid(1000 + i)}.webp`
  return { caminho: c, nome: `foto-${i}.webp`, mime: 'image/webp', tamanho: 180_000 + i * 1000, largura, altura, miniatura: `2/${autor.id}/${uuid(2000 + i)}.webp`, thumbhash: 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG' }
}
export function video(autor: { id: string }) {
  return { caminho: `2/${autor.id}/${uuid(3001)}.webm`, nome: 'montagem-do-tampo.webm', mime: 'video/webm', tamanho: 3_400_000, largura: 1280, altura: 720, duracao_s: 12, miniatura: `2/${autor.id}/${uuid(3002)}.webp`, thumbhash: '3OcRJYB4d3h/iIeHeEh3eIhw+j3A' }
}
export function doc(autor: { id: string }, nome: string, mime: string, tamanho: number) {
  n += 1
  return { caminho: `2/${autor.id}/${uuid(5000 + n)}.${nome.split('.').pop()}`, nome, mime, tamanho }
}
export function audio(autor: { id: string }, duracao: number, i: number) {
  const onda = btoa(String.fromCharCode(...Array.from({ length: 64 }, (_, k) => Math.round(40 + 200 * Math.abs(Math.sin((k + i * 7) / 4)) * (0.5 + 0.5 * Math.sin(k / 9))))))
  return { caminho: `2/${autor.id}/${uuid(7000 + i)}.webm`, mime: 'audio/webm', tamanho: duracao * 3000, duracao_s: duracao, onda }
}
export function anexo(arquivos: Record<string, unknown>[]) {
  const midia = (a: Record<string, unknown>, t: string) => !a.documento && String(a.mime).startsWith(t)
  return {
    arquivos,
    nome: arquivos[0].nome,
    mime: arquivos[0].mime,
    ...(arquivos.every((a) => midia(a, 'image/')) ? { imagem: true } : {}),
    ...(arquivos.every((a) => midia(a, 'video/')) ? { video: true } : {}),
  }
}

export const FIXADAS = [
  { mensagem_id: 2036, autor_nome: 'Wellington Prado', tipo: 'texto', texto: 'Lista para hoje: 3 guarda-roupas 6 portas…', previa_dados: null, fixada_por_nome: 'Wellington Prado', fixada_em: iso(24 * MIN) },
  { mensagem_id: 2030, autor_nome: 'Ana Souza', tipo: 'texto', texto: 'A chapa chega antes do almoço', previa_dados: null, fixada_por_nome: 'Wellington Prado', fixada_em: iso(10 * MIN) },
]

export const FAVORITAS = [
  { mensagem_id: 2036, conversa_id: 2, conversa_tipo: 'canal', conversa_titulo: 'Montagem — turno da manhã', autor_id: EU, autor_nome: 'Wellington Prado', autor_foto: null, tipo: 'texto', texto: 'Lista para hoje:\n- 3 guarda-roupas 6 portas\n- 2 cômodas', previa_dados: null, apagada: false, criada_em: iso(25 * MIN) },
  { mensagem_id: 3009, conversa_id: 3, conversa_tipo: 'particular', conversa_titulo: 'Bruno Lima', autor_id: bruno.id, autor_nome: 'Bruno Lima', autor_foto: null, tipo: 'audio', texto: '', previa_dados: { duracao_s: 75 }, apagada: false, criada_em: iso(2 * DIA) },
  { mensagem_id: 900, conversa_id: 1, conversa_tipo: 'avisos', conversa_titulo: 'Avisos gerais', autor_id: ana.id, autor_nome: 'Ana Souza', autor_foto: null, tipo: 'texto', texto: 'Regras novas do refeitório a partir de segunda-feira: horário das 11h30 às 13h, sem exceção.', previa_dados: null, apagada: false, criada_em: iso(9 * DIA) },
]
