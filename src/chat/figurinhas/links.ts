import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from '@/lib/supabase'
import { BALDE_FIGURINHAS, caminhoDaFigurinha } from './api'

/**
 * SESSAO-68 (o dono, 02/12: figurinhas "só dentro da plataforma"): o armário
 * das figurinhas é PRIVADO — nenhum link público. Cada figurinha que aparece
 * pede o seu link; os pedidos do mesmo desenho (a aba abrindo, a página de
 * mensagens chegando) juntam-se e saem numa ida só ao armário
 * (createSignedUrls). O link vale 1 h e fica na memória da aba: a mesma
 * figurinha em vários lugares não pede de novo; só refaz faltando 5 min para
 * vencer. A regra do armário confere quem vê cada figurinha (o banco).
 *
 * O mesmo desenho do `midia/links.ts` (os arquivos do chat), num armário à
 * parte — cada armário é uma ida.
 */
const VALIDADE_S = 3600
const FOLGA_MS = 5 * 60_000

interface Link {
  url: string
  vence: number
}

const links = new Map<string, Link>()
const pendentes = new Set<string>()
const falharam = new Set<string>()
const ouvintes = new Set<() => void>()
let agendado = false
let versao = 0

/** Só para os testes: quantas idas ao armário já saíram. */
export const contagemFigurinhas = { idas: 0 }

function avisar() {
  versao += 1
  for (const o of ouvintes) o()
}

async function despachar() {
  agendado = false
  const lote = [...pendentes]
  pendentes.clear()
  if (lote.length === 0) return
  contagemFigurinhas.idas += 1
  try {
    const { data, error } = await supabase.storage
      .from(BALDE_FIGURINHAS)
      .createSignedUrls(lote.map(caminhoDaFigurinha), VALIDADE_S)
    if (error) throw error
    const vence = Date.now() + VALIDADE_S * 1000
    const porCaminho = new Map<string, string>()
    for (const item of data ?? []) {
      if (item.path && item.signedUrl && !item.error) porCaminho.set(item.path, item.signedUrl)
    }
    for (const sha of lote) {
      const url = porCaminho.get(caminhoDaFigurinha(sha))
      if (url) links.set(sha, { url, vence })
      else falharam.add(sha)
    }
  } catch {
    for (const sha of lote) falharam.add(sha)
  }
  avisar()
}

/** Pede o link de uma figurinha (junta com os outros pedidos do mesmo instante). */
export function pedirLinkFigurinha(sha256: string) {
  const l = links.get(sha256)
  if (l && l.vence - Date.now() > FOLGA_MS) return
  if (pendentes.has(sha256)) return
  falharam.delete(sha256)
  pendentes.add(sha256)
  if (!agendado) {
    agendado = true
    // o próximo giro do navegador: todas as figurinhas do desenho já pediram
    setTimeout(() => void despachar(), 16)
  }
}

function assinarMudancas(o: () => void) {
  ouvintes.add(o)
  return () => {
    ouvintes.delete(o)
  }
}

/** O link de leitura da figurinha (null enquanto não chegou). */
export function useLinkFigurinha(sha256: string | null | undefined): { url: string | null; falhou: boolean } {
  useSyncExternalStore(assinarMudancas, () => versao)
  useEffect(() => {
    if (sha256) pedirLinkFigurinha(sha256)
  }, [sha256])
  return { url: linkFigurinhaPronto(sha256), falhou: Boolean(sha256 && falharam.has(sha256)) }
}

/** O link guardado que ainda vale (null se não há ou venceu). */
export function linkFigurinhaPronto(sha256: string | null | undefined): string | null {
  if (!sha256) return null
  const l = links.get(sha256)
  return l && l.vence > Date.now() ? l.url : null
}

/** Só para os testes. */
export function zerarLinksFigurinhas() {
  links.clear()
  pendentes.clear()
  falharam.clear()
  contagemFigurinhas.idas = 0
  agendado = false
  avisar()
}
