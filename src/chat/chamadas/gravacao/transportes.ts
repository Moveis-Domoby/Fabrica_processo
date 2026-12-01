import { ErroDeRede, respostaDoN8n, transporteDireto } from './envioRetomavel'
import type { Transporte } from './envioRetomavel'
import { CHAVE_PUBLICA, URL_FUNCAO } from './servico'

/**
 * Os caminhos das partes da gravação (SESSAO-64) — baixam junto com o
 * gravador, nunca antes. DIRETO ao Google (padrão) ou, no plano B, pela
 * função do servidor (que confere a pessoa) e pelo n8n.
 */
export function criarTransporte(
  modo: 'direto' | 'n8n',
  sessao: string,
  gravacaoId: number,
  token: () => Promise<string | null>,
): Transporte {
  return modo === 'n8n'
    ? transportePeloServidor(sessao, gravacaoId, token)
    : transporteDireto(sessao)
}

/** Plano B: cada parte vai à função (que confere a pessoa) e ao n8n. */
function transportePeloServidor(
  sessao: string,
  gravacaoId: number,
  token: () => Promise<string | null>,
): Transporte {
  const enviar = async (inicio: number, dados: Blob, total: number | null, consulta = false) => {
    const t = await token()
    const q = `acao=parte&gravacao_id=${gravacaoId}&inicio=${inicio}&total=${total ?? ''}${consulta ? '&consulta=1' : ''}`
    let r: Response
    try {
      r = await fetch(`${URL_FUNCAO}?${q}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${t ?? ''}`,
          apikey: CHAVE_PUBLICA,
          'Content-Type': 'application/octet-stream',
          'x-plt-sessao': sessao,
        },
        body: dados,
      })
    } catch {
      throw new ErroDeRede('rede')
    }
    if (!r.ok) throw new ErroDeRede(`http_${r.status}`)
    return respostaDoN8n(await r.json(), total === null ? inicio + dados.size : null)
  }
  return {
    enviar: (i, d, total) => enviar(i, d, total),
    consultar: () => enviar(0, new Blob([]), null, true),
  }
}
