import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'
import { BALDE_CHAT } from './limites'

/**
 * O armário dos arquivos do chat (SESSAO-61): o balde PRIVADO plt-chat.
 *
 *   subir     — um arquivo, com o andamento (a barra na bolha) e cancelável.
 *               Vai direto ao armário (uma ida por arquivo; nada passa pelo
 *               banco). A regra do armário confere a pasta e a pessoa.
 *   assinar   — os links de leitura EM LOTE (uma ida para tudo o que a página
 *               mostra; ver links.ts), válidos por 1 h.
 *   baixar    — o link de baixar com o nome do arquivo, só no clique.
 *   apagar    — o envio cancelado (o armário só deixa apagar o que ainda não
 *               está em mensagem nenhuma).
 *
 * A vitrine (dados de mentira) troca o envio pelo `subirComProgresso` do
 * armário falso — o caminho de verdade é o XMLHttpRequest abaixo (o único
 * jeito do navegador contar o andamento de um envio).
 */
type ArmarioFalso = {
  subirComProgresso?: (caminho: string, arquivo: Blob, tipo: string, aoAndar: (fracao: number) => void, sinal: AbortSignal) => Promise<void>
}

/** O envio que a pessoa cancelou (a conversa tira a bolha, sem aviso). */
export class EnvioCancelado extends Error {
  readonly cancelado = true
  constructor() {
    super('Envio cancelado.')
  }
}

/** O corpo da resposta diz "o arquivo já existe"? */
export function jaExiste(corpo: string): boolean {
  return /"statusCode"\s*:\s*"?409"?|Duplicate|already exists/i.test(corpo ?? '')
}

export async function subir(
  caminho: string,
  arquivo: Blob,
  tipo: string,
  aoAndar: (fracao: number) => void,
  sinal: AbortSignal,
): Promise<void> {
  const falso = (supabase.storage as unknown as ArmarioFalso).subirComProgresso
  if (falso) return falso(caminho, arquivo, tipo, aoAndar, sinal)

  const { data } = await supabase.auth.getSession() // local, sem ida ao servidor
  const token = data.session?.access_token
  const base = import.meta.env.VITE_SUPABASE_URL as string
  const chave = import.meta.env.VITE_SUPABASE_ANON_KEY as string
  if (!token) throw new Error('Sua sessão expirou. Entre de novo para enviar arquivos.')
  await new Promise<void>((resolver, rejeitar) => {
    const xhr = new XMLHttpRequest()
    const endereco = `${base}/storage/v1/object/${BALDE_CHAT}/${caminho.split('/').map(encodeURIComponent).join('/')}`
    xhr.open('POST', endereco)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', chave)
    xhr.setRequestHeader('Content-Type', tipo)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.setRequestHeader('cache-control', 'max-age=31536000')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) aoAndar(e.loaded / e.total)
    }
    const aoCancelar = () => xhr.abort()
    sinal.addEventListener('abort', aoCancelar, { once: true })
    xhr.onload = () => {
      sinal.removeEventListener('abort', aoCancelar)
      if (xhr.status >= 200 && xhr.status < 300) {
        aoAndar(1)
        resolver()
        return
      }
      // 409 = já está lá (o reenvio depois de a resposta se perder): serve. O
      // armário da Supabase às vezes manda isso como 400 com "409"/"Duplicate"
      // no corpo (revisão r1) — o corpo decide
      if (xhr.status === 409 || (xhr.status === 400 && jaExiste(xhr.responseText))) {
        aoAndar(1)
        resolver()
        return
      }
      if (xhr.status === 413) {
        rejeitar(new Error('O arquivo passa de 25 MB — o limite do chat.'))
        return
      }
      if (xhr.status === 403 || xhr.status === 400) {
        // SESSAO-67 (auditoria): sem "armário" na tela
        rejeitar(new Error('Este arquivo não pode ser enviado aqui (tipo bloqueado ou sem permissão nesta conversa).'))
        return
      }
      rejeitar(new Error('Não deu para enviar o arquivo. Confira a internet e tente de novo.'))
    }
    xhr.onerror = () => {
      sinal.removeEventListener('abort', aoCancelar)
      rejeitar(new Error(mensagemDeErro('Failed to fetch')))
    }
    xhr.onabort = () => rejeitar(new EnvioCancelado())
    xhr.send(arquivo)
  })
}

/**
 * Os links de leitura de vários arquivos numa ida (1 h). Contado nos testes.
 * SESSAO-73: o armário é parâmetro (os anexos dos cards usam o deles).
 */
export async function assinar(caminhos: string[], balde: string = BALDE_CHAT): Promise<Map<string, string>> {
  const { data, error } = await supabase.storage.from(balde).createSignedUrls(caminhos, 3600)
  if (error) throw new Error(mensagemDeErro(error.message))
  const saida = new Map<string, string>()
  for (const item of data ?? []) {
    if (item.path && item.signedUrl && !item.error) saida.set(item.path, item.signedUrl)
  }
  return saida
}

/** O link de baixar, com o nome de verdade (só no clique; 1 min). */
export async function linkDeBaixar(caminho: string, nome: string, balde: string = BALDE_CHAT): Promise<string> {
  const { data, error } = await supabase.storage.from(balde).createSignedUrl(caminho, 60, { download: nome })
  if (error || !data?.signedUrl) throw new Error(mensagemDeErro(error?.message ?? 'Não deu para baixar o arquivo.'))
  return data.signedUrl
}

/** Baixa o arquivo com o nome de verdade (o visualizador do chat e o dos cards). */
export async function baixarArquivo(caminho: string, nome: string, balde: string = BALDE_CHAT): Promise<void> {
  const url = await linkDeBaixar(caminho, nome, balde)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** O envio cancelado ou largado: some do armário (falhar aqui não atrapalha — a limpeza da madrugada pega). */
export async function apagar(caminhos: string[]): Promise<void> {
  if (caminhos.length === 0) return
  await supabase.storage.from(BALDE_CHAT).remove(caminhos)
}
