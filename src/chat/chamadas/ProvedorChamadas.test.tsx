import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { ProvedorChamadas } from './ProvedorChamadas'
import { BotoesChamada } from './BotoesChamada'
import { useChamadas } from './contexto'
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
  return <div data-testid="tela-chamada" data-tipo={c?.chamada?.tipoConversa} data-titulo={c?.chamada?.titulo} data-camera={String(c?.chamada?.comCamera)} />
}

const EU = 'u-eu'

function montar(rota = '/inicio/meu-painel', tipoConversa = 'canal') {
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
      return () => undefined
    },
  }
  const sessao = { perfil: { id: EU, nome: 'Eu', papel: 'operador' } } as unknown as EstadoSessao
  const ui = render(
    <ContextoSessao.Provider value={sessao}>
      <ProvedorNotificacao>
        <MemoryRouter initialEntries={[rota]}>
          <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
            <BotoesChamada conversa={{ conversa_id: 3, tipo: tipoConversa, titulo: 'Montagem', foto_caminho: null }} />
            <div data-testid="avisos-gerais">
              <BotoesChamada conversa={{ conversa_id: 1, tipo: 'avisos', titulo: 'Avisos gerais', foto_caminho: null }} />
            </div>
          </ProvedorChamadas>
        </MemoryRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>,
  )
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
  it('os botões aparecem no grupo e NÃO nos avisos', () => {
    montar()
    expect(screen.getByRole('button', { name: 'Ligar (chamada de voz)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chamada de vídeo' })).toBeInTheDocument()
    expect(screen.getByTestId('avisos-gerais')).toBeEmptyDOMElement()
  })

  it('no Modo TV não há chamadas (os botões somem)', () => {
    montar('/dashboards/modo-tv')
    expect(screen.queryByRole('button', { name: 'Chamada de vídeo' })).toBeNull()
  })

  it('o canal pessoal toca: a janela aparece; atender pede "entrar" com o aparelho desta aba', async () => {
    const { pedidos, emitir } = montar()
    emitir(tocar)
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Ana Souza')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Chamada de vídeo · Montagem')
    fireEvent.click(screen.getByRole('button', { name: 'Atender com vídeo' }))
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
    expect(await screen.findByTestId('tela-chamada')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('atendida em OUTRA aba da mesma pessoa: o toque para aqui, com aviso', async () => {
    const { emitir } = montar()
    emitir(tocar)
    await screen.findByRole('alertdialog')
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: EU, aparelho: 'outra-aba' })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(await screen.findByText('Chamada atendida em outro aparelho.')).toBeInTheDocument()
  })

  it('outra pessoa atendeu no grupo: o MEU toque continua', async () => {
    const { emitir } = montar()
    emitir(tocar)
    await screen.findByRole('alertdialog')
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia', aparelho: 'x' })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('recusar pede "recusar" e fecha; o fim da chamada fecha a janela com "chamada perdida"', async () => {
    const r1 = montar()
    r1.emitir(tocar)
    fireEvent.click(await screen.findByRole('button', { name: 'Recusar' }))
    expect(r1.pedidos).toEqual([{ acao: 'recusar', chamada_id: 7 }])
    expect(screen.queryByRole('alertdialog')).toBeNull()
    r1.ui.unmount()

    const r2 = montar()
    r2.emitir(tocar)
    await screen.findByRole('alertdialog')
    r2.emitir({ ...tocar, acao: 'encerrar', situacao: 'cancelada' })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(await screen.findByText('Chamada perdida de Ana Souza.')).toBeInTheDocument()
  })

  it('chamada viva anunciada: o grupo mostra "Entrar na chamada"; e some quando acaba', async () => {
    const { emitir, pedidos } = montar()
    emitir({ ...tocar, acao: 'atendida', situacao: 'em_andamento', por: 'u-bia' })
    const entrar = await screen.findByRole('button', { name: 'Entrar na chamada' })
    fireEvent.click(entrar)
    await waitFor(() => expect(pedidos).toEqual([{ acao: 'entrar', chamada_id: 7, aparelho: APARELHO }]))
    emitir({ ...tocar, acao: 'encerrar', situacao: 'encerrada' })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Entrar na chamada' })).toBeNull())
  })

  it('revisão r1 · grupo tocando + "Entrar na chamada" no cabeçalho: a janela some, o toque para e vai UM pedido só', async () => {
    const { emitir, pedidos } = montar()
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
    const { emitir, pedidos } = montar('/inicio/meu-painel', 'particular')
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
      const { pedidos } = montar()
      fireEvent.click(screen.getByRole('button', { name: 'Ligar (chamada de voz)' }))
      await waitFor(() => expect(pedidos).toEqual([{ acao: 'iniciar', conversa_id: 3, video: false, aparelho: APARELHO }]))
      await act(async () => {
        await vi.advanceTimersByTimeAsync(45_100)
      })
      expect(pedidos).toContainEqual({ acao: 'encerrar', chamada_id: 7, motivo: 'sem_resposta' })
      expect(screen.queryByTestId('tela-chamada')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('SESSAO-67 (auditoria): quem não pode escrever no grupo não vê "ligar" (o banco recusaria)', () => {
    const { ui } = montar()
    ui.unmount()
    render(
      <ContextoSessao.Provider value={{ perfil: { id: EU } } as unknown as EstadoSessao}>
        <ProvedorNotificacao>
          <MemoryRouter>
            <ProvedorChamadas servico={{ pedir: (async () => ({})) as unknown as ServicoChamadas['pedir'], ouvir: () => () => undefined }} telaChamada={TelaFalsa}>
              <BotoesChamada podeComecar={false} conversa={{ conversa_id: 3, tipo: 'canal', titulo: 'Montagem', foto_caminho: null }} />
            </ProvedorChamadas>
          </MemoryRouter>
        </ProvedorNotificacao>
      </ContextoSessao.Provider>,
    )
    expect(screen.queryByRole('button', { name: 'Ligar (chamada de voz)' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Chamada de vídeo' })).toBeNull()
  })

  it('a função recusou (ex.: limite do mês): a mensagem humana aparece e nada fica aberto', async () => {
    const { ui } = montar()
    ui.unmount()
    const servico: ServicoChamadas = {
      pedir: (async () => {
        throw new Error('As chamadas atingiram o limite do mês. Fale com o administrador.')
      }) as ServicoChamadas['pedir'],
      ouvir: () => () => undefined,
    }
    render(
      <ContextoSessao.Provider value={{ perfil: { id: EU } } as unknown as EstadoSessao}>
        <ProvedorNotificacao>
          <MemoryRouter>
            <ProvedorChamadas servico={servico} telaChamada={TelaFalsa}>
              <BotoesChamada conversa={{ conversa_id: 3, tipo: 'particular', titulo: 'Ana', foto_caminho: null }} />
            </ProvedorChamadas>
          </MemoryRouter>
        </ProvedorNotificacao>
      </ContextoSessao.Provider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chamada de vídeo' }))
    expect(await screen.findByText('As chamadas atingiram o limite do mês. Fale com o administrador.')).toBeInTheDocument()
    expect(screen.queryByTestId('tela-chamada')).toBeNull()
  })

  // SESSAO-66 r1: aberto pela notificação do sistema (o service worker põe ?acao=)
  it('atender pela notificação: a chamada de GRUPO entra como grupo, com o nome e o vídeo do endereço', async () => {
    const { pedidos } = montar('/inicio/chat?c=3&chamada=7&video=1&tc=canal&nome=Montagem%20%C2%B7%20Ana&acao=atender')
    const tela = await screen.findByTestId('tela-chamada')
    expect(tela).toHaveAttribute('data-tipo', 'canal')
    expect(tela).toHaveAttribute('data-titulo', 'Montagem · Ana')
    expect(tela).toHaveAttribute('data-camera', 'true') // vídeo=1 no endereço: entra com a câmera
    expect(pedidos).toContainEqual(expect.objectContaining({ acao: 'entrar', chamada_id: 7 }))
  })

  it('recusar pela notificação: só o pedido de recusar, sem abrir a tela', async () => {
    const { pedidos } = montar('/inicio/chat?c=3&chamada=7&tc=particular&nome=Ana&acao=recusar')
    await waitFor(() => expect(pedidos).toContainEqual({ acao: 'recusar', chamada_id: 7 }))
    expect(screen.queryByTestId('tela-chamada')).toBeNull()
  })
})
