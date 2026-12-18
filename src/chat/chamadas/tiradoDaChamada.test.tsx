import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import { CHAVE_RECURSOS_CHAT } from '../recursos'
import { acertarRelogio } from '../canais'
import { ProvedorChamadas } from './ProvedorChamadas'
import { BotoesChamada } from './BotoesChamada'
import { useChamadas } from './contexto'
import type { ServicoChamadas } from './servico'
import type { LinhaHistorico, SinalChamada } from './tipos'

/**
 * SESSAO-72b (Frente 3, caso 4) — TIRADO DA CHAMADA por quem administra o
 * grupo, na junção com a 85: a câmera e o microfone (pedidos no clique pela
 * captura da 85) apagam NA HORA, e a janela "está ligando" não volta pela
 * reprise do canal — nem se o banco ainda disser "tocando para mim".
 * O motor de verdade; só o servidor, o canal e o navegador são simulados.
 */
vi.mock('./som', () => ({ tocar: () => () => undefined }))

const EU = 'u-joao'
const ANA = 'u-ana'

const navegador = { faixas: [] as Array<{ kind: string; parada: boolean; stop: () => void }> }
beforeAll(async () => {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: async (c: MediaStreamConstraints) => {
        const lista = [...(c.audio ? ['audio'] : []), ...(c.video ? ['video'] : [])].map((kind) => {
          const f = { kind, parada: false, stop: () => void (f.parada = true) }
          navegador.faixas.push(f)
          return f
        })
        return { getTracks: () => lista, getAudioTracks: () => lista.filter((x) => x.kind === 'audio') }
      },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
  })
  await import('./JanelaRecebendo')
  await import('./ProvedorLigado')
})

function ComRecursos({ children }: { children: ReactNode }) {
  const [cliente] = useState(() => new QueryClient())
  cliente.setQueryData(CHAVE_RECURSOS_CHAT, { chamadas: true, gravacao: false, avisos: false })
  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
}

/** A tela da chamada simulada: o "tirar da chamada" chega como a sala de verdade avisa (aoFalhar). */
function TelaQueEhTirada() {
  const ch = useChamadas()
  if (!ch?.chamada?.conexao) return null
  return (
    <button type="button" onClick={() => ch.falhou('Um administrador do grupo tirou você da chamada. Você continua na conversa.')}>
      ser tirado
    </button>
  )
}

const sinal = (chamada_id: number, acao: SinalChamada['acao'], situacao: SinalChamada['situacao'], extra: Partial<SinalChamada> = {}): SinalChamada => ({
  conversa_id: 9,
  video: true,
  de_id: ANA,
  de_nome: 'Ana',
  de_foto: null,
  tipo_conversa: 'canal',
  nome_conversa: 'Montagem',
  chamada_id,
  acao,
  situacao,
  ...extra,
})

describe('72b · tirado da chamada', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    navegador.faixas.length = 0
    acertarRelogio(Date.now())
  })
  afterEach(() => vi.useRealTimers())

  it('a câmera e o microfone apagam na hora; a reprise do canal não toca a janela de novo (nem com o banco dizendo "tocando")', async () => {
    let emitir: (s: SinalChamada) => void = () => undefined
    const conferencias = { n: 0 }
    const servico: ServicoChamadas = {
      pedir: (async (p: { acao: string }) =>
        p.acao === 'entrar'
          ? {
              chamada: { chamada_id: 20, video: true, situacao: 'em_andamento', iniciada_por: ANA, atendida_em: new Date().toISOString() },
              servidor: 'ws://x',
              credencial: 'y',
            }
          : {}) as unknown as ServicoChamadas['pedir'],
      ouvir: (_eu, f) => {
        emitir = f
        return () => undefined
      },
      // o pior caso: o banco ainda diz que a ligação está tocando para mim
      ultimaChamada: async (): Promise<LinhaHistorico> => {
        conferencias.n++
        return {
          chamada_id: 20,
          conversa_id: 9,
          video: true,
          situacao: 'tocando',
          iniciada_por: ANA,
          iniciada_nome: 'Ana',
          criada_em: new Date(Date.now() - 5_000).toISOString(),
          atendida_em: null,
          encerrada_em: null,
          duracao_s: null,
          minha_resposta: 'tocando',
        }
      },
    }
    const sessao = { perfil: { id: EU, nome: 'João Lucas', nivel: 'operador', permissoes: [], conta_tablet: false } } as unknown as EstadoSessao
    render(
      <ContextoSessao.Provider value={sessao}>
        <ComRecursos>
          <ProvedorNotificacao>
            <MemoryRouter initialEntries={['/inicio/meu-painel']}>
              <ProvedorChamadas servico={servico} telaChamada={TelaQueEhTirada}>
                <BotoesChamada conversa={{ conversa_id: 9, tipo: 'canal', titulo: 'Montagem', foto_caminho: null, pode_ligar: true }} />
              </ProvedorChamadas>
            </MemoryRouter>
          </ProvedorNotificacao>
        </ComRecursos>
      </ContextoSessao.Provider>,
    )
    await act(async () => {
      await vi.dynamicImportSettled()
    })
    await act(() => emitir(sinal(20, 'tocar', 'tocando')))
    fireEvent.click(await screen.findByRole('button', { name: 'Atender com vídeo' }))
    const tirar = await screen.findByRole('button', { name: 'ser tirado' })
    expect(navegador.faixas.map((f) => f.kind).sort()).toEqual(['audio', 'video'])
    expect(navegador.faixas.some((f) => !f.parada)).toBe(true)

    fireEvent.click(tirar)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10)
    })
    expect(navegador.faixas.every((f) => f.parada)).toBe(true) // nenhuma luz de câmera acesa
    expect(screen.getAllByText(/tirou você da chamada/).length).toBeGreaterThan(0)

    // a internet cai e volta: a reprise traz o "tocar" desta ligação
    await act(() => {
      emitir(sinal(20, 'tocar', 'tocando', { reprise: true }))
      emitir(sinal(20, 'atendida', 'em_andamento', { por: EU, reprise: true }))
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_500)
      await vi.dynamicImportSettled()
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    // e mesmo ao vivo (repetido), a janela desta ligação não volta nesta aba
    await act(() => emitir(sinal(20, 'tocar', 'tocando')))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})
