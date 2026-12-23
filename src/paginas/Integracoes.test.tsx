import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { CHAVE_RECURSOS_CHAT } from '@/chat/recursos'
import { iniciarApiNovaFabrica } from '@/admin/api'
import type { EstadoIntegracoes } from '@/integracoes/api'
import { Integracoes } from './Integracoes'
import { blocosVisiveis } from '@/integracoes/blocos'

/**
 * SESSAO-87 · Configurações › Integrações — tudo o que se liga e desliga num lugar só.
 * - abre com UMA leitura de dados (mais a conferência da Interleads, que não trava);
 * - cada linha segue a permissão de hoje (o bloco sem linha some);
 * - cada chave PERGUNTA antes e chama a mesma porta de hoje;
 * - o que veio de Configurações › Chat, › Interleads e da API nova do Tiny continua valendo.
 */
const TUDO: EstadoIntegracoes = {
  tiny_estoque: { ligado_desde: '2026-09-30T12:00:00Z', na_fila: 3, parados: 6, ultima_leitura_em: null },
  reposicao: { ligada: false },
  tiny_entrega: { ligado_desde: '2026-10-19T12:00:00Z', ultimo_ok_em: null, pausado: false, esperando: 0, parados: 0 },
  tiny_consulta: { ligada: true, ultima: null },
  tiny_acesso: { ligado: true, renovado_em: '2026-12-17T10:00:00Z' },
  interleads: { respostas_ligadas: false, ligado_em: null },
  vespera: { situacao: 'teste', respostas_ligadas: true },
  chat: { criar_grupos: 'todos', recursos: { chamadas: false, gravacao: false, avisos: false } },
  gravacao: { email_padrao: 'gravacoes@exemplo.teste', dominio_empresa: 'exemplo.teste', permitir_externo: false, atualizado_em: null },
  outros: { avisos: 7, avisos_ligados: 7, chaves_ativas: 0 },
  espaco: {},
}

const estado = vi.hoisted(() => ({
  rpcs: [] as { fn: string; args: unknown }[],
  invocacoes: [] as { nome: string; corpo: unknown }[],
  dados: null as unknown,
  pushOk: false,
  interleads: { chave: true, chave_ok: true, chave_problema: null as string | null, respostas_ligadas: false, ligado_em: null as string | null },
  permissoes: [] as string[],
  nivel: 'admin',
}))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    async rpc(fn: string, args: Record<string, unknown>) {
      estado.rpcs.push({ fn, args })
      if (fn === 'plt_fn_integracoes_abrir') return { data: estado.dados, error: null }
      if (fn === 'plt_fn_chat_recurso_desligar') return { data: { chamadas: false, gravacao: false, avisos: false }, error: null }
      if (fn === 'plt_fn_estoque_reposicao_ligar') return { data: null, error: null }
      return { data: null, error: { message: `não simulada: ${fn}` } }
    },
    functions: {
      async invoke(nome: string, { body }: { body: Record<string, unknown> }) {
        estado.invocacoes.push({ nome, corpo: body })
        if (nome === 'interleads') {
          if (body.acao === 'ligar_respostas') estado.interleads = { ...estado.interleads, respostas_ligadas: true, ligado_em: '2026-12-10T13:00:00Z' }
          return { data: estado.interleads, error: null }
        }
        if (nome === 'chat-push' && !estado.pushOk) {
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
        return { data: { recursos: { chamadas: false, gravacao: false, avisos: true } }, error: null }
      },
    },
  },
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nivel: estado.nivel, permissoes: estado.permissoes, modo: null }, vinculos: [] }),
}))
vi.mock('@/lib/aoVivo', () => ({ useAoVivo: vi.fn() }))
const ligarChamadas = vi.hoisted(() => vi.fn())
vi.mock('@/chat/chamadas/conferirChave', () => ({ ligarChamadas }))
vi.mock('@/admin/api', async (original) => {
  const real = await original<typeof import('@/admin/api')>()
  return {
    ...real,
    iniciarApiNovaFabrica: vi.fn(async () => {
      throw new Error('Faltam os segredos do aplicativo do Tiny da fábrica no painel da Supabase.')
    }),
  }
})

const ADMIN = [
  'configuracoes.estoque.gerir', 'configuracoes.caminhoes.gerir', 'configuracoes.interleads.ver', 'configuracoes.interleads.ligar',
  'configuracoes.mensagens_entrega.gerir', 'configuracoes.chat.gerir', 'configuracoes.api.gerir', 'configuracoes.espaco.ver',
]

function montar(endereco = '/configuracoes/integracoes', dados: Partial<EstadoIntegracoes> = {}) {
  estado.dados = { ...TUDO, ...dados }
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[endereco]}>
        <ProvedorNotificacao>
          <Integracoes />
        </ProvedorNotificacao>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return qc
}

const portas = () => estado.rpcs.map((r) => r.fn)

beforeEach(() => {
  estado.rpcs.length = 0
  estado.invocacoes.length = 0
  estado.pushOk = false
  estado.interleads = { chave: true, chave_ok: true, chave_problema: null, respostas_ligadas: false, ligado_em: null }
  estado.permissoes = [...ADMIN]
  estado.nivel = 'admin'
  ligarChamadas.mockReset()
  window.HTMLElement.prototype.scrollIntoView = vi.fn()
})

describe('Integrações — a abertura', () => {
  it('UMA leitura de dados; a Interleads é conferida à parte e não trava a tela', async () => {
    montar()
    expect(await screen.findByRole('heading', { name: 'Tiny' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'WhatsApp (Interleads)' })).toBeInTheDocument()
    expect(portas()).toEqual(['plt_fn_integracoes_abrir'])
    await waitFor(() => expect(estado.invocacoes).toEqual([{ nome: 'interleads', corpo: { acao: 'estado' } }]))
    // as listas e a medida ficam no clique
    expect(screen.queryByText('Chaves de API')).toBeNull()
    expect(screen.getByRole('button', { name: 'Medir o espaço' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('o bloco sem linha some (a pessoa vê só as linhas que pode)', () => {
    expect(blocosVisiveis({ ...TUDO, tiny_estoque: null, tiny_entrega: null, tiny_consulta: null, tiny_acesso: null, espaco: null })).toEqual([
      'whatsapp', 'sozinho', 'chat', 'outros',
    ])
    const soEntrega = Object.fromEntries(Object.keys(TUDO).map((k) => [k, null])) as unknown as EstadoIntegracoes
    expect(blocosVisiveis({ ...soEntrega, tiny_entrega: TUDO.tiny_entrega })).toEqual(['tiny'])
  })

  it('quem cuida dos caminhões vê a entrega no Tiny sem a chave (ligar e desligar são do dono)', async () => {
    estado.permissoes = ['configuracoes.caminhoes.gerir']
    const nada = Object.fromEntries(Object.keys(TUDO).map((k) => [k, null]))
    montar('/configuracoes/integracoes', { ...nada, tiny_entrega: TUDO.tiny_entrega })
    expect(await screen.findByText('Entregue vai ao Tiny')).toBeInTheDocument()
    expect(screen.queryAllByRole('switch')).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: 'Chat e chamadas' })).toBeNull()
  })

  it('o Admin não vê as duas do dono no Tiny; o dono liga e desliga a entrega', async () => {
    montar('/configuracoes/integracoes', { tiny_consulta: null, tiny_acesso: null })
    await screen.findByText('Saldo do estoque')
    expect(screen.queryByText('Consulta de hora em hora')).toBeNull()
    expect(screen.queryByText('Acesso da fábrica no Tiny')).toBeNull()
    expect(screen.queryByRole('switch', { name: /Entregue vai ao Tiny/ })).toBeNull()
  })
})

describe('Integrações — cada chave pergunta antes', () => {
  it('a reposição automática: abre a pergunta com o texto de hoje; voltar não muda nada', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('switch', { name: /Reposição automática/ }))
    const janela = await screen.findByRole('dialog')
    expect(within(janela).getByText(/TODO produto do Top X com mínimo vai pedir reposição/)).toBeInTheDocument()
    await u.click(within(janela).getByRole('button', { name: 'Voltar' }))
    expect(portas()).toEqual(['plt_fn_integracoes_abrir'])
    await u.click(screen.getByRole('switch', { name: /Reposição automática/ }))
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sim, ligar' }))
    await waitFor(() => expect(portas()).toContain('plt_fn_estoque_reposicao_ligar'))
  })
})

describe('Integrações — chat e chamadas (era Configurações › Chat, SESSAO-68)', () => {
  it('as três chaves desligadas; a gravação espera as chamadas; o guardado do app fica igual ao banco', async () => {
    const qc = montar()
    for (const nome of ['Chamadas de voz e vídeo', 'Gravação das chamadas', 'Avisos com o sistema fechado']) {
      expect(await screen.findByRole('switch', { name: new RegExp(nome) })).toHaveAttribute('aria-checked', 'false')
    }
    expect(screen.getByRole('switch', { name: /Gravação das chamadas/ })).toBeDisabled()
    expect(screen.getByText('Ligue as chamadas antes da gravação.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Todas as pessoas/ })).toBeChecked()
    expect(qc.getQueryData(CHAVE_RECURSOS_CHAT)).toEqual({ chamadas: false, gravacao: false, avisos: false })
  })

  it('ligar os avisos sem as chaves criadas: pergunta, confere e diz a frase humana', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('switch', { name: /Avisos com o sistema fechado/ }))
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Ligar' }))
    expect(await screen.findByText(/ainda não foram criadas/)).toBeInTheDocument()
    expect(estado.invocacoes).toContainEqual({ nome: 'chat-push', corpo: { acao: 'conferir' } })
  })

  it('ligar as chamadas passa pela conferência das chamadas (carregada só no clique)', async () => {
    const u = userEvent.setup()
    ligarChamadas.mockResolvedValue({ chamadas: true, gravacao: false, avisos: false })
    montar()
    await u.click(await screen.findByRole('switch', { name: /Chamadas de voz e vídeo/ }))
    expect(ligarChamadas).not.toHaveBeenCalled()
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Ligar' }))
    await waitFor(() => expect(ligarChamadas).toHaveBeenCalledTimes(1))
  })
})

describe('Integrações — WhatsApp (era Configurações › Interleads, SESSAO-77)', () => {
  it.each([
    [{ chave: true, chave_ok: true, chave_problema: null }, 'Cadastrada e funcionando'],
    [{ chave: false, chave_ok: false, chave_problema: 'sem_chave' }, 'Falta cadastrar a chave no Supabase'],
    [{ chave: true, chave_ok: false, chave_problema: 'chave_recusada' }, 'A Interleads recusou a chave'],
    [{ chave: true, chave_ok: false, chave_problema: 'fora_do_ar' }, 'Cadastrada, mas a Interleads não respondeu agora'],
  ])('o estado da chave (%#); ligar as respostas pede a chave funcionando', async (chave, texto) => {
    estado.interleads = { ...estado.interleads, ...chave }
    montar()
    expect(await screen.findByText(texto)).toBeInTheDocument()
    const ligar = screen.getByRole('switch', { name: /Respostas dos clientes/ })
    if (chave.chave_ok) expect(ligar).toBeEnabled()
    else expect(ligar).toBeDisabled()
  })

  it('ligar as respostas só depois de confirmar', async () => {
    const u = userEvent.setup()
    montar()
    await screen.findByText('Cadastrada e funcionando')
    await u.click(screen.getByRole('switch', { name: /Respostas dos clientes/ }))
    const janela = await screen.findByRole('dialog')
    expect(estado.invocacoes.filter((i) => (i.corpo as { acao: string }).acao === 'ligar_respostas')).toHaveLength(0)
    await u.click(within(janela).getByRole('button', { name: 'Ligar respostas' }))
    await waitFor(() => expect(estado.invocacoes.at(-1)).toEqual({ nome: 'interleads', corpo: { acao: 'ligar_respostas' } }))
    expect(await screen.findByText(/Ligadas desde 10\/12/)).toBeInTheDocument()
  })

  it('sem a permissão de ligar: o estado, sem a chave', async () => {
    estado.permissoes = ADMIN.filter((p) => p !== 'configuracoes.interleads.ligar')
    montar()
    expect(await screen.findByText('Respostas dos clientes')).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: /Respostas dos clientes/ })).toBeNull()
  })
})

describe('Integrações — o Tiny do dono (era API e integrações, SESSAO-33)', () => {
  it('autorizar o acesso da fábrica pergunta antes e volta para Integrações', async () => {
    const u = userEvent.setup()
    estado.nivel = 'super_admin'
    montar()
    await u.click(await screen.findByRole('button', { name: 'Autorizar de novo' }))
    expect(iniciarApiNovaFabrica).not.toHaveBeenCalled()
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Ir para o Tiny' }))
    await waitFor(() => expect(iniciarApiNovaFabrica).toHaveBeenCalledWith(`${window.location.origin}/configuracoes/integracoes`))
    expect(await screen.findByText('Não deu para autorizar o acesso da fábrica')).toBeInTheDocument()
  })

  it('a volta do Tiny com erro: o motivo em língua de gente, sem o código', async () => {
    montar('/configuracoes/integracoes?aba=tiny&tiny_fabrica=erro&motivo=tiny_recusou')
    expect(await screen.findByText('O acesso da fábrica no Tiny não foi autorizado')).toBeInTheDocument()
    expect(screen.getAllByText(/O Tiny não aceitou a autorização/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/tiny_recusou/)).toBeNull()
  })
})
