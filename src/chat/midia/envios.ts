import { useSyncExternalStore } from 'react'
import { apagar, EnvioCancelado, subir } from './armario'
import { prepararFoto, prepararGif, prepararVideo } from './imagem'
import { ehFotoComprimivel, ehMidia, extensaoDe, mimeDoArquivo, nomeLimpo } from './limites'

/**
 * Os envios de arquivo em andamento (SESSAO-61): a bolha aparece NA HORA
 * (com a prévia do aparelho), e o encaixe entrega à conversa uma função
 * `preparar` que comprime, sobe ao armário com o andamento e devolve os dados
 * prontos para o banco. Se a rede cair:
 *   · o que já subiu NÃO sobe de novo (cada arquivo guarda o seu caminho);
 *   · a mensagem não duplica (o id do aparelho é o mesmo — a fundação cuida).
 * Cancelar aborta o envio e apaga do armário o que já tinha subido.
 * As URLs de objeto (as prévias do aparelho) são soltas quando a bolha local
 * sai da tela (`soltarEnvio`).
 */
export interface ItemParaEnviar {
  arquivo: File
  /** "Enviar como arquivo (qualidade original)": vai como documento, sem comprimir. */
  original: boolean
}

interface Parte {
  caminho: string
  blob: Blob
  mime: string
  subiu: boolean
}

interface ArquivoPreparado {
  dados: Record<string, unknown>
  partes: Parte[]
}

export interface Andamento {
  fracao: number
  etapa: 'preparando' | 'enviando' | 'gravando'
}

interface Envio {
  andamento: Andamento
  controle: AbortController | null
  locais: string[]
  preparados: ArquivoPreparado[] | null
}

const envios = new Map<string, Envio>()
const ouvintes = new Set<() => void>()
let versao = 0
function avisar() {
  versao += 1
  for (const o of ouvintes) o()
}

function uuid(): string {
  return crypto.randomUUID()
}

/** Os dados de um arquivo para o banco (o formato do validador). */
async function prepararArquivo(pasta: string, item: ItemParaEnviar): Promise<ArquivoPreparado> {
  const a = item.arquivo
  const mime = mimeDoArquivo(a)
  const nome = nomeLimpo(a.name || 'arquivo')
  const ext = (extensaoDe(nome) || 'bin').replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin'
  const comoDocumento = item.original || !ehMidia(mime)

  if (!comoDocumento && ehFotoComprimivel(mime)) {
    try {
      const f = await prepararFoto(a)
      const caminho = `${pasta}/${uuid()}.${f.extensao}`
      const mini = `${pasta}/${uuid()}.${f.extensao}`
      const nomeFinal = nome.replace(/\.[A-Za-z0-9]{1,8}$/, '') + `.${f.extensao}`
      return {
        dados: { caminho, nome: nomeLimpo(nomeFinal), mime: f.mime, tamanho: f.foto.size, largura: f.largura, altura: f.altura, miniatura: mini, thumbhash: f.thumbhash },
        partes: [
          { caminho, blob: f.foto, mime: f.mime, subiu: false },
          { caminho: mini, blob: f.miniatura, mime: f.mime, subiu: false },
        ],
      }
    } catch {
      // o navegador não abriu a foto: vai como está (documento)
    }
  }
  if (!comoDocumento && mime === 'image/gif') {
    try {
      const g = await prepararGif(a)
      const caminho = `${pasta}/${uuid()}.gif`
      const mini = `${pasta}/${uuid()}.${g.mime === 'image/webp' ? 'webp' : 'jpg'}`
      return {
        dados: { caminho, nome, mime, tamanho: a.size, largura: g.largura, altura: g.altura, miniatura: mini, thumbhash: g.thumbhash },
        partes: [
          { caminho, blob: a, mime, subiu: false },
          { caminho: mini, blob: g.miniatura, mime: g.mime, subiu: false },
        ],
      }
    } catch {
      // segue como documento
    }
  }
  if (!comoDocumento && mime.startsWith('video/')) {
    const v = await prepararVideo(a)
    const caminho = `${pasta}/${uuid()}.${ext}`
    const partes: Parte[] = [{ caminho, blob: a, mime, subiu: false }]
    const dados: Record<string, unknown> = { caminho, nome, mime, tamanho: a.size }
    if (v.largura && v.altura) Object.assign(dados, { largura: v.largura, altura: v.altura })
    if (v.duracao_s !== null) dados.duracao_s = v.duracao_s
    if (v.thumbhash) dados.thumbhash = v.thumbhash
    if (v.miniatura) {
      const mini = `${pasta}/${uuid()}.${v.miniaturaMime === 'image/webp' ? 'webp' : 'jpg'}`
      dados.miniatura = mini
      partes.push({ caminho: mini, blob: v.miniatura, mime: v.miniaturaMime, subiu: false })
    }
    return { dados, partes }
  }
  const caminho = `${pasta}/${uuid()}.${ext}`
  const dados: Record<string, unknown> = { caminho, nome, mime, tamanho: a.size }
  // foto/vídeo "como arquivo" — e também os que o navegador não mostra (HEIC,
  // SVG, TIFF, MKV, AVI…): vão como DOCUMENTO (nome, ícone, baixar), nunca mosaico
  if (mime.startsWith('image/') || mime.startsWith('video/')) dados.documento = true
  return { dados, partes: [{ caminho, blob: a, mime, subiu: false }] }
}

/** O anexo inteiro no formato do banco (a lista + o resumo que a prévia lê). */
export function dadosDoAnexo(arquivos: Record<string, unknown>[]): Record<string, unknown> {
  const midia = (a: Record<string, unknown>, tipo: string) => !a.documento && ehMidia(String(a.mime)) && String(a.mime).startsWith(tipo)
  const dados: Record<string, unknown> = { arquivos, nome: arquivos[0]?.nome, mime: arquivos[0]?.mime }
  if (arquivos.length > 0 && arquivos.every((a) => midia(a, 'image/'))) dados.imagem = true
  if (arquivos.length > 0 && arquivos.every((a) => midia(a, 'video/'))) dados.video = true
  return dados
}

/**
 * Os dados que a bolha LOCAL mostra enquanto o envio anda: os nomes, os tipos,
 * os tamanhos e a prévia do próprio aparelho (`local_url`) — nunca vão ao banco.
 */
export function dadosLocaisDoAnexo(itens: ItemParaEnviar[], locais: string[]): Record<string, unknown> {
  return dadosDoAnexo(
    itens.map((it, i) => {
      const mime = mimeDoArquivo(it.arquivo)
      const doc = it.original || !ehMidia(mime)
      return {
        caminho: '',
        nome: nomeLimpo(it.arquivo.name || 'arquivo'),
        mime,
        tamanho: it.arquivo.size,
        ...(doc ? (mime.startsWith('image/') || mime.startsWith('video/') ? { documento: true } : {}) : { local_url: locais[i] }),
      }
    }),
  )
}

/**
 * Começa um envio de arquivos: devolve os dados da bolha local e o `preparar`
 * que a conversa chama (e chama de novo no "tocar para reenviar").
 */
export function novoEnvioDeArquivos(conversaId: number, eu: string, itens: ItemParaEnviar[]) {
  const locais = itens.map((it) =>
    !it.original && ehMidia(mimeDoArquivo(it.arquivo)) ? URL.createObjectURL(it.arquivo) : '',
  )
  const pasta = `${conversaId}/${eu}`
  const dadosLocais = dadosLocaisDoAnexo(itens, locais)

  const preparar = async (clienteId: string): Promise<Record<string, unknown>> => {
    let envio = envios.get(clienteId)
    if (!envio) {
      envio = { andamento: { fracao: 0, etapa: 'preparando' }, controle: null, locais: locais.filter(Boolean), preparados: null }
      envios.set(clienteId, envio)
    }
    const controle = new AbortController()
    envio.controle = controle
    envio.andamento = { fracao: 0, etapa: 'preparando' }
    avisar()
    if (!envio.preparados) {
      const prontos: ArquivoPreparado[] = []
      for (const item of itens) {
        if (controle.signal.aborted) throw new EnvioCancelado()
        prontos.push(await prepararArquivo(pasta, item))
      }
      envio.preparados = prontos
    }
    const partes = envio.preparados.flatMap((p) => p.partes)
    const total = partes.reduce((s, p) => s + p.blob.size, 0) || 1
    let feito = partes.filter((p) => p.subiu).reduce((s, p) => s + p.blob.size, 0)
    for (const parte of partes) {
      if (parte.subiu) continue
      if (controle.signal.aborted) throw new EnvioCancelado()
      const base = feito
      await subir(parte.caminho, parte.blob, parte.mime, (f) => {
        envio!.andamento = { fracao: Math.min(0.99, (base + f * parte.blob.size) / total), etapa: 'enviando' }
        avisar()
      }, controle.signal)
      parte.subiu = true
      feito += parte.blob.size
    }
    envio.andamento = { fracao: 1, etapa: 'gravando' }
    envio.controle = null
    avisar()
    return dadosDoAnexo(envio.preparados.map((p) => p.dados))
  }

  return { dadosLocais, preparar, locais }
}

/**
 * O áudio gravado: um arquivo só. A bolha local toca o áudio do aparelho
 * (`local_url`) enquanto ele sobe.
 */
export function novoEnvioDeAudio(
  conversaId: number,
  eu: string,
  gravado: { blob: Blob; mime: string; extensao: string; duracao_s: number; onda: string },
) {
  const local = URL.createObjectURL(gravado.blob)
  const caminho = `${conversaId}/${eu}/${uuid()}.${gravado.extensao}`
  const dados = { caminho, mime: gravado.mime, tamanho: gravado.blob.size, duracao_s: gravado.duracao_s, onda: gravado.onda }
  const parte: Parte = { caminho, blob: gravado.blob, mime: gravado.mime, subiu: false }
  const preparar = async (clienteId: string): Promise<Record<string, unknown>> => {
    let envio = envios.get(clienteId)
    if (!envio) {
      envio = { andamento: { fracao: 0, etapa: 'enviando' }, controle: null, locais: [local], preparados: [{ dados, partes: [parte] }] }
      envios.set(clienteId, envio)
    }
    const controle = new AbortController()
    envio.controle = controle
    if (!parte.subiu) {
      await subir(caminho, gravado.blob, gravado.mime, (f) => {
        envio!.andamento = { fracao: Math.min(0.99, f), etapa: 'enviando' }
        avisar()
      }, controle.signal)
      parte.subiu = true
    }
    envio.andamento = { fracao: 1, etapa: 'gravando' }
    envio.controle = null
    avisar()
    return dados
  }
  return { dadosLocais: { ...dados, caminho: '', local_url: local }, preparar, local }
}

/** Cancelar (o X da bolha): para o envio e apaga do armário o que já tinha subido. */
export function cancelarEnvio(clienteId: string) {
  const envio = envios.get(clienteId)
  if (!envio) return
  envio.controle?.abort()
  const subidos = (envio.preparados ?? []).flatMap((p) => p.partes).filter((p) => p.subiu).map((p) => p.caminho)
  void apagar(subidos).catch(() => undefined) // a limpeza da madrugada pega o que escapar
  soltarEnvio(clienteId)
}

/** A bolha local saiu da tela (gravou, ou foi cancelada): solta as prévias do aparelho. */
export function soltarEnvio(clienteId: string) {
  const envio = envios.get(clienteId)
  if (!envio) return
  // SESSAO-68 (portão: "zero erro no console"): a bolha gravada pode ainda estar
  // pintando a prévia local no quadro da troca — soltar já dava "ERR_FILE_NOT_FOUND"
  // no console. Solta um pouco depois (a memória volta do mesmo jeito).
  const locais = envio.locais
  setTimeout(() => {
    for (const url of locais) URL.revokeObjectURL(url)
  }, 10_000)
  envios.delete(clienteId)
  avisar()
}

/** Para os encaixes que não chegaram a chamar o preparar (o envio nem começou). */
export function soltarLocais(urls: string[]) {
  for (const u of urls) if (u) URL.revokeObjectURL(u)
}

export function andamentoDe(clienteId: string | null | undefined): Andamento | null {
  return clienteId ? (envios.get(clienteId)?.andamento ?? null) : null
}

function assinarMudancas(o: () => void) {
  ouvintes.add(o)
  return () => {
    ouvintes.delete(o)
  }
}

export function useAndamento(clienteId: string | null | undefined): Andamento | null {
  useSyncExternalStore(assinarMudancas, () => versao)
  return andamentoDe(clienteId)
}

/** Só para os testes. */
export const _envios = envios
