import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * SESSAO-61 — a lógica pura e os armazéns da frente de arquivos e áudio:
 * os bloqueios, a onda, os links EM LOTE (uma ida por página), o envio que
 * não sobe duas vezes, o cancelar que apaga do armário e o gravador que
 * SOLTA o microfone.
 */
const armario = vi.hoisted(() => ({
  assinaturas: [] as string[][],
  subidos: [] as string[],
  apagados: [] as string[][],
  falharSubida: 0,
  chamadas: 0,
  falharNaChamada: 0,
}))

vi.mock('./armario', () => ({
  EnvioCancelado: class extends Error {
    readonly cancelado = true
  },
  assinar: async (caminhos: string[]) => {
    armario.assinaturas.push(caminhos)
    return new Map(caminhos.map((c) => [c, `https://armario/${c}?token=x`]))
  },
  subir: async (caminho: string, _b: Blob, _t: string, aoAndar: (f: number) => void, sinal: AbortSignal) => {
    if (sinal.aborted) throw Object.assign(new Error('cancelado'), { cancelado: true })
    armario.chamadas += 1
    if (armario.chamadas === armario.falharNaChamada) throw new Error('Sem conexão com a internet.')
    if (armario.falharSubida > 0) {
      armario.falharSubida -= 1
      throw new Error('Sem conexão com a internet.')
    }
    aoAndar(0.5)
    aoAndar(1)
    armario.subidos.push(caminho)
  },
  apagar: async (c: string[]) => {
    armario.apagados.push(c)
  },
  linkDeBaixar: async (c: string) => `https://armario/${c}?download`,
}))

import { ehMidia, extensaoDe, nomeLimpo, pareceExecutavel, problemaDoArquivo, tamanhoLegivel, LIMITE_BYTES } from './limites'
import { ondaDasAmostras, ondaDoTexto, ondaParaTexto, BARRAS } from './onda'
import { contagem, linkPronto, pedirLink, zerarLinks } from './links'
import { _envios, cancelarEnvio, dadosDoAnexo, novoEnvioDeArquivos, soltarEnvio } from './envios'
import { aplicarOuvido } from './ouvidos'
import { ehMidiaDaBolha } from './arquivos'
import type { CacheMensagens } from '../cacheMensagens'

const espera = () => new Promise((r) => setTimeout(r, 40))

describe('bloqueios dos arquivos (P6)', () => {
  it('recusa programas pela extensão e pelo conteúdo; aceita o resto até 25 MB', async () => {
    expect(await problemaDoArquivo(new File(['x'], 'nota.EXE'))).toMatch(/Programas e instaladores/)
    expect(await problemaDoArquivo(new File(['x'], 'atalho.lnk'))).toMatch(/Programas/)
    // um "PDF" que começa com MZ é um programa disfarçado
    expect(await problemaDoArquivo(new File([new Uint8Array([0x4d, 0x5a, 0x90, 0])], 'relatorio.pdf'))).toMatch(/disfarçado/)
    expect(pareceExecutavel(new Uint8Array([0x7f, 0x45, 0x4c, 0x46]))).toBe(true)
    expect(await problemaDoArquivo(new File(['%PDF-1.4'], 'relatorio.pdf', { type: 'application/pdf' }))).toBeNull()
    const grande = new File(['x'], 'video.mp4')
    Object.defineProperty(grande, 'size', { value: LIMITE_BYTES + 1 })
    expect(await problemaDoArquivo(grande)).toMatch(/Passa de 25 MB/)
    expect(await problemaDoArquivo(new File([], 'vazio.txt'))).toMatch(/vazio/)
  })
  it('SESSAO-67: ponto/espaço no fim não esconde a extensão; scripts do Windows e atalho disfarçado são recusados', async () => {
    expect(extensaoDe('script.bat.')).toBe('bat')
    expect(extensaoDe('script.bat. . ')).toBe('bat')
    expect(nomeLimpo('script.bat.')).toBe('script.bat')
    expect(await problemaDoArquivo(new File(['x'], 'script.bat.'))).toMatch(/Programas e instaladores/)
    for (const ext of ['hta', 'wsf', 'vbe', 'jse', 'msc', 'reg', 'cpl', 'pif', 'scf']) {
      expect(await problemaDoArquivo(new File(['x'], `a.${ext}`))).toMatch(/Programas e instaladores/)
    }
    const atalho = new Uint8Array([0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00, 0x00])
    expect(await problemaDoArquivo(new File([atalho], 'foto.jpg'))).toMatch(/disfarçado/)
  })
  it('limpa o nome (barras, controle) e guarda a extensão no corte', () => {
    expect(nomeLimpo('../../etc/passwd')).toBe('.._.._etc_passwd')
    expect(nomeLimpo('a\u0000b.pdf')).toBe('a_b.pdf')
    const longo = nomeLimpo('x'.repeat(300) + '.xlsx')
    expect(longo.length).toBe(120)
    expect(extensaoDe(longo)).toBe('xlsx')
  })
  it('tamanho legível em português; o que vai para a aba Mídia', () => {
    expect(tamanhoLegivel(1536)).toBe('2 kB')
    expect(tamanhoLegivel(1.5 * 1024 * 1024)).toBe('1,5 MB')
    expect(ehMidia('image/webp')).toBe(true)
    expect(ehMidia('image/svg+xml')).toBe(false)
    expect(ehMidia('video/mp4')).toBe(true)
    expect(ehMidia('application/pdf')).toBe(false)
  })
})

describe('a onda do áudio', () => {
  it('64 barras de 0 a 255 em 88 letras, e volta igual', () => {
    const onda = ondaDasAmostras(Array.from({ length: 500 }, (_, i) => (i % 50) / 50))
    expect(onda).toHaveLength(BARRAS)
    const texto = ondaParaTexto(onda)
    expect(texto).toMatch(/^[A-Za-z0-9+/]{86}==$/)
    const volta = ondaDoTexto(texto)
    expect(volta).toHaveLength(64)
    expect(Math.max(...volta)).toBeCloseTo(1, 1)
    expect(ondaDoTexto('###')).toHaveLength(64) // estragada: linha baixa, sem quebrar
  })
})

describe('os links do armário EM LOTE', () => {
  beforeEach(() => {
    zerarLinks()
    armario.assinaturas.length = 0
  })
  it('30 bolhas pedindo no mesmo desenho = UMA ida ao armário; pedir de novo não vai de novo', async () => {
    for (let i = 0; i < 30; i++) pedirLink(`2/u1/${i}.webp`)
    pedirLink('2/u1/0.webp') // repetido
    await espera()
    expect(armario.assinaturas).toHaveLength(1)
    expect(armario.assinaturas[0]).toHaveLength(30)
    expect(contagem.idas).toBe(1)
    expect(linkPronto('2/u1/7.webp')).toContain('token=x')
    for (let i = 0; i < 30; i++) pedirLink(`2/u1/${i}.webp`)
    await espera()
    expect(armario.assinaturas).toHaveLength(1)
  })
})

describe('o envio de arquivos (sobe uma vez; cancela apagando)', () => {
  beforeEach(() => {
    armario.subidos.length = 0
    armario.apagados.length = 0
    armario.falharSubida = 0
    armario.chamadas = 0
    armario.falharNaChamada = 0
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:local')
    globalThis.URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => {
    for (const id of [..._envios.keys()]) soltarEnvio(id)
  })

  it('documento: o preparar devolve os dados do banco; o reenvio NÃO sobe de novo', async () => {
    const pdf = new File(['%PDF'], 'Relatório final.pdf', { type: 'application/pdf' })
    const env = novoEnvioDeArquivos(7, 'u1', [{ arquivo: pdf, original: false }])
    expect(env.dadosLocais).toMatchObject({ nome: 'Relatório final.pdf', mime: 'application/pdf' })
    const dados = await env.preparar('cli-1')
    const arq = (dados.arquivos as Record<string, unknown>[])[0]
    expect(arq.caminho).toMatch(/^7\/u1\/[0-9a-f-]{36}\.pdf$/)
    expect(arq).toMatchObject({ nome: 'Relatório final.pdf', mime: 'application/pdf', tamanho: 4 })
    expect(dados).toMatchObject({ nome: 'Relatório final.pdf', mime: 'application/pdf' })
    expect(dados.imagem).toBeUndefined()
    expect(armario.subidos).toHaveLength(1)
    // a rede caiu na hora de GRAVAR (não de subir): o "tocar para reenviar" chama de novo
    const deNovo = await env.preparar('cli-1')
    expect(deNovo).toEqual(dados)
    expect(armario.subidos).toHaveLength(1)
  })

  it('SESSAO-68: a prévia local da foto só é solta um pouco depois da troca (sem erro no console)', () => {
    vi.useFakeTimers()
    try {
      const id = 'cli-68'
      ;(_envios as Map<string, unknown>).set(id, { andamento: { fracao: 1, etapa: 'enviando' }, controle: null, locais: ['blob:previa-68'], preparados: null })
      const soltar = globalThis.URL.revokeObjectURL as ReturnType<typeof vi.fn>
      soltar.mockClear()
      soltarEnvio(id)
      expect(soltar).not.toHaveBeenCalled()
      vi.advanceTimersByTime(10_000)
      expect(soltar).toHaveBeenCalledWith('blob:previa-68')
    } finally {
      vi.useRealTimers()
    }
  })

  it('a subida que falha no meio: o reenvio sobe só o que faltou', async () => {
    const a = new File(['a'], 'a.pdf', { type: 'application/pdf' })
    const b = new File(['b'], 'b.txt', { type: 'text/plain' })
    const env = novoEnvioDeArquivos(7, 'u1', [{ arquivo: a, original: false }, { arquivo: b, original: false }])
    armario.falharNaChamada = 2 // o 1º sobe, o 2º cai
    await expect(env.preparar('cli-2')).rejects.toThrow(/internet/)
    expect(armario.subidos).toHaveLength(1)
    const primeiro = armario.subidos[0]
    const dados = await env.preparar('cli-2') // "tocar para reenviar"
    expect(armario.subidos).toHaveLength(2)
    expect(armario.subidos.filter((c) => c === primeiro)).toHaveLength(1) // o 1º não subiu de novo
    expect((dados.arquivos as unknown[]).length).toBe(2)
  })

  it('cancelar: o preparar para, e o que já subiu é apagado do armário', async () => {
    const pdf = new File(['%PDF'], 'a.pdf', { type: 'application/pdf' })
    const env = novoEnvioDeArquivos(7, 'u1', [{ arquivo: pdf, original: false }])
    await env.preparar('cli-4')
    cancelarEnvio('cli-4')
    await espera()
    expect(armario.apagados).toHaveLength(1)
    expect(armario.apagados[0][0]).toMatch(/^7\/u1\//)
    expect(_envios.has('cli-4')).toBe(false)
  })

  it('revisão r1: HEIC, SVG e MKV vão como DOCUMENTO (a bolha local e os dados do banco), nunca mosaico', async () => {
    const itens = [
      { arquivo: new File(['h'], 'IMG_0001.HEIC', { type: 'image/heic' }), original: false },
      { arquivo: new File(['<svg/>'], 'planta.svg', { type: 'image/svg+xml' }), original: false },
      { arquivo: new File(['m'], 'obra.mkv', { type: 'video/x-matroska' }), original: false },
    ]
    const env = novoEnvioDeArquivos(7, 'u1', itens)
    const locais = env.dadosLocais.arquivos as Record<string, unknown>[]
    expect(locais.every((a) => a.documento === true && !a.local_url)).toBe(true)
    expect(env.dadosLocais.imagem).toBeUndefined()
    expect(env.dadosLocais.video).toBeUndefined()
    const dados = await env.preparar('cli-heic')
    const arqs = dados.arquivos as Record<string, unknown>[]
    expect(arqs.map((a) => a.documento)).toEqual([true, true, true])
    expect(arqs.every((a) => !a.miniatura)).toBe(true)
    expect(dados.imagem).toBeUndefined()
    // mesmo um dado antigo SEM a marca não vira mosaico (a mesma regra do banco)
    expect(ehMidiaDaBolha({ caminho: 'x', nome: 'a.heic', mime: 'image/heic', tamanho: 1 })).toBe(false)
    expect(ehMidiaDaBolha({ caminho: 'x', nome: 'a.mkv', mime: 'video/x-matroska', tamanho: 1 })).toBe(false)
    expect(ehMidiaDaBolha({ caminho: 'x', nome: 'a.webp', mime: 'image/webp', tamanho: 1 })).toBe(true)
  })

  it('o resumo da prévia é o da lista (foto só quando todas são fotos)', () => {
    const fotos = dadosDoAnexo([{ nome: 'a.webp', mime: 'image/webp' }, { nome: 'b.webp', mime: 'image/webp' }])
    expect(fotos).toMatchObject({ imagem: true, nome: 'a.webp' })
    const misto = dadosDoAnexo([{ nome: 'a.webp', mime: 'image/webp' }, { nome: 'b.pdf', mime: 'application/pdf' }])
    expect(misto.imagem).toBeUndefined()
    const comoArquivo = dadosDoAnexo([{ nome: 'a.png', mime: 'image/png', documento: true }])
    expect(comoArquivo.imagem).toBeUndefined()
  })
})

describe('o "ouvido" ao vivo no cache', () => {
  const cache = (m: Record<string, unknown>): CacheMensagens =>
    ({ pages: [{ mensagens: [m], fixadas: null, min_lida: 0, ponteiro: 0 }], pageParams: [null] }) as unknown as CacheMensagens
  it('meu áudio: alguém ouviu → azul; áudio dos outros: só se fui eu (outra aba)', () => {
    const meu = cache({ id: 5, tipo: 'audio', autor_id: 'eu', ouvido: false })
    expect(aplicarOuvido(meu, { mensagem_id: 5, usuario_id: 'ana' }, 'eu')!.pages[0].mensagens[0].ouvido).toBe(true)
    const dela = cache({ id: 6, tipo: 'audio', autor_id: 'ana', ouvido: false })
    expect(aplicarOuvido(dela, { mensagem_id: 6, usuario_id: 'bruno' }, 'eu')).toBe(dela)
    expect(aplicarOuvido(dela, { mensagem_id: 6, usuario_id: 'eu' }, 'eu')!.pages[0].mensagens[0].ouvido).toBe(true)
  })
})
