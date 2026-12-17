import { afterEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { CHAVE_RECURSOS_CHAT } from '../recursos'
import type { RecursosChat } from '../recursos'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { ProvedorChamadas } from './ProvedorChamadas'
import { BotoesChamada } from './BotoesChamada'
import { useChamadas, useTela } from './contexto'
import type { EstadoChamadas } from './contexto'
import { APARELHO } from './regras'
import type { ServicoChamadas } from './servico'
import type { SinalChamada } from './tipos'

/**
 * SESSAO-63 — o provedor das chamadas com o serviço SIMULADO: o canal pessoal
 * toca, atende, recusa, para na outra aba; os botões aparecem só onde se liga;
 * nenhuma leitura extra (só pedidos à função, no clique). A tela da chamada
 * (com o LiveKit) é trocada por um marcador (telaChamada): a mídia de verdade foi provada na
 * vitrine com o servidor local.
 */
function TelaFalsa() {
  const c = useChamadas()
  // SESSAO-68: cada tela sabe se é a ativa ou a em espera
  const t = useTela()
  const ch = t?.chamada ?? c?.chamada
  return (
    <div
      data-testid={t?.emEspera ? 'tela-espera' : 'tela-chamada'}
      data-tipo={ch?.tipoConversa}
      data-titulo={ch?.titulo}
      data-camera={String(ch?.comCamera)}
    />
  )
}

/** SESSAO-68: as três chaves do chat (a abertura semeia) — nos testes, as chamadas ligadas. */
let recursosDoTeste: RecursosChat = { chamadas: true, gravacao: false, avisos: false }
afterEach(() => {
  recursosDoTeste = { chamadas: true, gravacao: false, avisos: false }
})
function ComRecursos({ children }: { children: ReactNode }) {
  const [cliente] = useState(() => new QueryClient())
  cliente.setQueryData(CHAVE_RECURSOS_CHAT, recursosDoTeste)
  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
}

const EU = 'u-eu'

async function montar(
  rota = '/inicio/meu-painel',
  tipoConversa = 'canal',
  extra: { tablet?: boolean; ouviu?: { n: number }; regras?: { pode_ligar?: boolean; chamadas?: 'todos' | 'admins' | 'desligadas' } } = {},
) {
  let emitir: (s: SinalChamada) => void = () => undefined
  const pedidos: unknown[] = []
  const servico: ServicoChamadas = {
    pedir: (async (p: { acao: string }) => {
      pedidos.push(p)
      if (p.acao === 'iniciar' || p.acao === 'entrar') {
        return {
          credencial: 'x',
          servidor: 'ws://teste',
          chamada: {
            chamada_id: 7,
            conversa_id: 3,
            sala: 'plt-chamada-7',
            video: false,
            situacao: p.acao === 'iniciar' ? 'tocando' : 'em_andamento',
            nova: true,
            iniciada_por: p.acao === 'iniciar' ? EU : 'u-ana',
            criada_em: new Date().toISOString(),
            atendida_em: null,
            eu_id: EU,
            eu_nome: 'Eu',
          },
        }
      }
      return {}
    }) as ServicoChamadas['pedir'],
    ouvir: (_eu, f) => {
      emitir = f
      if (extra.ouviu) extra.ouviu.n += 1
      return () => undefined
    },
  }
  const sessao = { perfil: { id: EU, nome: 'Eu', nivel: 'operador', permissoes: [], conta_tablet: extra.tablet === true } } as unknown as EstadoSessao
  const ui = render(
    <ContextoSessao.Provider value={sessao}>
      <ComRecursos>
<ProvedorNotificacao>
        <MemoryRouter initialEntries={[rota]}>
          <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
            <BotoesChamada conversa={{ conversa_id: 3, tipo: tipoConversa, titulo: 'Montagem', foto_caminho: null, ...extra.regras }} />
            <div data-testid="avisos-gerais">
              <BotoesChamada conversa={{ conversa_id: 1, tipo: 'avisos', titulo: 'Avisos gerais', foto_caminho: null }} />
            </div>
          </ProvedorChamadas>
        </MemoryRouter>
      </ProvedorNotificacao>
</ComRecursos>
    </ContextoSessao.Provider>,
  )
  // SESSAO-68: o motor das chamadas é um pedaço próprio — espera ele chegar
  await act(async () => {
    await vi.dynamicImportSettled()
  })
  return { ui, pedidos, emitir: (s: SinalChamada) => act(() => emitir(s)) }
}

const tocar: SinalChamada = {
  acao: 'tocar',
  chamada_id: 7,
  conversa_id: 3,
  video: true,
  situacao: 'tocando',
  de_id: 'u-ana',
  de_nome: 'Ana Souza',
  de_foto: null,
  tipo_conversa: 'canal',
  nome_conversa: 'Montagem',
}

describe('ProvedorChamadas (SESSAO-63)', () => {
  it('os botões aparecem no grupo e NÃO nos avisos', async () => {
    await montar()
    expect(screen.getByRole('button', { name: 'Ligar (chamada de voz)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chamada de vídeo' })).toBeInTheDocument()
    expect(screen.getByTestId('avisos-gerais')).toBeEmptyDOMElement()
  })

  it('no Modo TV não há chamadas (os botões somem)', async () => {
    await montar('/dashboards/modo-tv')
    expect(screen.queryByRole('button', { name: 'Chamada de vídeo' })).toBeNull()
  })

  it('o canal pessoal toca: a janela aparece; atender pede "entrar" com o aparelho desta aba', async () => {
    const { pedidos, emitir } = await montar()
    emitir(tocar)
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Ana Souza')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Chamada de vídeo · Montagem')
    fireEvent.click(screen.getByRole('button', { name: 'Atender com vídeo' }))
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
    expect(await screen.findByTestId('tela-chamada')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('atendida em OUTRA aba da mesma pessoa: o toque para aqui, com aviso', async () => {
    const { emitir } = await montar()
    emitir(tocar)
    await screen.findByRole('alertdialog')
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: EU, aparelho: 'outra-aba' })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(await screen.findByText('Chamada atendida em outro aparelho.')).toBeInTheDocument()
  })

  it('outra pessoa atendeu no grupo: o MEU toque continua', async () => {
    const { emitir } = await montar()
    emitir(tocar)
    await screen.findByRole('alertdialog')
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia', aparelho: 'x' })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('recusar pede "recusar" e fecha; o fim da chamada fecha a janela com "chamada perdida"', async () => {
    const r1 = await montar()
    r1.emitir(tocar)
    fireEvent.click(await screen.findByRole('button', { name: 'Recusar' }))
    expect(r1.pedidos).toEqual([{ acao: 'recusar', chamada_id: 7 }])
    expect(screen.queryByRole('alertdialog')).toBeNull()
    r1.ui.unmount()

    const r2 = await montar()
    r2.emitir(tocar)
    await screen.findByRole('alertdialog')
    r2.emitir({ ...tocar, acao: 'encerrar', situacao: 'cancelada' })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(await screen.findByText('Chamada perdida de Ana Souza.')).toBeInTheDocument()
  })

  it('chamada viva anunciada: o grupo mostra "Entrar na chamada"; e some quando acaba', async () => {
    const { emitir, pedidos } = await montar()
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia' })
    const entrar = await screen.findByRole('button', { name: 'Entrar na chamada' })
    fireEvent.click(entrar)
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
    emitir({ ...tocar, acao: 'encerrar', situacao: 'encerrada' })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull())
  })

  it('revisão r1 · grupo tocando + "Entrar na chamada" no cabeçalho: a janela some, o toque para e vai UM pedido só', async () => {
    const { emitir, pedidos } = await montar()
    emitir(tocar)
    await screen.findByRole('alertdialog')
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar na chamada' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
    expect(await screen.findByTestId('tela-chamada')).toBeInTheDocument()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50))
    })
    expect(pedidos).toHaveLength(1)
  })

  it('revisão r1 · particular tocando para mim: os botões seguem 📞🎥 (sem "Entrar") e tocá-los ATENDE (nada de "iniciar")', async () => {
    const { emitir, pedidos } = await montar('/inicio/meu-painel', 'particular')
    emitir({ ...tocar, tipo_conversa: 'particular', nome_conversa: null })
    await screen.findByRole('alertdialog')
    expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ligar (chamada de voz)' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
  })

  it('ligar pede "iniciar" UMA vez; ninguém atende em 45 s → pede o fim "sem resposta"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { pedidos } = await montar()
      fireEvent.click(screen.getByRole('button', { name: 'Ligar (chamada de voz)' }))
      await waitFor(() => expect(pedidos).toEqual([{ acao: 'iniciar', conversa_id: 3, video: false, aparelho: APARELHO }]))
      // SESSAO-68 (portão: estava intermitente): o relógio dos 45 s só nasce depois que a
      // resposta do "iniciar" chega e a tela da chamada aparece — espera isso antes de adiantar
      await screen.findByTestId('tela-chamada')
      await act(async () => {})
      await act(async () => {
        await vi.advanceTimersByTimeAsync(45_100)
      })
      expect(pedidos).toContainEqual({ acao: 'encerrar', chamada_id: 7, motivo: 'sem_resposta' })
      expect(screen.queryByTestId('tela-chamada')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('quem não pode começar (podeComecar falso) não vê "ligar" (o banco recusaria)', async () => {
    const { ui } = await montar()
    ui.unmount()
    render(
      <ContextoSessao.Provider value={{ perfil: { id: EU } } as unknown as EstadoSessao}>
        <ComRecursos>
<ProvedorNotificacao>
          <MemoryRouter>
            <ProvedorChamadas servico={{ pedir: (async () => ({})) as unknown as ServicoChamadas['pedir'], ouvir: () => () => undefined }} telaChamada={TelaFalsa}>
              <BotoesChamada podeComecar={false} conversa={{ conversa_id: 3, tipo: 'canal', titulo: 'Montagem', foto_caminho: null }} />
            </ProvedorChamadas>
          </MemoryRouter>
        </ProvedorNotificacao>
</ComRecursos>
      </ContextoSessao.Provider>,
    )
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Chamada de vídeo' })).toBeNull()
  })

  it('a função recusou (ex.: limite do mês): a mensagem humana aparece e nada fica aberto', async () => {
    const { ui } = await montar()
    ui.unmount()
    const servico: ServicoChamadas = {
      pedir: (async () => {
        throw new Error('As chamadas atingiram o limite do mês. Fale com o administrador.')
      }) as ServicoChamadas['pedir'],
      ouvir: () => () => undefined,
    }
    render(
      <ContextoSessao.Provider value={{ perfil: { id: EU } } as unknown as EstadoSessao}>
        <ComRecursos>
<ProvedorNotificacao>
          <MemoryRouter>
            <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
              <BotoesChamada conversa={{ conversa_id: 3, tipo: 'particular', titulo: 'Ana', foto_caminho: null }} />
            </ProvedorChamadas>
          </MemoryRouter>
        </ProvedorNotificacao>
</ComRecursos>
      </ContextoSessao.Provider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chamada de vídeo' }))
    expect(await screen.findByText('As chamadas atingiram o limite do mês. Fale com o administrador.')).toBeInTheDocument()
    expect(screen.queryByTestId('tela-chamada')).toBeNull()
  })

  // SESSAO-66 r1: aberto pela notificação do sistema (o service worker põe ?acao=)
  it('atender pela notificação: a chamada de GRUPO entra como grupo, com o nome e o vídeo do endereço', async () => {
    const { pedidos } = await montar('/inicio/chat?c=3&chamada=7&video=1&tc=canal&nome=Montagem%20%C2%B7%20Ana&acao=atender')
    const tela = await screen.findByTestId('tela-chamada')
    expect(tela).toHaveAttribute('data-tipo', 'canal')
    expect(tela).toHaveAttribute('data-titulo', 'Montagem · Ana')
    expect(tela).toHaveAttribute('data-camera', 'true') // vídeo=1 no endereço: entra com a câmera
    expect(pedidos).toContainEqual(expect.objectContaining({ acao: 'entrar', chamada_id: 7 }))
  })

  it('recusar pela notificação: só o pedido de recusar, sem abrir a tela', async () => {
    const { pedidos } = await montar('/inicio/chat?c=3&chamada=7&tc=particular&nome=Ana&acao=recusar')
    await waitFor(() => expect(pedidos).toContainEqual({ acao: 'recusar', chamada_id: 7 }))
    expect(screen.queryByTestId('tela-chamada')).toBeNull()
  })

  // ---------------------------------------------------------------------------
  // SESSAO-68 (o dono, 02/12)
  // ---------------------------------------------------------------------------
  it('SESSAO-68 · a chave "Chamadas" desligada: nenhum botão e nenhum ouvinte de toque', async () => {
    recursosDoTeste = { chamadas: false, gravacao: false, avisos: false }
    const ouviu = { n: 0 }
    await montar('/inicio/meu-painel', 'canal', { ouviu })
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Chamada de vídeo' })).toBeNull()
    expect(ouviu.n).toBe(0)
  })

  it('SESSAO-68 · grupo "só administradores" (pode_ligar falso): sem ligar, mas "Entrar" na que existe', async () => {
    const { emitir } = await montar('/inicio/meu-painel', 'canal', { regras: { pode_ligar: false, chamadas: 'admins' } })
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia' })
    expect(await screen.findByRole('button', { name: 'Entrar na chamada' })).toBeInTheDocument()
  })

  it('SESSAO-68 · grupo com chamadas desligadas: nem ligar nem "Entrar"', async () => {
    const { emitir } = await montar('/inicio/meu-painel', 'canal', { regras: { pode_ligar: false, chamadas: 'desligadas' } })
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia' })
    await act(async () => undefined)
    expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
  })

  it('SESSAO-68 · tablet do setor: toca a chamada do GRUPO (botões de 64 px), nunca a particular, e não tem botão de ligar', async () => {
    const r1 = await montar('/tablet', 'canal', { tablet: true })
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
    r1.emitir({ ...tocar, tipo_conversa: 'particular', nome_conversa: null })
    await act(async () => undefined)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    r1.emitir(tocar)
    await screen.findByRole('alertdialog')
    expect(screen.getByRole('button', { name: 'Atender com vídeo' }).className).toMatch(/size-16/)
  })

  it('SESSAO-68 · atender uma nova durante outra: a atual vai para a ESPERA (não encerra); alternar e encerrar a em espera', async () => {
    const { emitir, pedidos } = await montar()
    // a 1ª chamada: entrar (em andamento)
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia' })
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar na chamada' }))
    expect(await screen.findByTestId('tela-chamada')).toHaveAttribute('data-titulo', 'Montagem')
    // toca outra (particular)
    emitir({ ...tocar, chamada_id: 8, conversa_id: 4, tipo_conversa: 'particular', nome_conversa: null, de_nome: 'Bia' })
    const janela = await screen.findByRole('alertdialog')
    expect(janela).toHaveTextContent('Atender põe a chamada em que você está em espera.')
    fireEvent.click(screen.getByRole('button', { name: 'Atender com vídeo' }))
    await waitFor(() => expect(screen.getByTestId('tela-espera')).toHaveAttribute('data-titulo', 'Montagem'))
    expect(screen.getByTestId('tela-chamada')).toHaveAttribute('data-titulo', 'Bia')
    // a 1ª NÃO foi encerrada
    expect(pedidos).not.toContainEqual(expect.objectContaining({ acao: 'encerrar', chamada_id: 7 }))
    expect(pedidos).toContainEqual({ acao: 'entrar', chamada_id: 7, aparelho: APARELHO })
  })

  it('SESSAO-68 · no máximo UMA em espera: a terceira só recusa (o atender fica desligado, com o porquê)', async () => {
    const espiao: { estado: EstadoChamadas | null } = { estado: null }
    function Espiao() {
      const c = useChamadas()
      useEffect(() => {
        espiao.estado = c
      })
      return null
    }
    const { ui } = await montar()
    ui.unmount()
    let emitir: (s: SinalChamada) => void = () => undefined
    const pedidos: Array<{ acao: string; chamada_id?: number; motivo?: string }> = []
    let proximo = 20
    const servico: ServicoChamadas = {
      pedir: (async (p: { acao: string; chamada_id?: number }) => {
        pedidos.push(p)
        if (p.acao === 'entrar') {
          const id = p.chamada_id ?? proximo++
          return {
            credencial: 'x',
            servidor: 'ws://teste',
            chamada: { chamada_id: id, conversa_id: id, sala: `plt-chamada-${id}`, video: false, situacao: 'em_andamento', nova: false,
              iniciada_por: 'u-ana', criada_em: new Date().toISOString(), atendida_em: null, eu_id: EU, eu_nome: 'Eu' },
          }
        }
        return {}
      }) as ServicoChamadas['pedir'],
      ouvir: (_eu, f) => {
        emitir = f
        return () => undefined
      },
    }
    render(
      <ContextoSessao.Provider value={{ perfil: { id: EU } } as unknown as EstadoSessao}>
        <ComRecursos>
          <ProvedorNotificacao>
            <MemoryRouter>
              <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
                <Espiao />
              </ProvedorChamadas>
            </MemoryRouter>
          </ProvedorNotificacao>
        </ComRecursos>
      </ContextoSessao.Provider>,
    )
    const tocarDe = (id: number) => act(() => emitir({ ...tocar, chamada_id: id, conversa_id: id, tipo_conversa: 'particular', de_nome: `P${id}` }))
    for (const id of [11, 12]) {
      tocarDe(id)
      fireEvent.click(await screen.findByRole('button', { name: 'Atender com vídeo' }))
      await waitFor(() => expect(espiao.estado?.chamada?.chamadaId).toBe(id))
    }
    expect(espiao.estado?.emEspera?.chamadaId).toBe(11)
    tocarDe(13)
    await screen.findByRole('alertdialog')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Você já tem uma chamada em espera')
    expect(screen.getByRole('button', { name: 'Atender com vídeo' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Recusar' }))
    expect(pedidos).toContainEqual({ acao: 'recusar', chamada_id: 13 })
    // alternar: a em espera volta, a ativa vai para a espera (sem pedido nenhum)
    const antes = pedidos.length
    act(() => espiao.estado!.alternar())
    expect(espiao.estado?.chamada?.chamadaId).toBe(11)
    expect(espiao.estado?.emEspera?.chamadaId).toBe(12)
    expect(pedidos).toHaveLength(antes)
    // encerrar a em espera: pede o fim dela; a ativa continua
    act(() => espiao.estado!.encerrarEspera())
    expect(pedidos).toContainEqual({ acao: 'encerrar', chamada_id: 12, motivo: 'sair' })
    expect(espiao.estado?.emEspera).toBeNull()
    expect(espiao.estado?.chamada?.chamadaId).toBe(11)
    // o fim da em espera chega pelo canal: some com aviso
    tocarDe(14)
    fireEvent.click(await screen.findByRole('button', { name: 'Atender com vídeo' }))
    await waitFor(() => expect(espiao.estado?.emEspera?.chamadaId).toBe(11))
    act(() => emitir({ ...tocar, acao: 'encerrar', chamada_id: 11, conversa_id: 11, situacao: 'encerrada' }))
    expect(espiao.estado?.emEspera).toBeNull()
    expect(await screen.findByText('A chamada em espera terminou.')).toBeInTheDocument()
  })
})
