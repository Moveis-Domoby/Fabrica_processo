import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ProvedorChat } from './ProvedorChat'
import { BalaoChat } from './BalaoChat'

/**
 * O critério de aceite da aba Network, provado em teste (SESSAO-26 → Chat 2.0,
 * SESSAO-60): o Supabase é simulado e CONTA as leituras e os canais.
 *  - balão fechado: o canal da pessoa (+ a presença) e 1 leitura (a 1ª página
 *    da lista: as fixadas + 7 — o dono, 02/12), e a leitura só depois de o canal ouvir;
 *  - sinal do websocket muda o badge sem reler nada;
 *  - abrir uma conversa: o canal dela (+ o dos efêmeros) e 1 leitura (10 — o dono, 02/12);
 *  - mensagem, reação e "lida" chegam pelo websocket, sem reler;
 *  - enviar é idempotente: caiu a rede → "Não enviada — tocar para reenviar"
 *    com o MESMO id do aparelho; a bolha não duplica;
 *  - fechar a conversa desinscreve.
 */
interface CanalFalso {
  topico: string
  privado: boolean
  removido: boolean
  ouvir: ((m: { event: string; payload: unknown }) => void) | null
  status: ((s: string) => void) | null
  enviados: { event: string; payload: unknown }[]
  api: { topic: string }
}

const estado = vi.hoisted(() => ({
  chamadas: [] as { fn: string; args: Record<string, unknown> }[],
  canais: [] as CanalFalso[],
  falharEnvio: 0,
}))

const LEITURAS = ['plt_fn_chat_conversas_v2', 'plt_fn_chat_mensagens_v2', 'plt_fn_chat_membros']
const leituras = () => estado.chamadas.filter((c) => LEITURAS.includes(c.fn))
const posts = (fn: string) => estado.chamadas.filter((c) => c.fn === fn)
const canal = (topico: string) => estado.canais.find((c) => c.topico === topico && !c.removido)

const base = {
  foto_caminho: null,
  outro_id: null,
  outro_ativo: null,
  papel: 'membro',
  administra: false,
  membros: 30,
  ultima_autor_id: 'u2',
  ultima_autor_nome: 'Ana Souza',
  ultima_tipo: 'texto',
  ultima_previa_dados: null,
  ultima_apagada: false,
  mencoes_nao_lidas: 0,
  fixada_em: null,
  arquivada: false,
  silenciada_ate: null,
  marcada_nao_lida: false,
  total_nao_lidas: 3,
  arquivadas: 1,
}
const CONVERSAS = [
  {
    ...base,
    conversa_id: 3,
    tipo: 'particular',
    titulo: 'Bruno Lima',
    outro_id: 'u3',
    outro_ativo: true,
    pode_escrever: true,
    membros: 2,
    fixada_em: '2026-09-20T10:00:00Z',
    atividade_em: '2026-09-26T09:00:00Z',
    ultima_id: 30,
    ultima_previa: '',
    ultima_tipo: 'audio',
    ultima_previa_dados: { duracao_s: 42 },
    ultima_autor_id: 'u3',
    ultima_autor_nome: 'Bruno Lima',
    ultima_lida_id: 30,
    nao_lidas: 0,
  },
  {
    ...base,
    conversa_id: 1,
    tipo: 'avisos',
    titulo: 'Avisos gerais',
    pode_escrever: false,
    atividade_em: '2026-09-27T12:00:00Z',
    ultima_id: 12,
    ultima_previa: 'Amanhã abre às 7h',
    ultima_lida_id: 10,
    nao_lidas: 2,
  },
  {
    ...base,
    conversa_id: 2,
    tipo: 'canal',
    titulo: 'Montagem',
    membros: 4,
    pode_escrever: true,
    atividade_em: '2026-09-27T11:00:00Z',
    ultima_id: 20,
    ultima_previa: 'Bom dia',
    ultima_lida_id: 19,
    nao_lidas: 1,
  },
]
const MENSAGENS_DA_2 = {
  mensagens: [
    { id: 20, conversa_id: 2, autor_id: 'u2', autor_nome: 'Ana Souza', autor_foto: null, tipo: 'texto', texto: 'Bom *dia*', criada_em: '2026-09-27T11:00:00Z', reacoes: [], favorita: false },
    { id: 19, conversa_id: 2, autor_id: 'u1', autor_nome: 'Pessoa Um', autor_foto: null, tipo: 'texto', texto: 'Oi', criada_em: '2026-09-27T10:59:00Z', reacoes: [], favorita: false },
    { id: 18, conversa_id: 2, autor_id: 'u2', autor_nome: 'Ana Souza', autor_foto: null, tipo: 'anexo', texto: '', dados: { nome: 'x.pdf', mime: 'application/pdf', arquivos: [{ caminho: '2/u2/0d7b3f7e-1111-4111-8111-111111111111.pdf', nome: 'x.pdf', mime: 'application/pdf', tamanho: 2048 }] }, criada_em: '2026-09-27T10:58:00Z', reacoes: [], favorita: false },
  ],
  fixadas: [],
  min_lida: 18,
  ponteiro: 19,
}

vi.mock('@/lib/supabase', () => {
  const respostas: Record<string, (a: Record<string, unknown>) => unknown> = {
    plt_fn_chat_conversas_v2: (a) => (a.p_antes_em ? [] : CONVERSAS),
    plt_fn_chat_mensagens_v2: () => MENSAGENS_DA_2,
    plt_fn_chat_marcar_lida: (a) => a.p_ate_id,
    plt_fn_chat_reagir: (a) => a.p_emoji,
    plt_fn_chat_enviar_v2: (a) => ({
      id: 21,
      conversa_id: a.p_conversa_id,
      autor_id: 'u1',
      autor_nome: 'Pessoa Um',
      autor_foto: null,
      tipo: 'texto',
      texto: a.p_texto,
      criada_em: '2026-09-27T13:10:00Z',
      cliente_id: a.p_cliente_id,
      reacoes: [],
      favorita: false,
    }),
  }
  return {
    supabase: {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        estado.chamadas.push({ fn, args })
        if (fn === 'plt_fn_chat_enviar_v2' && estado.falharEnvio > 0) {
          estado.falharEnvio -= 1
          return { data: null, error: { message: 'Sem conexão com a internet.' } }
        }
        return { data: respostas[fn]?.(args) ?? null, error: null }
      },
      channel: (topico: string, params?: { config?: { private?: boolean } }) => {
        const c = {
          topico,
          privado: params?.config?.private === true,
          removido: false,
          ouvir: null,
          status: null,
          enviados: [],
        } as unknown as CanalFalso
        const api = {
          topic: `realtime:${topico}`,
          on: (tipo: string, _filtro: unknown, cb: CanalFalso['ouvir']) => {
            if (tipo === 'broadcast') c.ouvir = cb
            return api
          },
          subscribe: (cb: CanalFalso['status']) => {
            c.status = cb
            return api
          },
          send: async (m: { event: string; payload: unknown }) => {
            c.enviados.push(m)
            return 'ok'
          },
          track: async () => 'ok',
          presenceState: () => ({}),
        }
        c.api = api
        estado.canais.push(c)
        return api
      },
      removeChannel: async (api: unknown) => {
        const c = estado.canais.find((x) => x.api === api)
        if (c) c.removido = true
        return 'ok'
      },
      getChannels: () => estado.canais.filter((c) => !c.removido).map((c) => c.api),
      storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
    },
  }
})

vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({
    perfil: { id: 'u1', nome: 'Pessoa Um', papel: 'operador', foto_caminho: null },
    ehLider: false,
    vinculos: [],
  }),
}))

// o roteiro inteiro (lista, conversa, websocket, envio) é longo: com a máquina carregada passa dos 5 s
vi.setConfig({ testTimeout: 20_000 })

beforeAll(async () => {
  // o painel do balão é um pedaço carregado sob demanda: já carregado aqui, o
  // teste não depende da velocidade da máquina para transformar o arquivo
  await import('./componentes/ConteudoDoBalao')
  // SESSAO-61: os corpos de arquivo e áudio também (pedaço próprio)
  await import('./midia/corpos')
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  Element.prototype.scrollIntoView = vi.fn()
})

beforeEach(() => {
  estado.chamadas.length = 0
  estado.falharEnvio = 0
})

const primeiraTentativa = () => String(posts('plt_fn_chat_enviar_v2')[0]?.args.p_cliente_id ?? '')

async function abrirBalaoNaMontagem() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        <MemoryRouter initialEntries={['/inicio/meu-painel']}>
          <ProvedorChat eu="u1">
            <BalaoChat />
          </ProvedorChat>
        </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  await waitFor(() => expect(canal('plt-chat-u:u1')).toBeDefined())
  act(() => canal('plt-chat-u:u1')!.status!('SUBSCRIBED'))
  const balao = await screen.findByRole('button', { name: /Chat: 3 mensagens não lidas/ })
  fireEvent.keyDown(balao, { key: 'Enter' })
  fireEvent.click(await screen.findByRole('button', { name: /^Montagem/ }))
  await waitFor(() => expect(canal('plt-chat-c:2')).toBeDefined())
  act(() => canal('plt-chat-c:2')!.status!('SUBSCRIBED'))
  await screen.findByText('dia')
}

describe('chat 2.0: o que o balão e a conversa pedem ao servidor (critério da aba Network)', () => {
  it('fechado: 1 leitura (fixadas + 7); a conversa: +1 leitura de 10; o websocket muda tudo no lugar', async () => {
    estado.canais.length = 0
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cliente}>
        <ProvedorNotificacao>
          <MemoryRouter initialEntries={['/inicio/meu-painel']}>
            <ProvedorChat eu="u1">
              <BalaoChat />
            </ProvedorChat>
          </MemoryRouter>
        </ProvedorNotificacao>
      </QueryClientProvider>,
    )

    // 1 · o canal da PESSOA (privado) e o da presença — e nenhuma leitura antes de ouvir
    await waitFor(() => expect(canal('plt-chat-u:u1')).toMatchObject({ privado: true }))
    // (a presença abre num efeito próprio: com a máquina carregada chega um instante depois)
    await waitFor(() => expect(canal('plt-chat-online')).toMatchObject({ privado: true }))
    expect(estado.canais).toHaveLength(2)
    expect(leituras()).toHaveLength(0)
    act(() => canal('plt-chat-u:u1')!.status!('SUBSCRIBED'))

    // 2 · a 1ª página (as fixadas + 7) acende o badge — é a ÚNICA leitura
    const balao = await screen.findByRole('button', { name: /Chat: 3 mensagens não lidas/ })
    expect(leituras().map((c) => c.fn)).toEqual(['plt_fn_chat_conversas_v2'])
    expect(leituras()[0].args).toMatchObject({ p_antes_em: null, p_limite: 7, p_filtro: 'todas' })

    // 3 · sinal do websocket: badge sobe, nada é relido
    act(() =>
      canal('plt-chat-u:u1')!.ouvir!({
        event: 'mensagem',
        payload: {
          conversa_id: 1,
          tipo_conversa: 'avisos',
          nome_conversa: 'Avisos gerais',
          mensagem_id: 13,
          autor_id: 'u2',
          autor_nome: 'Ana Souza',
          autor_foto: null,
          tipo: 'texto',
          previa: 'Reunião às 16h',
          criada_em: '2026-09-27T13:00:00Z',
        },
      }),
    )
    expect(await screen.findByRole('button', { name: /Chat: 4 mensagens não lidas/ })).toBe(balao)
    expect(leituras()).toHaveLength(1)

    // 4 · abrir o painel não relê a lista; a fixada vem no topo, com a prévia por tipo
    fireEvent.keyDown(balao, { key: 'Enter' })
    // SESSAO-68: a pasta "Arquivadas" fica no topo (como no WhatsApp); as conversas vêm depois
    const todas = await screen.findAllByRole('listitem')
    expect(todas[0]).toHaveTextContent('Arquivadas')
    const linhas = todas.slice(1)
    expect(linhas[0]).toHaveTextContent('Bruno Lima')
    expect(within(linhas[0]).getByLabelText('Fixada')).toBeInTheDocument()
    expect(screen.getByText('🎤 Áudio 0:42')).toBeInTheDocument()
    expect(screen.getByText('Ana: Reunião às 16h')).toBeInTheDocument()
    expect(leituras()).toHaveLength(1)

    // 5 · abrir a conversa: o canal dela + o dos efêmeros e, depois de ouvir, 1 página de 10
    fireEvent.click(screen.getByRole('button', { name: /^Montagem/ }))
    await waitFor(() => expect(canal('plt-chat-c:2')).toMatchObject({ privado: true }))
    expect(canal('plt-chat-e:2')).toMatchObject({ privado: true })
    expect(leituras()).toHaveLength(1)
    act(() => canal('plt-chat-c:2')!.status!('SUBSCRIBED'))
    // a formatação: *dia* em negrito
    expect((await screen.findByText('dia')).tagName).toBe('STRONG')
    const pagina = leituras().filter((c) => c.fn === 'plt_fn_chat_mensagens_v2')
    expect(pagina).toHaveLength(1)
    expect(pagina[0].args).toMatchObject({ p_conversa_id: 2, p_antes_id: null, p_limite: 10 })
    // SESSAO-61: o anexo já tem desenho (pedaço próprio): o documento com nome, tamanho e "baixar"
    expect(await screen.findByText('x.pdf', undefined, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar x.pdf' })).toBeInTheDocument()
    // a divisória das não lidas (o ponteiro estava em 19)
    expect(screen.getByText('1 mensagem não lida')).toBeInTheDocument()
    // a minha mensagem 19 já está lida por todos (min_lida 18 < 19: ainda ✓)
    expect(screen.getByLabelText('Enviada')).toBeInTheDocument()

    // 6 · lida (POST) até a última mensagem carregada
    await waitFor(() => expect(posts('plt_fn_chat_marcar_lida')).toHaveLength(1))
    expect(posts('plt_fn_chat_marcar_lida')[0].args).toMatchObject({ p_conversa_id: 2, p_ate_id: 20 })

    // 7 · pelo websocket, sem reler: mensagem nova, a reação de alguém e o "lida" (✓✓)
    act(() => {
      canal('plt-chat-c:2')!.ouvir!({
        event: 'mensagem',
        payload: {
          id: 22,
          conversa_id: 2,
          autor_id: 'u2',
          autor_nome: 'Ana Souza',
          autor_foto: null,
          tipo: 'texto',
          texto: 'Chegou a chapa',
          criada_em: '2026-09-27T13:05:00Z',
          reacoes: [],
          favorita: false,
        },
      })
      canal('plt-chat-c:2')!.ouvir!({
        event: 'reacao',
        payload: { conversa_id: 2, mensagem_id: 19, usuario_id: 'u2', emoji: '❤️', anterior: null },
      })
      canal('plt-chat-c:2')!.ouvir!({ event: 'lida', payload: { conversa_id: 2, min_lida: 22 } })
    })
    expect(await screen.findByText('Chegou a chapa')).toBeInTheDocument()
    // SESSAO-67: o leitor de tela ouve só a mensagem nova de outra pessoa (a lista não fala sozinha)
    expect(screen.getByText('Nova mensagem de Ana Souza: Chegou a chapa')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('log', { name: 'Mensagens' })).not.toHaveAttribute('aria-live')
    expect(screen.getByRole('button', { name: /❤️ 1 pessoa reagiu/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Lida')).toBeInTheDocument()
    expect(leituras()).toHaveLength(2)

    // 8 · "digitando…" de outra pessoa (efêmero): aparece no cabeçalho
    act(() => canal('plt-chat-e:2')!.ouvir!({ event: 'digitando', payload: { usuario_id: 'u2', nome: 'Ana Souza' } }))
    // SESSAO-67: o texto à vista (p) + o aviso falado (região escondida, só do "digitando")
    expect(await screen.findByText('Ana digitando…', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('Ana digitando…', { selector: 'span[aria-live="polite"]' })).toBeInTheDocument()

    // 9 · voltar à lista: os canais da conversa saem; o da pessoa continua
    fireEvent.click(screen.getByRole('button', { name: 'Voltar às conversas' }))
    await waitFor(() => expect(canal('plt-chat-c:2')).toBeUndefined(), { timeout: 3000 })
    await waitFor(() => expect(canal('plt-chat-e:2')).toBeUndefined(), { timeout: 3000 })
    expect(canal('plt-chat-u:u1')).toBeDefined()
    expect(leituras()).toHaveLength(2)
    // revisão r1 (SESSAO-65): este teste percorre o chat inteiro (balão, lista,
    // conversa, websocket) e espera de propósito os 1,5 s que um canal leva para
    // sair — ~3,6 s sozinho. Tempo próprio de 20 s, para a suíte carregada não
    // derrubá-lo por relógio.
  }, 20_000)

  it('enviar é idempotente: caiu a rede → "tocar para reenviar" com o MESMO id; uma bolha só', async () => {
    await abrirBalaoNaMontagem()
    estado.falharEnvio = 1
    const campo = screen.getByLabelText('Mensagem')
    fireEvent.change(campo, { target: { value: 'Chapa chegou?' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    // a bolha aparece na hora (enviando) e falha
    const reenviar = await screen.findByRole('button', { name: /Não enviada — tocar para reenviar/ })
    expect(screen.getAllByText('Chapa chegou?')).toHaveLength(1)
    // revisão r1: a conversa desce até o botão (no celular ele ficava atrás do compositor)
    await waitFor(() =>
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.some((el) => (el as HTMLElement).dataset?.reenviar === primeiraTentativa())).toBe(true),
    )
    fireEvent.click(reenviar)
    await waitFor(() => expect(posts('plt_fn_chat_enviar_v2')).toHaveLength(2))
    const [primeira, segunda] = posts('plt_fn_chat_enviar_v2')
    expect(primeira.args.p_cliente_id).toBeTruthy()
    expect(segunda.args.p_cliente_id).toBe(primeira.args.p_cliente_id)
    await waitFor(() => expect(screen.queryByRole('button', { name: /tocar para reenviar/ })).toBeNull())
    // o eco do websocket da mesma mensagem não duplica a bolha
    act(() =>
      canal('plt-chat-c:2')!.ouvir!({
        event: 'mensagem',
        payload: { id: 21, conversa_id: 2, autor_id: 'u1', autor_nome: 'Pessoa Um', autor_foto: null, tipo: 'texto', texto: 'Chapa chegou?', criada_em: '2026-09-27T13:10:00Z', cliente_id: primeira.args.p_cliente_id },
      }),
    )
    expect(screen.getAllByText('Chapa chegou?')).toHaveLength(1)
  })

  it('reagir pelo menu: na hora; o eco do websocket não soma de novo; responder põe a citação no compositor', async () => {
    await abrirBalaoNaMontagem()
    const acoes = screen.getAllByRole('button', { name: 'Ações da mensagem' })
    fireEvent.click(acoes[acoes.length - 1]) // a da mensagem 20 (a mais nova)
    fireEvent.click(await screen.findByRole('button', { name: 'Reagir com 👍' }))
    expect(await screen.findByRole('button', { name: /👍 1 pessoa reagiu, você também/ })).toBeInTheDocument()
    await waitFor(() => expect(posts('plt_fn_chat_reagir')).toHaveLength(1))
    expect(posts('plt_fn_chat_reagir')[0].args).toMatchObject({ p_mensagem_id: 20, p_emoji: '👍' })
    act(() =>
      canal('plt-chat-c:2')!.ouvir!({
        event: 'reacao',
        payload: { conversa_id: 2, mensagem_id: 20, usuario_id: 'u1', emoji: '👍', anterior: null },
      }),
    )
    expect(screen.getByRole('button', { name: /👍 1 pessoa reagiu/ })).toBeInTheDocument()
    // o "+" do seletor completo não aparece enquanto a frente de emojis não ligar
    expect(screen.queryByRole('button', { name: 'Mais emojis' })).toBeNull()

    fireEvent.click(acoes[acoes.length - 1])
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Responder' }))
    expect(await screen.findByText('Respondendo a Ana Souza')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByLabelText('Mensagem'), { key: 'Escape' })
    expect(screen.queryByText('Respondendo a Ana Souza')).toBeNull()
    // SESSAO-67: o Esc que o compositor já tratou não fecha o balão junto…
    expect(screen.getByLabelText('Mensagem')).toBeInTheDocument()
    // …e o Esc seguinte (nada para cancelar) fecha
    fireEvent.keyDown(screen.getByLabelText('Mensagem'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByLabelText('Mensagem')).toBeNull())
  })

  it('SESSAO-67: no aparelho de toque o Enter quebra a linha e não envia (o Enter do computador envia: ver o 1º teste)', async () => {
    const original = window.matchMedia
    window.matchMedia = ((q: string) => ({
      matches: q === '(pointer: coarse)',
      media: q,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      await abrirBalaoNaMontagem()
      const campo = screen.getByLabelText('Mensagem')
      expect(campo).toHaveAttribute('enterkeyhint', 'enter')
      fireEvent.change(campo, { target: { value: 'oi' } })
      const evento = fireEvent.keyDown(campo, { key: 'Enter' })
      expect(evento).toBe(true) // não foi impedido: o navegador quebra a linha
      expect(campo).toHaveValue('oi')
    } finally {
      window.matchMedia = original
    }
  })

  it('a pílula "Não lidas" pede 1 página com o filtro (1 leitura por clique)', async () => {
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cliente}>
        <ProvedorNotificacao>
          <MemoryRouter initialEntries={['/inicio/meu-painel']}>
            <ProvedorChat eu="u1">
              <BalaoChat />
            </ProvedorChat>
          </MemoryRouter>
        </ProvedorNotificacao>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(canal('plt-chat-u:u1')).toBeDefined())
    act(() => canal('plt-chat-u:u1')!.status!('SUBSCRIBED'))
    fireEvent.keyDown(await screen.findByRole('button', { name: /Chat: 3/ }), { key: 'Enter' })
    await screen.findByRole('button', { name: /^Montagem/ })
    expect(leituras()).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Não lidas' }))
    await waitFor(() => expect(leituras()).toHaveLength(2))
    expect(leituras()[1].args).toMatchObject({ p_filtro: 'nao_lidas', p_antes_em: null })
    // a pasta "Arquivadas" aparece no fim da lista principal (a 1ª página diz quantas)
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }))
    expect(await screen.findByRole('button', { name: /Arquivadas/ })).toBeInTheDocument()
    expect(leituras()).toHaveLength(2) // voltar para "Todas" não relê (o cache)
  })
})
