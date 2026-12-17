import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { Captura, motivoDaFalha, nomeDoNavegador, nomeDoSistema } from './captura'
import type { RegistroAparelho } from './captura'
import { avisosDosAparelhos, ondeLiberar } from './avisosAparelho'

/**
 * SESSAO-85 — o microfone e a câmera pedidos no clique: o motivo certo, o
 * navegador certo, "liberou, ligou" e nada aceso depois.
 */
const erro = (name: string, message = '') => Object.assign(new Error(message), { name })

describe('o motivo certo de cada falha', () => {
  it('bloqueado, Windows, sem aparelho, em uso, outro', () => {
    expect(motivoDaFalha(erro('NotAllowedError', 'Permission denied'))).toBe('negado')
    expect(motivoDaFalha(erro('NotAllowedError', 'Permission denied by system'))).toBe('sistema')
    // o site está liberado e mesmo assim recusou: foi o sistema
    expect(motivoDaFalha(erro('NotAllowedError', 'Permission denied'), 'granted')).toBe('sistema')
    expect(motivoDaFalha(erro('NotFoundError'))).toBe('sem_aparelho')
    expect(motivoDaFalha(erro('NotReadableError', 'Could not start video source'))).toBe('ocupado')
    expect(motivoDaFalha(erro('AbortError', 'Starting videoinput failed'))).toBe('outro')
    expect(motivoDaFalha(erro('OverconstrainedError'))).toBe('outro')
  })

  it('o nome do navegador da pessoa', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    expect(nomeDoNavegador(chrome)).toBe('Chrome')
    expect(nomeDoNavegador(chrome.replace('Chrome/', 'HeadlessChrome/'))).toBe('Chrome')
    expect(nomeDoNavegador(`${chrome} Edg/131.0.0.0`)).toBe('Edge')
    expect(nomeDoNavegador(`${chrome} OPR/115.0.0.0`)).toBe('Opera')
    expect(nomeDoNavegador('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox')
    expect(nomeDoNavegador('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15')).toBe('Safari')
  })

  // SESSAO-85 (adendo do Mac): os navegadores do Mac de verdade
  const MAC = {
    safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
    chrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    firefox: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
    edge: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  }
  it('o Mac: o sistema e o navegador certos (Safari, Chrome, Firefox e Edge no Mac)', () => {
    expect(nomeDoNavegador(MAC.safari)).toBe('Safari')
    expect(nomeDoNavegador(MAC.chrome)).toBe('Chrome')
    expect(nomeDoNavegador(MAC.firefox)).toBe('Firefox')
    expect(nomeDoNavegador(MAC.edge)).toBe('Edge')
    for (const ua of Object.values(MAC)) expect(nomeDoSistema(ua)).toBe('Mac')
    expect(nomeDoSistema('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')).toBe('Windows')
    expect(nomeDoSistema('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')).toBeNull()
    expect(ondeLiberar('Safari', ['camera'])).toMatch(/^No Safari: /)
  })

  it('o caminho para liberar, no nome de cada navegador', () => {
    expect(ondeLiberar('Chrome', ['microfone', 'camera'])).toMatch(/^No Chrome: .*à esquerda do endereço/)
    expect(ondeLiberar('Edge', ['camera'])).toMatch(/^No Edge: .*cadeado.*Permissões para este site/)
    expect(ondeLiberar('Opera', ['microfone'])).toMatch(/^No Opera: /)
    expect(ondeLiberar('Firefox', ['camera'])).toMatch(/^No Firefox: .*câmera riscado/)
  })
})

describe('SESSAO-85 · o bloqueio pelo sistema segue o computador da pessoa (adendo do Mac)', () => {
  const texto = (sistema: 'Windows' | 'Mac' | null, navegador: 'Chrome' | 'Safari' | 'Firefox', camera: 'sistema' | 'negado' | 'ocupado' | 'sem_aparelho' | 'outro' = 'sistema') => {
    const { container } = render(
      <div>
        {avisosDosAparelhos({ microfone: 'sistema', camera, semResposta: false }, () => undefined, { navegador, sistema }).map((l) => (
          <p key={l.chave}>{l.conteudo}</p>
        ))}
      </div>,
    )
    return container.textContent ?? ''
  }
  it('no Mac: Ajustes do Sistema, ligar o navegador e abrir o navegador de novo — nunca "Windows"', () => {
    const safari = texto('Mac', 'Safari')
    expect(safari).toContain('O Mac está bloqueando o microfone e a câmera.')
    expect(safari).toContain('Ajustes do Sistema → Privacidade e Segurança → Câmera e depois Microfone, ligue o Safari e abra o Safari de novo')
    const chrome = texto('Mac', 'Chrome')
    expect(chrome).toContain('ligue o Chrome e abra o Chrome de novo')
    for (const t of [safari, chrome, texto('Mac', 'Firefox')]) expect(t).not.toMatch(/Windows/)
    // nenhum outro motivo menciona o Windows no Mac
    for (const m of ['negado', 'ocupado', 'sem_aparelho', 'outro'] as const) expect(texto('Mac', 'Safari', m)).not.toMatch(/Windows/)
  })
  it('no Windows: Configurações do Windows — nunca "Mac" nem "Ajustes do Sistema"', () => {
    const w = texto('Windows', 'Chrome')
    expect(w).toContain('O Windows está bloqueando o microfone e a câmera.')
    expect(w).toContain('Configurações do Windows')
    expect(w).not.toMatch(/\bMac\b|Ajustes do Sistema/)
  })
  it('sistema desconhecido: o texto geral, sem nomear nenhum dos dois', () => {
    const t = texto(null, 'Chrome')
    expect(t).toContain('O sistema do aparelho está bloqueando')
    expect(t).not.toMatch(/Windows|\bMac\b/)
  })
})

describe('os avisos da tela', () => {
  const texto = (
    s: Parameters<typeof avisosDosAparelhos>[0],
    navegador: 'Chrome' | 'Firefox' | 'Safari' = 'Chrome',
    sistema: 'Windows' | 'Mac' | null = 'Windows',
  ) => {
    const { container } = render(<div>{avisosDosAparelhos(s, () => undefined, { navegador, sistema }).map((l) => <p key={l.chave}>{l.conteudo}</p>)}</div>)
    return container.textContent ?? ''
  }
  it('a pergunta aberta: "Toque em Permitir, no alto da janela" — só depois dos 2 s', () => {
    expect(texto({ microfone: 'esperando', camera: 'esperando', semResposta: false })).toBe('')
    const t = texto({ microfone: 'esperando', camera: 'esperando', semResposta: true }, 'Firefox')
    expect(t).toContain('O navegador está pedindo para usar o microfone e a câmera. Toque em Permitir, no alto da janela.')
    expect(t).toContain('Clique no ícone da câmera, à esquerda do endereço do site')
  })
  it('cada motivo com o seu texto; nunca "bloqueou" quando não bloqueou', () => {
    expect(texto({ microfone: 'sem_aparelho', camera: 'desligado', semResposta: false })).toContain('Nenhum microfone encontrado neste computador')
    expect(texto({ microfone: 'ok', camera: 'ocupado', semResposta: false })).toContain('A câmera está sendo usada por outro programa')
    expect(texto({ microfone: 'ok', camera: 'sistema', semResposta: false })).toContain('Configurações do Windows')
    const outro = texto({ microfone: 'ok', camera: 'outro', semResposta: false })
    expect(outro).toContain('A câmera não ligou. Tente de novo.')
    expect(outro).not.toMatch(/bloque/)
    expect(texto({ microfone: 'negado', camera: 'negado', semResposta: false })).toContain('O navegador bloqueou o microfone e a câmera: você está só ouvindo.')
  })
})

/** O navegador simulado, com a permissão do site e os aparelhos que mudam. */
function navegadorFalso() {
  const permissoes = new Map<string, EventTarget & { state: PermissionState }>()
  for (const nome of ['microphone', 'camera']) {
    permissoes.set(nome, Object.assign(new EventTarget(), { state: 'prompt' as PermissionState }))
  }
  const midiaEventos = new EventTarget()
  const janela = new EventTarget()
  const estado = { falha: null as null | Error, falhaCamera: null as null | Error, pedidos: [] as MediaStreamConstraints[], faixas: [] as { kind: string; parada: boolean; stop: () => void }[] }
  const midia = {
    addEventListener: midiaEventos.addEventListener.bind(midiaEventos),
    removeEventListener: midiaEventos.removeEventListener.bind(midiaEventos),
    getUserMedia: async (c: MediaStreamConstraints) => {
      estado.pedidos.push(c)
      if (estado.falha) throw estado.falha
      if (c.video && estado.falhaCamera) throw estado.falhaCamera
      const lista = [c.audio ? 'audio' : null, c.video ? 'video' : null].filter(Boolean).map((kind) => {
        const f = { kind: kind!, parada: false, stop: () => (f.parada = true) }
        estado.faixas.push(f)
        return f
      })
      return { getTracks: () => lista, getAudioTracks: () => lista.filter((f) => f.kind === 'audio') }
    },
  } as unknown as MediaDevices
  const permissions = {
    query: async ({ name }: { name: string }) => permissoes.get(name)!,
  } as unknown as Permissions
  const liberar = (nome: string) => {
    const p = permissoes.get(nome)!
    p.state = 'granted'
    p.dispatchEvent(new Event('change'))
  }
  return { midia, permissions, janela, estado, midiaEventos, liberar }
}

describe('a captura (pedida no clique)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const criar = (nav: ReturnType<typeof navegadorFalso>, video: boolean, registros: RegistroAparelho[] = []) =>
    new Captura(
      { video },
      { midia: nav.midia, permissoes: nav.permissions, janela: nav.janela as unknown as Window, registrar: (r) => registros.push(r), navegador: 'Firefox', sistema: 'Windows' },
    )

  it('liberou no navegador: pede de novo sozinho, só o que a pessoa queria', async () => {
    const nav = navegadorFalso()
    nav.estado.falha = erro('NotAllowedError', 'Permission denied')
    const c = criar(nav, true)
    await vi.advanceTimersByTimeAsync(0)
    expect(c.foto().falhas).toEqual({ camera: 'negado', microfone: 'negado' })
    c.desejar('camera', false) // desligou a câmera de propósito
    nav.estado.falha = null
    nav.liberar('camera')
    nav.liberar('microphone')
    await vi.advanceTimersByTimeAsync(0)
    expect(nav.estado.pedidos.at(-1)).toEqual(expect.objectContaining({ video: false }))
    expect([...c.foto().prontas]).toEqual(['microfone'])
    c.encerrar()
  })

  it('conectou uma câmera: liga sozinha; voltou do outro programa (foco): tenta de novo', async () => {
    const nav = navegadorFalso()
    nav.estado.falhaCamera = erro('NotFoundError')
    const c = criar(nav, true)
    await vi.advanceTimersByTimeAsync(0)
    expect(c.foto().falhas.camera).toBe('sem_aparelho')
    expect(c.foto().prontas.has('microfone')).toBe(true)
    nav.estado.falhaCamera = null
    nav.midiaEventos.dispatchEvent(new Event('devicechange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(c.foto().prontas.has('camera')).toBe(true)
    c.pegar('camera')
    c.falhou('camera', erro('NotReadableError'))
    await vi.advanceTimersByTimeAsync(0)
    expect(c.foto().falhas.camera).toBe('ocupado')
    nav.janela.dispatchEvent(new Event('focus'))
    await vi.advanceTimersByTimeAsync(0)
    expect(c.foto().prontas.has('camera')).toBe(true)
    c.encerrar()
    expect(nav.estado.faixas.every((f) => f.parada || f.kind === 'audio' || f.kind === 'video')).toBe(true)
  })

  it('bloqueado no navegador NÃO pergunta de novo a cada clique na janela', async () => {
    const nav = navegadorFalso()
    nav.estado.falha = erro('NotAllowedError', 'Permission denied')
    const c = criar(nav, false)
    await vi.advanceTimersByTimeAsync(0)
    const antes = nav.estado.pedidos.length
    nav.janela.dispatchEvent(new Event('focus'))
    await vi.advanceTimersByTimeAsync(0)
    expect(nav.estado.pedidos.length).toBe(antes)
    c.encerrar()
  })

  it('o registro "sem resposta" sai uma vez por aparelho, aos 2 s, e só com o número da ligação', async () => {
    const nav = navegadorFalso()
    nav.midia.getUserMedia = () => new Promise(() => undefined)
    const registros: RegistroAparelho[] = []
    const c = criar(nav, true, registros)
    await vi.advanceTimersByTimeAsync(1_900)
    expect(c.foto().semResposta).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect(c.foto().semResposta).toBe(true)
    expect(registros).toEqual([])
    c.definirChamada(31)
    c.definirChamada(31)
    expect(registros).toEqual([
      { chamada_id: 31, aparelho: 'microfone', motivo: 'sem_resposta', navegador: 'Firefox', sistema: 'Windows' },
      { chamada_id: 31, aparelho: 'camera', motivo: 'sem_resposta', navegador: 'Firefox', sistema: 'Windows' },
    ])
    c.encerrar()
  })

  it('encerrar solta o que estava pronto e ninguém mais é avisado', async () => {
    const nav = navegadorFalso()
    const c = criar(nav, true)
    await vi.advanceTimersByTimeAsync(0)
    const aviso = vi.fn()
    c.assinar(aviso)
    c.encerrar()
    expect(nav.estado.faixas.length).toBe(2)
    expect(nav.estado.faixas.every((f) => f.parada)).toBe(true)
    c.pedir(['microfone'])
    expect(nav.estado.pedidos.length).toBe(1)
  })
})
