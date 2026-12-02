/**
 * SESSAO-62 · as figurinhas de MENTIRA da vitrine: desenhadas no próprio
 * navegador (um emoji grande num círculo colorido, em WebP 512 × 512) — nenhum
 * arquivo de imagem no repositório, nenhuma chamada para fora. As portas das
 * figurinhas respondem daqui; o "armazenamento" guarda o que a tela sobe só
 * na memória da aba.
 *
 * Na URL: ?cena=figurinhas-vazia (ninguém tem figurinha) · ?cena=figurinhas-erro (a aba não carrega) · ?cena=muitas (120
 * nas minhas, para ver a grade e o "Ver mais") · ?admin=1 (o admin mexe no
 * pacote da empresa).
 */
type Dados = Record<string, unknown>

const parametros = new URLSearchParams(location.search)
const cena = parametros.get('cena')
export const ADMIN = parametros.get('admin') === '1'

const DESENHOS: [string, string][] = [
  ['👍', '#fde68a'],
  ['😂', '#bfdbfe'],
  ['🔨', '#fecaca'],
  ['🪚', '#bbf7d0'],
  ['☕', '#e9d5ff'],
  ['🚚', '#fed7aa'],
  ['🎉', '#a5f3fc'],
  ['🙏', '#fbcfe8'],
  ['📦', '#d9f99d'],
  ['💪', '#c7d2fe'],
]

const hex = (n: number) => n.toString(16).padStart(64, '0')

const imagens = new Map<string, string>()
function desenhar(emoji: string, cor: string, rotulo: string): string {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')!
  x.fillStyle = cor
  x.beginPath()
  x.arc(256, 256, 230, 0, Math.PI * 2)
  x.fill()
  x.lineWidth = 14
  x.strokeStyle = '#ffffff'
  x.stroke()
  x.font = "250px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif"
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(emoji, 256, 236)
  x.font = 'bold 54px Inter, sans-serif'
  x.fillStyle = '#1f2937'
  x.fillText(rotulo, 256, 420)
  return c.toDataURL('image/webp', 0.8)
}

interface Fig {
  id: number
  sha256: string
  animada: boolean
}
const figs: Fig[] = []
for (let i = 0; i < (cena === 'muitas' ? 130 : 10); i++) {
  const [emoji, cor] = DESENHOS[i % DESENHOS.length]
  const sha = hex(0xf1600 + i)
  imagens.set(sha, desenhar(emoji, cor, i < 10 ? ['Joia', 'Kkk', 'Bora', 'Serra', 'Café', 'Rota', 'Festa', 'Valeu', 'Pedido', 'Força'][i] : `Nº ${i + 1}`))
  figs.push({ id: 100 + i, sha256: sha, animada: i === 1 })
}
export const SHA_FIG = (i: number) => figs[i].sha256

const estado = {
  minhas: (cena === 'figurinhas-vazia' ? [] : figs.slice(0, cena === 'muitas' ? 120 : 6)).map((f, i) => ({
    ...f,
    favorita: i < 3,
    usada_em: new Date(Date.now() - i * 60_000).toISOString(),
  })) as (Fig & { favorita: boolean; usada_em: string })[],
  pacotes:
    cena === 'figurinhas-vazia'
      ? ([] as Dados[])
      : ([
          { id: 900, nome: 'Domoby', empresa: true },
          { id: 901, nome: 'Galpão', empresa: false },
          { id: 902, nome: 'Risadas da semana com um nome comprido de pacote', empresa: false },
          { id: 903, nome: 'Obra nova', empresa: false },
        ] as Dados[]),
  itens: new Map<number, number[]>([
    [900, [100, 105, 106, 107]],
    [901, [102, 103, 104]],
    [902, [101]],
  ]),
  proximoId: 5000,
}

function pacoteJson(p: Dados) {
  const itens = estado.itens.get(Number(p.id)) ?? []
  const capa = figs.find((f) => f.id === itens[0])?.sha256 ?? null
  return { ...p, qtd: itens.length, capa }
}

export const respostasFigurinhas: Record<string, (a: Dados) => unknown> = {
  plt_fn_chat_figurinhas_abrir: () => {
    if (cena === 'figurinhas-erro') throw new Error('Não deu para carregar as figurinhas. Confira a internet e tente de novo.')
    return {
    admin: ADMIN,
    limite: 60,
    pacotes: estado.pacotes.map(pacoteJson),
    minhas: [...estado.minhas].sort((a, b) => Number(b.favorita) - Number(a.favorita)).slice(0, 60),
    }
  },
  plt_fn_chat_figurinhas_minhas: (a) => {
    const ordem = [...estado.minhas].sort((x, y) => Number(y.favorita) - Number(x.favorita))
    const i = ordem.findIndex((f) => f.id === a.p_antes_id)
    return ordem.slice(i + 1, i + 61)
  },
  plt_fn_chat_figurinhas_do_pacote: (a) =>
    (estado.itens.get(Number(a.p_pacote_id)) ?? []).map((id, i) => {
      const f = figs.find((x) => x.id === id)!
      const m = estado.minhas.find((x) => x.id === id)
      return { ...f, ordem: i + 1, minha: Boolean(m), favorita: m?.favorita ?? false }
    }),
  plt_fn_chat_figurinha_acao: (a) => {
    const id = Number(a.p_figurinha_id)
    const f = figs.find((x) => x.id === id)
    if (!f) throw new Error('Esta figurinha não existe mais.')
    let m = estado.minhas.find((x) => x.id === id)
    const acao = String(a.p_acao)
    if (['adicionar', 'favoritar'].includes(acao) && !m) {
      m = { ...f, favorita: false, usada_em: new Date().toISOString() }
      estado.minhas.unshift(m)
    }
    if (acao === 'favoritar' && m) m.favorita = true
    if (acao === 'desfavoritar' && m) m.favorita = false
    if (acao === 'remover') estado.minhas = estado.minhas.filter((x) => x.id !== id)
    const destino = Number(a.p_pacote_id)
    if (acao === 'por_no_pacote' || acao === 'mover') {
      const p = estado.pacotes.find((x) => x.id === destino)
      if (p?.empresa && !ADMIN) throw new Error('Só o admin mexe no pacote da empresa.')
      const l = estado.itens.get(destino) ?? []
      if (!l.includes(id)) l.push(id)
      estado.itens.set(destino, l)
      if (acao === 'mover') estado.itens.set(Number(a.p_origem_id), (estado.itens.get(Number(a.p_origem_id)) ?? []).filter((x) => x !== id))
    }
    if (acao === 'tirar_do_pacote') estado.itens.set(destino, (estado.itens.get(destino) ?? []).filter((x) => x !== id))
    m = estado.minhas.find((x) => x.id === id)
    return { figurinha_id: id, minha: Boolean(m), favorita: m?.favorita ?? false }
  },
  plt_fn_chat_figurinha_pacote: (a) => {
    const acao = String(a.p_acao)
    const nome = String(a.p_nome ?? '').trim()
    if ((acao === 'criar' || acao === 'renomear') && (nome.length < 1 || nome.length > 40)) throw new Error('Dê um nome de até 40 letras ao pacote.')
    if (acao === 'criar') {
      if (a.p_empresa && !ADMIN) throw new Error('Só o admin cria o pacote da empresa.')
      const p = { id: estado.proximoId++, nome, empresa: Boolean(a.p_empresa) }
      estado.pacotes.push(p)
      return pacoteJson(p)
    }
    const p = estado.pacotes.find((x) => x.id === a.p_pacote_id)
    if (!p) throw new Error('Pacote de figurinhas não encontrado.')
    if (acao === 'renomear') p.nome = nome
    if (acao === 'apagar') {
      estado.pacotes = estado.pacotes.filter((x) => x !== p)
      return null
    }
    if (acao === 'reordenar') estado.itens.set(Number(p.id), (a.p_ordem as number[]).map(Number))
    return pacoteJson(p)
  },
  plt_fn_chat_figurinha_importar: (a) => {
    const sha = String(a.p_sha256)
    let f = figs.find((x) => x.sha256 === sha)
    if (!f) {
      f = { id: estado.proximoId++, sha256: sha, animada: Boolean(a.p_animada) }
      figs.push(f)
    }
    const destino = a.p_pacote_id ? Number(a.p_pacote_id) : null
    if (destino) {
      const l = estado.itens.get(destino) ?? []
      if (!l.includes(f.id)) l.push(f.id)
      estado.itens.set(destino, l)
    }
    const p = estado.pacotes.find((x) => x.id === destino)
    if (!destino || !p?.empresa) {
      if (!estado.minhas.some((x) => x.id === f!.id)) estado.minhas.unshift({ ...f, favorita: false, usada_em: new Date().toISOString() })
    }
    return { ...f, minha: true }
  },
}

/** O sha256 e "animada" da figurinha pelo id (o que o banco escreve na mensagem). */
export function dadosDaFigurinha(dados: Dados | null | undefined): Dados | null {
  const f = figs.find((x) => x.id === Number(dados?.figurinha_id))
  if (!f) return null
  return { figurinha_id: f.id, sha256: f.sha256, animada: f.animada, ...(dados?.pacote_id ? { pacote_id: dados.pacote_id } : {}) }
}

/** O "armazenamento" público: as desenhadas e as que a tela subiu (na memória da aba). */
export const armazenamento = {
  from: () => ({
    getPublicUrl: (caminho: string) => {
      const sha = /figurinhas\/([0-9a-f]{64})\.webp$/.exec(caminho)?.[1] ?? ''
      return { data: { publicUrl: imagens.get(sha) ?? '' } }
    },
    // SESSAO-68: o armário das figurinhas é privado — links assinados em lote
    async createSignedUrls(caminhos: string[]) {
      return {
        data: caminhos.map((path) => {
          const sha = /figurinhas\/([0-9a-f]{64})\.webp$/.exec(path)?.[1] ?? ''
          const url = imagens.get(sha)
          return { path, signedUrl: url ?? null, error: url ? null : 'not found' }
        }),
        error: null,
      }
    },
    async upload(caminho: string, arquivo: Blob) {
      const sha = /figurinhas\/([0-9a-f]{64})\.webp$/.exec(caminho)?.[1]
      if (!sha) return { data: null, error: { message: 'caminho fora do padrão' } }
      if (imagens.has(sha)) return { data: null, error: { message: 'The resource already exists', statusCode: '409' } }
      imagens.set(sha, URL.createObjectURL(arquivo))
      return { data: { path: caminho }, error: null }
    },
  }),
}
