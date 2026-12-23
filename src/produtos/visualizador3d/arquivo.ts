import { supabase } from '@/lib/supabase'
import { CAMINHO_DA_FORMA, validarForma3d, type Forma3d } from '../../../supabase/functions/_shared/forma3d.ts'

/**
 * SESSAO-89 · O ARQUIVO DA FORMA 3D (só ele — nunca o pacote inteiro). Mora no
 * armário privado `plt-modelos`, em `formas/<código>/v<versão>-<impressão>.json.gz`;
 * a regra do armário só abre para quem tem "ver modelos" (nunca o visitante).
 *
 * O arquivo é IMUTÁVEL (o caminho muda com a impressão digital da forma): fica
 * guardado na aba (memória) e no navegador (o cache do navegador, sem prazo) — abrir
 * o mesmo móvel de novo não lê nada da rede. Na aba guarda-se o arquivo COMPACTADO
 * (dezenas de KB, os 20 últimos), não o móvel montado: fechar o visualizador solta
 * o móvel inteiro.
 */

const NA_ABA = new Map<string, ArrayBuffer>()
const NA_ABA_TETO = 20
const GAVETA = 'domoby-formas3d-v1'
const enderecoNoCache = (caminho: string) => `${location.origin}/__formas3d/${caminho}`

export class FormaQuebrada extends Error {}

async function descompactar(bytes: ArrayBuffer): Promise<string> {
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return await new Response(fluxo).text()
}

async function doCacheDoNavegador(caminho: string): Promise<ArrayBuffer | null> {
  try {
    if (!('caches' in window)) return null
    const r = await (await caches.open(GAVETA)).match(enderecoNoCache(caminho))
    return r ? await r.arrayBuffer() : null
  } catch {
    return null
  }
}

async function paraOCacheDoNavegador(caminho: string, bytes: ArrayBuffer): Promise<void> {
  try {
    if (!('caches' in window)) return
    await (await caches.open(GAVETA)).put(
      enderecoNoCache(caminho),
      new Response(bytes, { headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'immutable' } }),
    )
  } catch {
    // sem o cache do navegador (aba anônima cheia, etc.): só não guarda
  }
}

/** As leituras que a forma custou (para a conferência: 1 na primeira vez, 0 depois). */
export const LEITURAS_DA_FORMA = { rede: 0, cacheDoNavegador: 0, aba: 0 }

/**
 * Baixa, descompacta e VALIDA a forma (o mesmo validador da porta). Forma quebrada
 * → `FormaQuebrada` (a tela diz "Não deu para abrir o 3D deste modelo").
 */
export async function lerForma3d(caminho: string): Promise<Forma3d> {
  if (!CAMINHO_DA_FORMA.test(caminho)) throw new FormaQuebrada('caminho')
  let bytes = NA_ABA.get(caminho) ?? null
  let daRede = false
  if (bytes) LEITURAS_DA_FORMA.aba += 1
  else if ((bytes = await doCacheDoNavegador(caminho))) LEITURAS_DA_FORMA.cacheDoNavegador += 1
  else {
    const { data, error } = await supabase.storage.from('plt-modelos').download(caminho)
    if (error || !data) throw new Error(error?.message ?? 'Não deu para baixar o 3D.')
    bytes = await data.arrayBuffer()
    LEITURAS_DA_FORMA.rede += 1
    daRede = true
  }
  let forma: unknown
  try {
    forma = JSON.parse(await descompactar(bytes))
  } catch {
    throw new FormaQuebrada('json')
  }
  const falha = validarForma3d(forma)
  if (falha) throw new FormaQuebrada(`${falha.campo}: ${falha.erro}`)
  if (!NA_ABA.has(caminho)) {
    if (daRede) await paraOCacheDoNavegador(caminho, bytes)
    NA_ABA.set(caminho, bytes)
    if (NA_ABA.size > NA_ABA_TETO) NA_ABA.delete(NA_ABA.keys().next().value as string)
  }
  return forma as Forma3d
}
