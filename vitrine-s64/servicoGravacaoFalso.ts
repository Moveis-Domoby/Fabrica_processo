/**
 * VITRINE DA SESSAO-64 — o banco e a função `chat-gravacao` FALSOS, entre as
 * abas do mesmo navegador (BroadcastChannel + localStorage), com as mesmas
 * regras das portas (provadas de verdade na bateria do banco): uma gravação
 * por chamada, e-mail válido, de fora só com confirmação, aviso 'gravacao' a
 * todos. O "n8n + Google Drive" é o servidor falso local
 * (servidorGoogleFalso.ts), que GRAVA O ARQUIVO NO DISCO da mesa. O envio das
 * partes usa o código DE VERDADE (envioRetomavel + transporteDireto).
 */
import {
  ErroDeRede,
  respostaDoN8n,
  transporteDireto,
} from '../src/chat/chamadas/gravacao/envioRetomavel'
import type { Transporte } from '../src/chat/chamadas/gravacao/envioRetomavel'
import { ehDaEmpresa, emailValido, normalizarEmail } from '../src/chat/chamadas/gravacao/regras'
import type {
  ConfigGravacao,
  ServicoGravacao,
  SinalGravacao,
} from '../src/chat/chamadas/gravacao/servico'
import { ErroDaFuncao } from '../src/chat/chamadas/gravacao/servico'
import { PESSOAS } from '../vitrine-s63/servicoFalso'

export const GOOGLE_FALSO = 'http://127.0.0.1:8764'
const CHAVE = 'vitrine-s64-gravacoes'
const CHAVE_CFG = 'vitrine-s64-config'
const codigos = {
  pedidos: [] as number[],
  falhas: 0,
  atual: null as null | { chave: string; codigo: string; expira: number; erros: number },
  confirmados: new Set<string>(),
}
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vitrine-s64') : null

interface GravacaoFalsa {
  id: number
  chamada: number
  por: string
  situacao: 'gravando' | 'enviando' | 'concluida' | 'falhou'
  destino: string
  video: boolean
}

const ler = (): GravacaoFalsa[] => JSON.parse(localStorage.getItem(CHAVE) ?? '[]')
const gravar = (l: GravacaoFalsa[]) => localStorage.setItem(CHAVE, JSON.stringify(l))
export const configFalsa = (): ConfigGravacao =>
  JSON.parse(
    localStorage.getItem(CHAVE_CFG) ??
      JSON.stringify({
        email_padrao: 'contato@domoby.com.br',
        dominio_empresa: 'domoby.com.br',
        permitir_externo: true,
      }),
  )

export function criarServicoGravacaoFalso(
  quem: string,
  opcoes: { planoB: boolean },
): ServicoGravacao {
  const eu = PESSOAS[quem]
  const ouvintes = new Set<(s: SinalGravacao) => void>()
  canal?.addEventListener('message', (e: MessageEvent<SinalGravacao>) => {
    for (const o of ouvintes) o(e.data)
  })
  const avisar = (g: GravacaoFalsa, acao: 'comecou' | 'parou') => {
    const s: SinalGravacao = {
      acao,
      gravacao_id: g.id,
      chamada_id: g.chamada,
      conversa_id: 0,
      por: PESSOAS[g.por].id,
      por_nome: PESSOAS[g.por].nome,
      video: g.video,
    }
    canal?.postMessage(s)
    for (const o of ouvintes) o(s)
  }
  const rede = () => new Promise((r) => setTimeout(r, 150))
  const mudar = (id: number, para: GravacaoFalsa['situacao']) => {
    const l = ler()
    const g = l.find((x) => x.id === id)
    if (!g) throw new ErroDaFuncao('Esta gravação não é sua.', 403)
    const estava = g.situacao
    if (estava === 'gravando' || (estava === 'enviando' && para !== 'enviando')) g.situacao = para
    gravar(l)
    if (estava === 'gravando' && g.situacao !== 'gravando') avisar(g, 'parou')
    return g
  }

  return {
    config: async () => {
      await rede()
      // ?configfalha=1: a leitura da configuração falha (o estado "sem rede" da tela)
      if (new URLSearchParams(location.search).get('configfalha') === '1') throw new Error('sem rede')
      return configFalsa()
    },
    // SESSAO-68: o código do e-mail de fora — na vitrine, o "e-mail" é o console
    // do navegador (o código aparece lá); o limite imita o do banco
    pedirCodigo: async (p) => {
      await rede()
      const email = normalizarEmail(p.email)
      const agora = Date.now()
      const janela = (30 + 30 * Math.floor(codigos.falhas / 2)) * 1000
      const recentes = codigos.pedidos.filter((t) => t > agora - janela)
      if (recentes.length >= 2) {
        const espera = Math.ceil((recentes[recentes.length - 2] + janela - agora) / 1000)
        return { ok: false, motivo: 'espera' as const, espera_s: espera, janela_s: janela / 1000 }
      }
      codigos.pedidos.push(agora)
      const codigo = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
      codigos.atual = { chave: `${p.chamada_id}:${email}`, codigo, expira: agora + 600_000, erros: 0 }
      console.info(`[vitrine] código para ${email}: ${codigo}`)
      const r = codigos.pedidos.filter((t) => t > agora - janela)
      return { ok: true, espera_s: r.length >= 2 ? Math.ceil((r[r.length - 2] + janela - agora) / 1000) : 0, janela_s: janela / 1000 }
    },
    conferirCodigo: async (p) => {
      await rede()
      const chave = `${p.chamada_id}:${normalizarEmail(p.email)}`
      const est = { espera_s: 0, janela_s: 30 + 30 * Math.floor(codigos.falhas / 2) }
      const a = codigos.atual
      if (!a || a.chave !== chave) return { ok: false, motivo: 'sem_codigo' as const, ...est }
      if (a.erros >= 5) return { ok: false, motivo: 'esgotado' as const, ...est }
      if (a.expira < Date.now()) return { ok: false, motivo: 'vencido' as const, ...est }
      if (p.codigo !== a.codigo) {
        a.erros += 1
        codigos.falhas += 1
        return { ok: false, motivo: a.erros >= 5 ? ('esgotado' as const) : ('errado' as const), restam: Math.max(0, 5 - a.erros), ...est }
      }
      codigos.confirmados.add(chave)
      codigos.falhas = 0
      codigos.pedidos = []
      return { ok: true, espera_s: 0, janela_s: 30 }
    },
    iniciar: async (p) => {
      await rede()
      const cfg = configFalsa()
      const destino = normalizarEmail(p.destino || cfg.email_padrao)
      if (!emailValido(destino))
        throw new ErroDaFuncao('Confira o e-mail: ele não parece um endereço válido.', 409)
      const fora = !ehDaEmpresa(destino, cfg.dominio_empresa)
      if (fora && !cfg.permitir_externo)
        throw new ErroDaFuncao(
          'O administrador não permite enviar gravações para e-mail de fora da empresa.',
          409,
        )
      if (fora && !codigos.confirmados.has(`${p.chamada_id}:${destino}`))
        throw new ErroDaFuncao('Este e-mail não é da Domoby: digite o código que mandamos para ele.', 409)
      const l = ler()
      const viva = l.find((g) => g.chamada === p.chamada_id && g.situacao === 'gravando')
      if (viva)
        throw new ErroDaFuncao(`${PESSOAS[viva.por].nome} já está gravando esta chamada.`, 409)
      const video = true // a vitrine não sabe o tipo da chamada; o gravador usa o da própria chamada
      const g: GravacaoFalsa = {
        id: (l.reduce((m, x) => Math.max(m, x.id), 0) || 500) + 1,
        chamada: p.chamada_id,
        por: quem,
        situacao: 'gravando',
        destino,
        video,
      }
      l.push(g)
      gravar(l)
      const agora = new Date()
      const natal = new Date(agora.getTime() - 3 * 3600_000)
      const dois = (n: number) => String(n).padStart(2, '0')
      const nome = `${natal.getUTCFullYear()}-${dois(natal.getUTCMonth() + 1)}-${dois(natal.getUTCDate())} ${dois(natal.getUTCHours())}h${dois(natal.getUTCMinutes())} · Vitrine.${p.formato}`
      // o "n8n" abre a sessão (com a origem do site)
      let sessao: string
      try {
        const r = await fetch(`${GOOGLE_FALSO}/abrir`, {
          method: 'POST',
          body: JSON.stringify({
            gravacao_id: g.id,
            nome_arquivo: nome,
            mime: `video/${p.formato}`,
            origem: location.origin,
          }),
        })
        sessao = ((await r.json()) as { sessao: string }).sessao
      } catch {
        mudar(g.id, 'falhou')
        throw new ErroDaFuncao(
          'Não consegui iniciar a gravação agora. A chamada continua normalmente.',
          503,
        )
      }
      avisar(g, 'comecou')
      return {
        gravacao: {
          gravacao_id: g.id,
          chamada_id: g.chamada,
          conversa_id: 0,
          video,
          destino,
          externo: fora,
          iniciada_em: agora.toISOString(),
          titulo: 'Vitrine',
          eu_nome: eu.nome,
        },
        sessao,
        modo: opcoes.planoB ? 'n8n' : 'direto',
        nome_arquivo: nome,
        mime: `video/${p.formato}`,
        parte_bytes: 4 * 256 * 1024, // 1 MB: a câmera falsa quase parada gera pouco; assim o envio aparece já no 1º minuto
      }
    },
    parar: async (id) => {
      await rede()
      mudar(id, 'enviando')
    },
    concluir: async (p) => {
      await rede()
      const g = mudar(p.gravacao_id, 'concluida')
      const cfg = configFalsa()
      const r = await fetch(`${GOOGLE_FALSO}/concluir`, {
        method: 'POST',
        body: JSON.stringify({
          gravacao_id: p.gravacao_id,
          arquivo_id: p.arquivo_id,
          tamanho: p.tamanho,
          duracao_s: p.duracao_s,
          destino: g.destino,
          compartilhar: g.destino !== cfg.email_padrao,
          gravada_por: eu.nome,
        }),
      })
      return { link: ((await r.json()) as { link: string }).link }
    },
    falhar: async (id) => {
      await rede()
      mudar(id, 'falhou')
    },
    falharAoSair: (id) => {
      try {
        mudar(id, 'falhou')
      } catch {
        /* nada */
      }
    },
    transporte: async (modo, sessao): Promise<Transporte> => {
      if (modo === 'direto') return transporteDireto(sessao)
      // plano B: as partes vão à "função + n8n" (aqui, o mesmo servidor falso)
      const enviar = async (
        inicio: number,
        dados: Blob,
        total: number | null,
        consulta = false,
      ) => {
        const fim = inicio + dados.size - 1
        const faixa = consulta
          ? 'bytes */*'
          : dados.size === 0
            ? `bytes */${total}`
            : `bytes ${inicio}-${fim}/${total ?? '*'}`
        let r: Response
        try {
          r = await fetch(`${GOOGLE_FALSO}/parte`, {
            method: 'POST',
            headers: { 'x-plt-sessao': sessao, 'x-plt-faixa': faixa },
            body: dados,
          })
        } catch {
          throw new ErroDeRede('rede')
        }
        if (!r.ok) throw new ErroDeRede(`http_${r.status}`)
        return respostaDoN8n(await r.json(), total === null ? inicio + dados.size : null)
      }
      return {
        enviar: (i, d, t) => enviar(i, d, t),
        consultar: () => enviar(0, new Blob([]), null, true),
      }
    },
    ouvir: (_eu, aoSinal) => {
      ouvintes.add(aoSinal)
      return () => ouvintes.delete(aoSinal)
    },
  }
}
