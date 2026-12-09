import { useEffect, useSyncExternalStore } from 'react'
import { assinar } from './armario'

/**
 * Os links de leitura dos arquivos, EM LOTE (guia §4.4 — "uma chamada por
 * página de mensagens, só do que aparece"). Cada bolha pede o seu caminho;
 * os pedidos do mesmo desenho (a página inteira chegando) juntam-se e saem
 * numa ida só ao armário. O link vale 1 h; fica guardado na memória da aba e
 * é refeito só quando está para vencer. O original só no clique (o
 * visualizador e o "baixar" pedem o deles).
 *
 * SESSAO-73: cada armário tem o seu assinador (`criarLinks`) — o do chat é o
 * que este arquivo exporta; o dos anexos dos cards mora em kanban/anexos.
 */
const VALIDADE_MS = 3600_000
const FOLGA_MS = 5 * 60_000
/**
 * SESSAO-69 (o incidente de 03/12 — o link voltava 400 e a bolha ficava com
 * o ↻ para sempre): a 1ª falha tenta de novo UMA vez sozinha, um instante
 * depois (não é relógio buscando dado: é uma única nova tentativa); na 2ª, a
 * bolha troca o ↻ por "Não deu para abrir esta imagem" com "Tentar de novo".
 */
export const FALHAS_PARA_DESISTIR = 2
const ESPERA_NOVA_TENTATIVA_MS = 1500
interface Link {
  url: string
  vence: number
}

/** O assinador em lote de UM armário. */
export function criarLinks(assinar: (caminhos: string[]) => Promise<Map<string, string>>) {
  const tentativas = new Map<string, number>()

  const links = new Map<string, Link>()
  const pendentes = new Set<string>()
  const falharam = new Set<string>()
  const ouvintes = new Set<() => void>()
  let agendado = false
  let versao = 0

  /** Só para os testes: quantas idas ao armário já saíram. */
  const contagem = { idas: 0 }

  function avisar() {
    versao += 1
    for (const o of ouvintes) o()
  }

  async function despachar() {
    agendado = false
    const lote = [...pendentes]
    pendentes.clear()
    if (lote.length === 0) return
    contagem.idas += 1
    try {
      const assinados = await assinar(lote)
      const vence = Date.now() + VALIDADE_MS
      for (const c of lote) {
        const url = assinados.get(c)
        if (url) {
          links.set(c, { url, vence })
          tentativas.delete(c)
        } else falhar(c)
      }
    } catch {
      for (const c of lote) falhar(c)
    }
    avisar()
  }

  function falhar(caminho: string) {
    const n = (tentativas.get(caminho) ?? 0) + 1
    tentativas.set(caminho, n)
    if (n < FALHAS_PARA_DESISTIR) {
      // a 1ª falha: mais uma tentativa sozinha (rede que piscou)
      setTimeout(() => pedirLink(caminho), ESPERA_NOVA_TENTATIVA_MS)
      return
    }
    falharam.add(caminho)
  }

  /** Pede o link de um caminho (junta com os outros pedidos do mesmo instante). */
  function pedirLink(caminho: string) {
    const l = links.get(caminho)
    if (l && l.vence - Date.now() > FOLGA_MS) return
    if (pendentes.has(caminho)) return
    falharam.delete(caminho)
    pendentes.add(caminho)
    if (!agendado) {
      agendado = true
      // o próximo giro do navegador: todas as bolhas da página já pediram
      setTimeout(() => void despachar(), 16)
    }
  }

  function linkPronto(caminho: string | null | undefined): string | null {
    if (!caminho) return null
    const l = links.get(caminho)
    return l && l.vence > Date.now() ? l.url : null
  }

  function linkFalhou(caminho: string | null | undefined): boolean {
    return Boolean(caminho && falharam.has(caminho))
  }

  function assinarMudancas(o: () => void) {
    ouvintes.add(o)
    return () => {
      ouvintes.delete(o)
    }
  }

  /**
   * O link de leitura de um arquivo (null enquanto não chegou). `ligado` falso
   * não pede nada (a bolha ainda fora da tela, o envio ainda local).
   */
  function useLink(caminho: string | null | undefined, ligado = true): { url: string | null; falhou: boolean } {
    useSyncExternalStore(assinarMudancas, () => versao)
    useEffect(() => {
      if (ligado && caminho) pedirLink(caminho)
    }, [caminho, ligado])
    return { url: ligado ? linkPronto(caminho) : null, falhou: linkFalhou(caminho) }
  }

  /** Tentar de novo os que falharam (o "tocar para carregar"). */
  function tentarDeNovo(caminho: string) {
    falharam.delete(caminho)
    tentativas.delete(caminho)
    pedirLink(caminho)
    avisar()
  }

  /** Só para os testes. */
  function zerarLinks() {
    links.clear()
    pendentes.clear()
    falharam.clear()
    tentativas.clear()
    contagem.idas = 0
    agendado = false
    avisar()
  }

  return { contagem, pedirLink, linkPronto, linkFalhou, useLink, tentarDeNovo, zerarLinks }
}

export const { contagem, pedirLink, linkPronto, linkFalhou, useLink, tentarDeNovo, zerarLinks } = criarLinks((caminhos) =>
  assinar(caminhos),
)
