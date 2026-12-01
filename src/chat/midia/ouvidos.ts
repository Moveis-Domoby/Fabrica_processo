import { useEffect } from 'react'
import type { QueryClient } from '@tanstack/react-query'
import { ouvirCanal, topicoDaConversa } from '../canais'
import { acharMensagem, trocarMensagem } from '../cacheMensagens'
import type { CacheMensagens } from '../cacheMensagens'
import { chaveMensagens } from '../consultas'

/**
 * O "ouvido" ao vivo (SESSAO-61): o banco manda o evento "ouvido" no canal da
 * conversa (o mesmo que a conversa aberta já ouve — nenhum canal novo); o meu
 * áudio que alguém ouviu fica com o microfone azul NO CACHE, sem reler.
 * Um ouvinte por conversa, por mais bolhas de áudio que estejam na tela.
 */
const ligados = new Map<number, { n: number; parar: () => void }>()

export function aplicarOuvido(
  cache: CacheMensagens | undefined,
  evento: { mensagem_id: number; usuario_id: string },
  eu: string,
): CacheMensagens | undefined {
  const m = acharMensagem(cache, evento.mensagem_id)
  if (!m || m.tipo !== 'audio' || m.ouvido) return cache
  // meu áudio: qualquer outra pessoa conta; áudio dos outros: só se fui eu (outra aba)
  const conta = m.autor_id === eu ? evento.usuario_id !== eu : evento.usuario_id === eu
  return conta ? trocarMensagem(cache, { id: m.id, ouvido: true }) : cache
}

export function useOuvidosAoVivo(conversaId: number, eu: string, cliente: QueryClient) {
  useEffect(() => {
    const atual = ligados.get(conversaId)
    if (atual) {
      atual.n += 1
    } else {
      const parar = ouvirCanal(topicoDaConversa(conversaId), (evento, dados) => {
        if (evento !== 'ouvido') return
        cliente.setQueryData<CacheMensagens>(chaveMensagens(eu, conversaId), (c) =>
          aplicarOuvido(c, { mensagem_id: Number(dados.mensagem_id), usuario_id: String(dados.usuario_id ?? '') }, eu),
        )
      })
      ligados.set(conversaId, { n: 1, parar })
    }
    return () => {
      const l = ligados.get(conversaId)
      if (!l) return
      l.n -= 1
      if (l.n <= 0) {
        l.parar()
        ligados.delete(conversaId)
      }
    }
  }, [conversaId, eu, cliente])
}
