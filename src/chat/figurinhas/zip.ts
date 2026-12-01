/**
 * SESSAO-62 · abrir o pacote de figurinhas do WhatsApp (`.wastickers`) ou um
 * `.zip` NO NAVEGADOR, sem biblioteca: o zip é um índice no fim do arquivo
 * (o "diretório central") apontando para cada arquivo, guardado como está ou
 * comprimido (deflate) — e o navegador moderno descomprime deflate sozinho
 * (`DecompressionStream('deflate-raw')`). Lê só o que interessa: as imagens
 * e o `title.txt` (o nome do pacote). Até 200 arquivos e 60 MB.
 */
export interface ArquivoDoZip {
  nome: string
  dados: Blob
}
export interface ConteudoDoZip {
  titulo: string | null
  imagens: ArquivoDoZip[]
}

export class ErroZip extends Error {}

const IMAGEM = /\.(webp|png|jpe?g|gif)$/i
const MAX_ARQUIVOS = 200
const MAX_BYTES = 60 * 1024 * 1024

async function inflar(dados: Blob): Promise<Blob> {
  if (typeof DecompressionStream === 'undefined') {
    throw new ErroZip('Este navegador não abre pacotes compactados. Atualize o navegador ou importe as imagens soltas.')
  }
  const fluxo = dados.stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(fluxo).blob()
}

export async function lerZip(arquivo: Blob): Promise<ConteudoDoZip> {
  if (arquivo.size > MAX_BYTES) throw new ErroZip('Pacote grande demais (até 60 MB).')
  const tudo = new DataView(await arquivo.arrayBuffer())
  // o fim do diretório central (assinatura 0x06054b50), procurado de trás para a frente
  let fim = -1
  for (let i = tudo.byteLength - 22; i >= Math.max(0, tudo.byteLength - 22 - 65535); i--) {
    if (tudo.getUint32(i, true) === 0x06054b50) {
      fim = i
      break
    }
  }
  if (fim < 0) throw new ErroZip('Este arquivo não é um pacote de figurinhas válido (não é um zip).')
  const total = tudo.getUint16(fim + 10, true)
  let p = tudo.getUint32(fim + 16, true)
  if (total > MAX_ARQUIVOS) throw new ErroZip(`O pacote tem ${total} arquivos — o máximo é ${MAX_ARQUIVOS}.`)
  const decodificador = new TextDecoder()
  const imagens: ArquivoDoZip[] = []
  let titulo: string | null = null
  for (let n = 0; n < total; n++) {
    if (p + 46 > tudo.byteLength || tudo.getUint32(p, true) !== 0x02014b50) {
      throw new ErroZip('O pacote está corrompido.')
    }
    const metodo = tudo.getUint16(p + 10, true)
    const comprimido = tudo.getUint32(p + 20, true)
    const tamNome = tudo.getUint16(p + 28, true)
    const tamExtra = tudo.getUint16(p + 30, true)
    const tamComent = tudo.getUint16(p + 32, true)
    const local = tudo.getUint32(p + 42, true)
    const nome = decodificador.decode(new Uint8Array(tudo.buffer, p + 46, tamNome))
    p += 46 + tamNome + tamExtra + tamComent

    const base = nome.split('/').pop() ?? nome
    const ehTitulo = /^title\.txt$/i.test(base)
    if (nome.endsWith('/') || base.startsWith('.') || (!IMAGEM.test(base) && !ehTitulo)) continue
    if (local + 30 > tudo.byteLength || tudo.getUint32(local, true) !== 0x04034b50) continue
    const ini = local + 30 + tudo.getUint16(local + 26, true) + tudo.getUint16(local + 28, true)
    const bruto = arquivo.slice(ini, ini + comprimido)
    let dados: Blob
    if (metodo === 0) dados = bruto
    else if (metodo === 8) dados = await inflar(bruto)
    else continue // outro método de compressão: ignora o arquivo
    if (ehTitulo) {
      titulo = (await dados.text()).trim().slice(0, 40) || null
    } else {
      imagens.push({ nome: base, dados })
    }
  }
  return { titulo, imagens }
}

/** O ícone da bandeja do pacote do WhatsApp (tray) não é figurinha. */
export function ehIconeDoPacote(nome: string): boolean {
  return /^tray/i.test(nome)
}
