import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { CHAVE_RECURSOS_CHAT } from '@/chat/recursos'
import { ConfigChat } from './ConfigChat'

/**
 * SESSAO-68 · Configurações → Chat: "Quem pode criar grupos" começa em todas
 * as pessoas; as três chaves (Chamadas, Gravação, Avisos com o sistema
 * fechado) nascem DESLIGADAS; ligar passa pela função do servidor (frase
 * humana quando a conta não existe); a gravação só liga com as chamadas.
 */
const estado = vi.hoisted(() => ({
  rpcs: [] as { fn: string; args: unknown }[],
  invocacoes: [] as { nome: string; corpo: unknown }[],
  recursos: { chamadas: false, gravacao: false, avisos: false },
  pushOk: false,
  admin: true,
}))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    async rpc(fn: string, args: Record<string, unknown>) {
      estado.rpcs.push({ fn, args })
      if (fn === 'plt_fn_chat_config')
        return {
          data: { criar_grupos: 'todos', pode_criar_grupo: true, sou_admin: estado.admin, recursos: estado.recursos },
          error: null,
        }
      if (fn === 'plt_fn_chat_recurso_desligar') {
        estado.recursos = { ...estado.recursos, [args.p_recurso as string]: false }
        return { data: estado.recursos, error: null }
      }
      return { data: null, error: { message: `não simulada: ${fn}` } }
    },
    functions: {
      async invoke(nome: string, { body }: { body: unknown }) {
        estado.invocacoes.push({ nome, corpo: body })
        if (!estado.pushOk) {
          return {
            data: null,
            error: {
              context: new Response(
                JSON.stringify({ erro: 'As chaves dos avisos com o sistema fechado ainda não foram criadas. Veja o passo a passo com quem cuida do sistema.' }),
                { status: 503 },
              ),
            },
          }
        }
        estado.recursos = { ...estado.recursos, avisos: true }
        return { data: { recursos: estado.recursos }, error: null }
      },
    },
  },
}))
const ligarChamadas = vi.hoisted(() => vi.fn())
vi.mock('@/chat/chamadas/conferirChave', () => ({ ligarChamadas }))

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ProvedorNotificacao>
          <ConfigChat />
        </ProvedorNotificacao>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return qc
}

beforeEach(() => {
  estado.rpcs.length = 0
  estado.invocacoes.length = 0
  estado.recursos = { chamadas: false, gravacao: false, avisos: false }
  estado.pushOk = false
  estado.admin = true
  ligarChamadas.mockReset()
})

describe('Configurações → Chat (SESSAO-68)', () => {
  it('abre numa leitura; "Todas as pessoas" é o padrão; as três chaves desligadas; a gravação espera as chamadas', async () => {
    const qc = montar()
    expect(await screen.findByRole('radio', { name: /Todas as pessoas/ })).toBeChecked()
    expect(screen.getByText(/Padrão: qualquer pessoa/)).toBeInTheDocument()
    for (const nome of ['Chamadas de voz e vídeo', 'Gravação das chamadas', 'Avisos com o sistema fechado']) {
      expect(screen.getByRole('switch', { name: new RegExp(nome) })).toHaveAttribute('aria-checked', 'false')
    }
    expect(screen.getAllByText('Desligada')).toHaveLength(3)
    expect(screen.getByRole('switch', { name: new RegExp("Gravação das chamadas") })).toBeDisabled()
    expect(screen.getByText('Ligue as chamadas antes da gravação.')).toBeInTheDocument()
    expect(estado.rpcs.map((r) => r.fn)).toEqual(['plt_fn_chat_config'])
    // o cache do app fica igual ao banco (os botões de ligar somem em todo lugar)
    expect(qc.getQueryData(CHAVE_RECURSOS_CHAT)).toEqual({ chamadas: false, gravacao: false, avisos: false })
  })

  it('ligar os avisos sem as chaves criadas: frase humana, continua desligada', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('switch', { name: new RegExp("Avisos com o sistema fechado") }))
    expect(await screen.findByText(/ainda não foram criadas/)).toBeInTheDocument()
    expect(estado.invocacoes).toEqual([{ nome: 'chat-push', corpo: { acao: 'conferir' } }])
    expect(screen.getByRole('switch', { name: new RegExp("Avisos com o sistema fechado") })).toHaveAttribute('aria-checked', 'false')
  })

  it('a função confere e liga: a chave aparece ligada; desligar é direto pelo banco', async () => {
    const u = userEvent.setup()
    estado.pushOk = true
    const qc = montar()
    await u.click(await screen.findByRole('switch', { name: new RegExp("Avisos com o sistema fechado") }))
    await waitFor(() => expect(screen.getByRole('switch', { name: new RegExp("Avisos com o sistema fechado") })).toHaveAttribute('aria-checked', 'true'))
    expect(qc.getQueryData(CHAVE_RECURSOS_CHAT)).toMatchObject({ avisos: true })
    await u.click(screen.getByRole('switch', { name: new RegExp("Avisos com o sistema fechado") }))
    await waitFor(() => expect(screen.getByRole('switch', { name: new RegExp("Avisos com o sistema fechado") })).toHaveAttribute('aria-checked', 'false'))
    expect(estado.rpcs.at(-1)).toEqual({ fn: 'plt_fn_chat_recurso_desligar', args: { p_recurso: 'avisos' } })
  })

  it('ligar as chamadas passa pela conferência das chamadas (carregada só no clique)', async () => {
    const u = userEvent.setup()
    ligarChamadas.mockResolvedValue({ chamadas: true, gravacao: false, avisos: false })
    montar()
    await u.click(await screen.findByRole('switch', { name: new RegExp("Chamadas de voz e vídeo") }))
    await waitFor(() => expect(ligarChamadas).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByRole('switch', { name: new RegExp("Gravação das chamadas") })).not.toBeDisabled())
  })

  it('quem não é administrador vê o estado, sem os botões', async () => {
    estado.admin = false
    montar()
    const secao = (await screen.findByRole('heading', { name: 'Chamadas e avisos' })).closest('section')!
    expect(within(secao).queryAllByRole('switch')).toHaveLength(0)
    expect(within(secao).getByText('Só o administrador liga ou desliga estas chaves.')).toBeInTheDocument()
  })
})
