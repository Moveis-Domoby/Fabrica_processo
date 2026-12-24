import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { _zerarSom, comoAvisar, definirSom, mostrarAvisoNavegador, tituloComContador, tocarSom } from './avisosNoApp'
import { avisoDaMensagem } from './avisoDaMensagem'
import { conviteDispensado, dispensarConvite, ehIphone, nomeDoAparelho } from './push'
import { MensagemChamada } from '../chamadas/MensagemChamada'
import { ContextoChamadas } from '../chamadas/contexto'
import type { EstadoChamadas } from '../chamadas/contexto'
import { ContextoConversaGrupo } from '../grupos/contextoConversa'
import type { ContextoDaConversa } from '../grupos/contextoConversa'
import type { MensagemChat, SinalMensagem } from '../tipos'

/** SESSAO-66 — as notificações dentro do app e a chamada na linha do tempo. */

// um armazenamento de mentira (o ambiente de teste nem sempre tem o do navegador)
const guardado = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => guardado.get(k) ?? null,
  setItem: (k: string, v: string) => void guardado.set(k, v),
  removeItem: (k: string) => void guardado.delete(k),
  clear: () => guardado.clear(),
})

const EU = 'eu-1'
const sinal = (extra: Partial<SinalMensagem> = {}): SinalMensagem => ({
  conversa_id: 7,
  tipo_conversa: 'canal',
  nome_conversa: 'Expedição',
  mensagem_id: 100,
  autor_id: 'ana',
  autor_nome: 'Ana',
  autor_foto: null,
  previa: '',
  criada_em: '2026-12-01T10:00:00Z',
  tipo: 'audio',
  previa_dados: { duracao_s: 42 },
  ...extra,
})

describe('quando avisar (P18)', () => {
  const base = { eu: EU, conversaAberta: false, abaVisivel: true, silenciada: false }
  it('mensagem minha, de sistema ou de chamada: nada', () => {
    expect(comoAvisar({ ...base, sinal: { autor_id: EU, tipo: 'texto' } })).toEqual({ som: false, navegador: false })
    expect(comoAvisar({ ...base, sinal: { autor_id: 'ana', tipo: 'sistema' } })).toEqual({ som: false, navegador: false })
    expect(comoAvisar({ ...base, sinal: { autor_id: 'ana', tipo: 'chamada' } })).toEqual({ som: false, navegador: false })
  })
  it('conversa aberta com a aba à vista: nada; aba escondida: som + aviso do navegador', () => {
    expect(comoAvisar({ ...base, conversaAberta: true, sinal: { autor_id: 'ana', tipo: 'texto' } })).toEqual({ som: false, navegador: false })
    expect(comoAvisar({ ...base, conversaAberta: true, abaVisivel: false, sinal: { autor_id: 'ana', tipo: 'texto' } })).toEqual({ som: true, navegador: true })
  })
  it('outra tela com a aba à vista: só o som', () => {
    expect(comoAvisar({ ...base, sinal: { autor_id: 'ana', tipo: 'texto' } })).toEqual({ som: true, navegador: false })
  })
  it('silenciada não toca; menção a você toca', () => {
    expect(comoAvisar({ ...base, silenciada: true, sinal: { autor_id: 'ana', tipo: 'texto' } })).toEqual({ som: false, navegador: false })
    expect(comoAvisar({ ...base, silenciada: true, sinal: { autor_id: 'ana', tipo: 'texto', menciona: true } })).toEqual({ som: true, navegador: false })
  })
})

describe('título da aba', () => {
  it('"(3) Sistema Domoby", troca o número, some no zero e para em 99+', () => {
    expect(tituloComContador('Sistema Domoby', 3)).toBe('(3) Sistema Domoby')
    expect(tituloComContador('(3) Sistema Domoby', 5)).toBe('(5) Sistema Domoby')
    expect(tituloComContador('(5) Sistema Domoby', 0)).toBe('Sistema Domoby')
    expect(tituloComContador('Sistema Domoby', 250)).toBe('(99+) Sistema Domoby')
  })
})

describe('o som', () => {
  let tocou = 0
  beforeEach(() => {
    tocou = 0
    _zerarSom()
    definirSom(true)
    vi.stubGlobal(
      'Audio',
      class {
        volume = 1
        currentTime = 0
        src: string
        constructor(src: string) {
          this.src = src
        }
        play() {
          tocou++
          return Promise.resolve()
        }
      },
    )
  })
  afterEach(() => vi.stubGlobal('Audio', undefined))
  it('toca o arquivo pequeno, no máximo 1 a cada 2 s; desligado em Meu Perfil não toca', () => {
    expect(tocarSom(10_000)).toBe(true)
    expect(tocarSom(11_000)).toBe(false)
    expect(tocarSom(12_500)).toBe(true)
    expect(tocou).toBe(2)
    definirSom(false)
    expect(tocarSom(20_000)).toBe(false)
    definirSom(true)
  })
})

describe('o aviso do navegador', () => {
  it('nome do grupo, autor e a prévia pelo tipo; tocar leva à conversa', () => {
    const a = avisoDaMensagem(sinal(), () => 'https://x/foto.webp')
    expect(a).toEqual({
      titulo: 'Expedição',
      corpo: 'Ana: 🎤 Áudio 0:42',
      icone: 'https://x/foto.webp',
      etiqueta: 'c-7',
      url: '/inicio/chat?c=7',
    })
    const p = avisoDaMensagem(sinal({ tipo_conversa: 'particular', tipo: 'texto', previa: 'oi *chefe*', previa_dados: null, menciona: true }), () => null)
    expect(p.titulo).toBe('Ana')
    expect(p.corpo).toBe('Mencionou você · oi chefe')
    expect(p.icone).toBe('/icones/domoby-192.png')
  })
  it('sem a permissão dada, não mostra nada (e nunca pede)', async () => {
    const pedir = vi.fn()
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'default', requestPermission: pedir }))
    expect(await mostrarAvisoNavegador(avisoDaMensagem(sinal(), () => null), () => undefined)).toBe(false)
    expect(pedir).not.toHaveBeenCalled()
  })
  it('com permissão e sem service worker: o aviso simples, que leva à conversa no toque', async () => {
    const criados: { titulo: string; opcoes: NotificationOptions; onclick?: () => void; close: () => void }[] = []
    class Falso {
      onclick?: () => void
      close = vi.fn()
      titulo: string
      opcoes: NotificationOptions
      constructor(titulo: string, opcoes: NotificationOptions) {
        this.titulo = titulo
        this.opcoes = opcoes
        criados.push(this)
      }
      static permission = 'granted'
    }
    vi.stubGlobal('Notification', Falso)
    const abrir = vi.fn()
    expect(await mostrarAvisoNavegador(avisoDaMensagem(sinal(), () => null), abrir)).toBe(true)
    expect(criados[0].titulo).toBe('Expedição')
    expect(criados[0].opcoes.tag).toBe('c-7')
    criados[0].onclick?.()
    expect(abrir).toHaveBeenCalledWith('/inicio/chat?c=7')
    vi.stubGlobal('Notification', undefined)
  })
})

describe('o aparelho e o convite', () => {
  it('nome do aparelho legível e o iPhone reconhecido (também o iPad que diz ser Mac)', () => {
    expect(nomeDoAparelho('Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/131.0 Mobile Safari/537.36')).toBe('Chrome no Android')
    expect(nomeDoAparelho('Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('Edge no Windows')
    expect(ehIphone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', maxTouchPoints: 5 })).toBe(true)
    expect(ehIphone({ userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 5, platform: 'MacIntel' })).toBe(true)
    expect(ehIphone({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', maxTouchPoints: 0 })).toBe(false)
  })
  it('"Agora não" esconde o convite por 30 dias', () => {
    localStorage.clear()
    expect(conviteDispensado(1000)).toBe(false)
    dispensarConvite(1000)
    expect(conviteDispensado(2000)).toBe(true)
    expect(conviteDispensado(1000 + 31 * 24 * 3600 * 1000)).toBe(false)
  })
})

describe('a chamada na linha do tempo', () => {
  const msg = (dados: Record<string, unknown>, extra: Partial<MensagemChat> = {}) =>
    ({ id: 1, conversa_id: 4, autor_id: 'ana', autor_nome: 'Ana', tipo: 'chamada', texto: '', dados, criada_em: '2026-12-01T10:00:00Z', ...extra }) as unknown as MensagemChat
  function montar(m: MensagemChat, chamadas: Partial<EstadoChamadas> | null = {}) {
    const ligar = vi.fn()
    const entrarPorId = vi.fn()
    const conversa = { eu: EU, conversaId: 4, tipo: 'particular', titulo: 'Ana', foto: null } as unknown as ContextoDaConversa
    const estado = chamadas && ({ eu: EU, chamada: null, ligar, entrarPorId, ...chamadas } as unknown as EstadoChamadas)
    render(
      <ContextoChamadas.Provider value={estado}>
        <ContextoConversaGrupo.Provider value={conversa}>
          <MensagemChamada mensagem={m} minha={false} souAdmin={false} />
        </ContextoConversaGrupo.Provider>
      </ContextoChamadas.Provider>,
    )
    return { ligar, entrarPorId }
  }
  it('encerrada: "Chamada de voz · 4 min" e "Ligar de volta" liga de novo', async () => {
    const { ligar } = montar(msg({ chamada_id: 9, video: false, situacao: 'encerrada', duracao_s: 240 }, { minha_resposta: 'atendeu' }))
    expect(screen.getByText('Chamada de voz · 4 min')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ligar de volta' }))
    expect(ligar).toHaveBeenCalledWith({ conversa_id: 4, tipo: 'particular', titulo: 'Ana', foto_caminho: null }, false)
  })
  it('vídeo que eu não atendi: "Chamada perdida" em destaque', () => {
    montar(msg({ chamada_id: 9, video: true, situacao: 'perdida' }, { minha_resposta: 'perdeu' }))
    expect(screen.getByText('Chamada perdida')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ligar de volta com vídeo' })).toBeInTheDocument()
  })
  it('em andamento: "Entrar" entra pelo número', async () => {
    const { entrarPorId } = montar(msg({ chamada_id: 9, video: false, situacao: 'em_andamento' }))
    expect(screen.getByText('Chamada de voz em andamento')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(entrarPorId).toHaveBeenCalledWith(expect.objectContaining({ conversa_id: 4 }), 9, false)
  })
  it('sem o provedor das chamadas (favoritas, testes): só o texto, nenhum botão sem efeito', () => {
    montar(msg({ chamada_id: 9, video: false, situacao: 'encerrada', duracao_s: 30 }), null)
    expect(screen.getByText('Chamada de voz · 30 s')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
