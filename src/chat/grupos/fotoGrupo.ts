import { useEffect, useState } from 'react'
import type { QueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { atualizarConversa } from '../cache'
import { chaveConversa, mexerNasListas } from '../consultas'
import type { ConversaResumo } from '../tipos'

/**
 * A foto do grupo/canal (SESSAO-65): comprimida NO NAVEGADOR para 512 px
 * (WebP; no navegador que não gera WebP, JPEG) e guardada no balde privado do
 * chat, na pasta da conversa ({conversa}/grupo/{uuid}.webp). Para mostrar,
 * links assinados EM LOTE: as fotos que aparecem juntas na tela viram UMA
 * chamada, e o link vale 1 hora (fica guardado na memória da aba).
 */
export const BALDE_CHAT = 'plt-chat'
const LADO = 512
const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
const TAMANHO_MAXIMO_ORIGINAL = 15 * 1024 * 1024

/** Confere o arquivo escolhido antes de gastar processamento (mensagem humana). */
export function conferirArquivoDeFoto(arquivo: File): string | null {
  if (!arquivo.type.startsWith('image/') || (arquivo.type && !TIPOS_ACEITOS.includes(arquivo.type))) {
    return 'Escolha uma foto (JPG, PNG ou WebP).'
  }
  if (arquivo.size > TAMANHO_MAXIMO_ORIGINAL) return 'Foto grande demais — escolha uma de até 15 MB.'
  return null
}

/** Recorta no centro (quadrado) e reduz para 512 px. Devolve o arquivo pronto e a extensão. */
export async function comprimirFoto(arquivo: File): Promise<{ blob: Blob; extensao: 'webp' | 'jpg' }> {
  let imagem: ImageBitmap
  try {
    imagem = await createImageBitmap(arquivo)
  } catch {
    throw new Error('Não deu para abrir esta foto. Tente outra (JPG ou PNG).')
  }
  const lado = Math.min(imagem.width, imagem.height)
  const destino = Math.min(LADO, lado)
  const tela = document.createElement('canvas')
  tela.width = destino
  tela.height = destino
  const ctx = tela.getContext('2d')
  if (!ctx) throw new Error('Este navegador não consegue preparar a foto.')
  ctx.drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, destino, destino)
  imagem.close()
  const gerar = (tipo: string, qualidade: number) =>
    new Promise<Blob | null>((resolver) => tela.toBlob(resolver, tipo, qualidade))
  const webp = await gerar('image/webp', 0.82)
  if (webp && webp.type === 'image/webp') return { blob: webp, extensao: 'webp' }
  // o navegador não gera WebP (Safari antigo): JPEG, que todos geram
  const jpg = await gerar('image/jpeg', 0.85)
  if (!jpg) throw new Error('Este navegador não consegue preparar a foto.')
  return { blob: jpg, extensao: 'jpg' }
}

/** Envia a foto e devolve o caminho (quem grava a conversa é a porta de editar). */
export async function enviarFotoDoGrupo(conversaId: number, arquivo: File): Promise<string> {
  const problema = conferirArquivoDeFoto(arquivo)
  if (problema) throw new Error(problema)
  const { blob, extensao } = await comprimirFoto(arquivo)
  const caminho = `${conversaId}/grupo/${crypto.randomUUID()}.${extensao}`
  const { error } = await supabase.storage.from(BALDE_CHAT).upload(caminho, blob, {
    contentType: extensao === 'webp' ? 'image/webp' : 'image/jpeg',
    upsert: false,
  })
  if (error) {
    throw new Error(
      /row-level|policy|403|unauthor/i.test(error.message)
        ? 'Você não pode trocar a foto deste grupo.'
        : 'Não deu para enviar a foto. Confira a internet e tente de novo.',
    )
  }
  return caminho
}

// --- os links assinados, em lote -------------------------------------------

const VALIDADE_S = 3600
const guardados = new Map<string, { url: string; ate: number }>()
const pendentes = new Map<string, ((url: string | null) => void)[]>()
/** SESSAO-69: a foto cujo link falhou tenta de novo UMA vez (rede que piscou); depois, o ícone. */
const jaTentou = new Set<string>()
let lote: ReturnType<typeof setTimeout> | null = null

async function assinarLote() {
  lote = null
  const caminhos = [...pendentes.keys()]
  const esperando = new Map(pendentes)
  pendentes.clear()
  if (caminhos.length === 0) return
  try {
    const { data, error } = await supabase.storage.from(BALDE_CHAT).createSignedUrls(caminhos, VALIDADE_S)
    if (error) throw error
    for (const item of data ?? []) {
      if (!item.path) continue
      const url = item.signedUrl || null
      if (url) guardados.set(item.path, { url, ate: Date.now() + (VALIDADE_S - 60) * 1000 })
      for (const avisar of esperando.get(item.path) ?? []) avisar(url)
      esperando.delete(item.path)
    }
  } catch {
    // sem rede ou sem permissão: a tela mostra o ícone do grupo
  }
  for (const [caminho, lista] of esperando) {
    if (!jaTentou.has(caminho)) {
      jaTentou.add(caminho)
      setTimeout(() => {
        for (const avisar of lista) void linkDaFoto(caminho).then(avisar)
      }, 1500)
      continue
    }
    for (const avisar of lista) avisar(null)
  }
}

/** Pede o link de uma foto; as pedidas no mesmo instante viram uma chamada só. */
export function linkDaFoto(caminho: string): Promise<string | null> {
  const guardado = guardados.get(caminho)
  if (guardado && guardado.ate > Date.now()) return Promise.resolve(guardado.url)
  return new Promise((resolver) => {
    const lista = pendentes.get(caminho) ?? []
    lista.push(resolver)
    pendentes.set(caminho, lista)
    if (!lote) lote = setTimeout(() => void assinarLote(), 30)
  })
}

/** O link da foto de um grupo/canal (null enquanto não chega, ou sem foto). */
export function useFotoDoGrupo(caminho: string | null | undefined): string | null {
  const [estado, setEstado] = useState<{ caminho: string; url: string | null } | null>(null)
  useEffect(() => {
    if (!caminho) return
    let vivo = true
    void linkDaFoto(caminho).then((url) => {
      if (vivo) setEstado({ caminho, url })
    })
    return () => {
      vivo = false
    }
  }, [caminho])
  if (!caminho) return null
  if (estado?.caminho === caminho) return estado.url
  // o link que já está guardado aparece na hora (sem piscar o ícone)
  return guardados.get(caminho)?.url ?? null
}

/**
 * SESSAO-69 (o dono: "adicionei uma foto no grupo e ela não apareceu nem
 * recarregando"): a foto trocada ou removida vale NA HORA na lista, no
 * cabeçalho da conversa e nos dados do grupo de quem trocou — sem esperar o
 * aviso ao vivo (que também leva o caminho novo para os outros). O link é
 * guardado POR CAMINHO e toda foto nova tem caminho novo: nada de foto velha
 * presa no cache.
 */
export function espalharFotoDoGrupo(clienteQuery: QueryClient, eu: string, conversaId: number, caminho: string | null) {
  mexerNasListas(clienteQuery, eu, (c) => atualizarConversa(c, conversaId, { foto_caminho: caminho }))
  clienteQuery.setQueryData<ConversaResumo | null>(chaveConversa(eu, conversaId), (r) => (r ? { ...r, foto_caminho: caminho } : r))
}

/** Só para os testes: esquece os links guardados. */
export function esquecerFotos() {
  guardados.clear()
  pendentes.clear()
  jaTentou.clear()
}
