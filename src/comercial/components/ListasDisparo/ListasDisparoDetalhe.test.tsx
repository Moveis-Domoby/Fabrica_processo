// SESSAO-54 (DT-D24): as confirmações da lista de disparo viraram a janela da
// casa e os avisos viraram a notificação da casa — sem mudar o que cada
// escolha faz. Estes testes travam isso: nenhuma pergunta/alerta nativo é
// chamado, "Voltar" não faz nada e confirmar faz exatamente o gesto de antes.
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProvedorNotificacao } from '@/componentes/ui';

const banco = vi.hoisted(() => ({
  status: 'disparando' as string,
  apagou: [] as string[],
  erroAoApagar: null as null | { message: string },
  modelo: null as unknown,
  gravou: [] as { tabela: string; linha: any }[],
  invocar: (async () => ({})) as (...a: any[]) => Promise<unknown>,
  // SESSAO-78: os membros (o nome pode mudar) e as portas do banco chamadas
  membros: null as null | any[],
  pedidos: [] as any[],
  rpcs: [] as { nome: string; p: any }[],
}));

// SESSAO-75: os botões perguntam ao motor — aqui a pessoa tem tudo, menos o que o teste tirar
const semPermissao = vi.hoisted(() => new Set<string>())
vi.mock('@/permissoes/usePermissao', () => ({
  usePermissao: () => ({
    pode: (c: string) => !semPermissao.has(c),
    podeAlguma: (...c: string[]) => c.some((x) => !semPermissao.has(x)),
    podeNoSetor: (c: string) => !semPermissao.has(c),
    podeComoGestor: (c: string) => !semPermissao.has(c),
  }),
}))

vi.mock('@/lib/supabase', () => {
  const LISTA = () => ({ id: 'lista-1', nome: 'Lista de teste', status: banco.status, mensagem_utilizada: 'Olá!', modelo: banco.modelo, atendimento: null });
  const PADRAO = () => [
    { id: 'm1', lista_id: 'lista-1', nome_cliente: 'Ana', telefone: '84999990001', status: 'aguardando_envio', snapshot_total_gasto: 10 },
    { id: 'm2', lista_id: 'lista-1', nome_cliente: 'Bia', telefone: '84999990002', status: 'aguardando_envio', snapshot_total_gasto: 20 },
  ];
  const membros = () => (banco.membros ??= PADRAO());
  const consulta = (tabela: string) => {
    let apagar = false;
    let gravando = false;
    const resposta = () => {
      if (apagar) {
        if (!banco.erroAoApagar) banco.apagou.push(tabela);
        return { data: null, error: banco.erroAoApagar };
      }
      if (gravando) return { data: [{ id: 'lista-1' }], error: null };
      if (tabela === 'listas_disparo') return { data: LISTA(), error: null };
      if (tabela === 'vw_scorecards_lista') return { data: null, error: null };
      if (tabela === 'listas_disparo_membros') return { data: structuredClone(membros()), error: null };
      return { data: [], error: null };
    };
    const q: any = {
      select: () => q,
      eq: () => q,
      order: () => q,
      not: () => q,
      limit: () => q,
      single: () => q,
      update: (linha: unknown) => {
        banco.gravou.push({ tabela, linha });
        gravando = true;
        return q;
      },
      insert: (linha: unknown) => {
        banco.gravou.push({ tabela, linha });
        return q;
      },
      delete: () => {
        apagar = true;
        return q;
      },
      then: (ok: (r: unknown) => unknown, falha?: (e: unknown) => unknown) => Promise.resolve(resposta()).then(ok, falha),
    };
    return q;
  };
  const rpc = async (nome: string, p: any) => {
    banco.rpcs.push({ nome, p });
    if (nome === 'plt_fn_disparo_pedidos') return { data: banco.pedidos, error: null };
    if (nome === 'plt_fn_disparo_corrigir_nome') {
      const m = membros().find((x) => x.id === p.p_membro_id)!;
      m.nome_cliente = p.p_nome.trim();
      return { data: m.nome_cliente, error: null };
    }
    return { data: null, error: { message: 'porta não prevista' } };
  };
  return { supabase: { from: consulta, rpc, functions: { invoke: (...a: unknown[]) => banco.invocar(...a) } } };
});

vi.mock('../../lib/disparo/api', () => ({
  removerMembrosDaListaBulk: vi.fn(async () => {}),
  iniciarFila: vi.fn(async () => {}),
  finalizarDisparo: vi.fn(async () => {}),
  encerrarLista: vi.fn(async () => {}),
}));

vi.mock('@/chat/canais', () => ({ ouvirCanal: () => () => {} }));

// o cabeçalho da casa precisa do menu e das rotas — aqui só o conteúdo dele
vi.mock('@/componentes/CabecalhoDaTela', () => ({
  CabecalhoDaTela: ({ titulo, selo, children }: { titulo: ReactNode; selo?: ReactNode; children?: ReactNode }) => (
    <header>
      <h1>{titulo}</h1>
      {selo}
      {children}
    </header>
  ),
}));

import * as api from '../../lib/disparo/api';
import { ListasDisparoDetalhe } from './ListasDisparoDetalhe';

// o que a lista de opções da casa usa e o jsdom não tem
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};

const aoVoltar = vi.fn();
const abrir = async (status: string) => {
  banco.status = status;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProvedorNotificacao>
        <ListasDisparoDetalhe listaId="lista-1" onBack={aoVoltar} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  );
  await screen.findByText('Membros da Lista');
  return userEvent.setup();
};

describe('ListasDisparoDetalhe — janelas e avisos da plataforma no lugar dos alertas do navegador', () => {
  let perguntaNativa: ReturnType<typeof vi.spyOn>;
  let alertaNativo: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    banco.apagou = [];
    banco.erroAoApagar = null;
    banco.modelo = null;
    banco.gravou = [];
    banco.invocar = vi.fn(async () => ({ data: { ok: true }, error: null }));
    banco.membros = null;
    banco.pedidos = [];
    banco.rpcs = [];
    vi.clearAllMocks();
    perguntaNativa = vi.spyOn(window, 'confirm').mockReturnValue(true);
    alertaNativo = vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    // em nenhum caminho o navegador é chamado
    expect(perguntaNativa).not.toHaveBeenCalled();
    expect(alertaNativo).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('Excluir: abre a janela com o aviso de sempre; "Voltar" não apaga nada', async () => {
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: /Excluir/ }));
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByRole('heading', { name: 'Excluir esta lista?' })).toBeInTheDocument();
    expect(within(janela).getByText(/Todos os membros e histórico vinculados a ela serão perdidos/)).toBeInTheDocument();
    await usuario.click(within(janela).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(banco.apagou).toEqual([]);
    expect(aoVoltar).not.toHaveBeenCalled();
  });

  it('Excluir: confirmar apaga a lista e volta para as listas (o efeito de antes)', async () => {
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: /Excluir/ }));
    const janela = await screen.findByRole('dialog');
    await usuario.click(within(janela).getByRole('button', { name: 'Excluir a lista' }));
    await waitFor(() => expect(aoVoltar).toHaveBeenCalledOnce());
    expect(banco.apagou).toEqual(['listas_disparo']);
  });

  it('Excluir com erro do banco: fica na tela e avisa pelo aviso da casa', async () => {
    banco.erroAoApagar = { message: 'sem permissão' };
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: /Excluir/ }));
    await usuario.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir a lista' }));
    expect(await screen.findByText('Erro ao excluir lista')).toBeInTheDocument();
    expect(screen.getByText('sem permissão')).toBeInTheDocument();
    expect(aoVoltar).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('Finalizar disparo: só para depois de confirmar na janela', async () => {
    const usuario = await abrir('disparando');
    await usuario.click(screen.getByRole('button', { name: /Finalizar disparo/ }));
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByRole('heading', { name: 'Parar o disparo agora?' })).toBeInTheDocument();
    expect(api.finalizarDisparo).not.toHaveBeenCalled();
    await usuario.click(within(janela).getByRole('button', { name: 'Parar o disparo' }));
    await waitFor(() => expect(api.finalizarDisparo).toHaveBeenCalledWith('lista-1'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('Parar contagem e encerrar: "Voltar" não encerra; confirmar encerra', async () => {
    const usuario = await abrir('em_andamento');
    await usuario.click(screen.getByRole('button', { name: /Parar contagem e encerrar lista/ }));
    let janela = await screen.findByRole('dialog');
    expect(within(janela).getByRole('heading', { name: 'Encerrar a lista completamente?' })).toBeInTheDocument();
    await usuario.click(within(janela).getByRole('button', { name: 'Voltar' }));
    expect(api.encerrarLista).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole('button', { name: /Parar contagem e encerrar lista/ }));
    janela = await screen.findByRole('dialog');
    await usuario.click(within(janela).getByRole('button', { name: 'Encerrar a lista' }));
    await waitFor(() => expect(api.encerrarLista).toHaveBeenCalledWith('lista-1'));
  });

  it('Remover membros: a janela diz quantos; confirmar remove só os marcados', async () => {
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: 'Remover' }));
    const linhaDaAna = screen.getByText('Ana').closest('tr') as HTMLElement;
    await usuario.click(within(linhaDaAna).getAllByRole('button')[0]);
    await usuario.click(screen.getByRole('button', { name: /Remover da lista \(1\)/ }));
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByRole('heading', { name: 'Remover 1 membro da lista?' })).toBeInTheDocument();
    expect(api.removerMembrosDaListaBulk).not.toHaveBeenCalled();
    await usuario.click(within(janela).getByRole('button', { name: 'Remover da lista' }));
    await waitFor(() => expect(api.removerMembrosDaListaBulk).toHaveBeenCalledWith(['m1'], 'lista-1'));
  });
});

// SESSAO-77: a mensagem e o atendimento da lista, e o disparo só com modelo.
describe('ListasDisparoDetalhe — mensagem e atendimento', () => {
  const MODELO = {
    nome: 'domoby_ainda_procurando',
    idioma: 'pt_BR',
    categoria: 'MARKETING',
    texto: 'Oi, {{nome}}! Ainda procura?',
    variaveis: { nome: { fonte: 'primeiro_nome' } },
  };
  const CATALOGO = {
    modelos: [
      { ...MODELO, nome_legivel: 'Ainda procurando', variaveis: ['nome'], suportado: true },
      { ...MODELO, nome: 'domoby_loja', nome_legivel: 'Loja', variaveis: [], suportado: false, motivo: 'Modelo com localização no topo ainda não dá para enviar por aqui' },
    ],
    atendentes: [{ id: 133, nome: 'Gabriel' }],
    times: [{ id: 9, nome: 'vendas' }],
    etiquetas: [{ titulo: 'disparo-dezembro', cor: '#111111' }],
    vendedores: [{ valor: 'gabriel', atendente_id: 133 }, { valor: 'gessica' }],
  };

  beforeEach(() => {
    banco.modelo = null;
    banco.gravou = [];
    banco.invocar = vi.fn(async (nome: string) =>
      nome === 'interleads' ? { data: CATALOGO, error: null } : { data: { ok: true }, error: null },
    );
  });

  it('sem modelo: nem "Disparar" nem "Enviar" mandam nada; os dois levam a escolher o modelo', async () => {
    const usuario = await abrir('rascunho');
    expect(screen.getByText('Nenhum modelo escolhido: esta lista ainda não pode disparar.')).toBeInTheDocument();
    for (const nome of [/^Disparar$/, /^Enviar$/]) {
      await usuario.click(screen.getAllByRole('button', { name: nome })[0]);
      const janela = await screen.findByRole('dialog');
      expect(within(janela).getByRole('heading', { name: 'Escolha o modelo antes de disparar' })).toBeInTheDocument();
      await usuario.click(within(janela).getByRole('button', { name: 'Voltar' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    }
    expect(banco.invocar).not.toHaveBeenCalled();
    expect(api.iniciarFila).not.toHaveBeenCalled();
  });

  it('a janela pede o catálogo UMA vez, não salva com variável vazia e grava o que foi escolhido', async () => {
    const usuario = await abrir('rascunho');
    expect(banco.invocar).not.toHaveBeenCalled();
    await usuario.click(screen.getByRole('button', { name: 'Escolher modelo' }));
    const janela = await screen.findByRole('dialog');
    const loja = await within(janela).findByRole('button', { name: /Loja/ });
    expect(loja).toBeDisabled();
    expect(loja).toHaveTextContent('localização');
    await usuario.click(within(janela).getByRole('button', { name: /Ainda procurando/ }));
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar' }));
    expect(within(janela).getByRole('alert')).toHaveTextContent('Preencha todas as variáveis');
    expect(banco.gravou).toEqual([]);

    await usuario.click(within(janela).getByRole('combobox', { name: /Variável "nome"/ }));
    await usuario.click(await screen.findByRole('option', { name: 'Primeiro nome no sistema' }));
    expect(within(janela).getByText('Oi, Ana! Ainda procura?')).toBeInTheDocument();
    await usuario.click(within(within(janela).getByRole('group', { name: 'Etiquetas no envio' })).getByRole('button', { name: 'disparo-dezembro' }));
    const vendedor = within(janela).getByRole('radio', { name: /Vendedor dono do cliente/ });
    expect(vendedor).toHaveTextContent('gabriel → Gabriel');
    expect(vendedor).toHaveTextContent('gessica → sem atendente com esse nome');
    await usuario.click(vendedor);
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Mensagem e atendimento salvos')).toBeInTheDocument();
    expect(banco.gravou).toEqual([
      {
        tabela: 'listas_disparo',
        linha: {
          modelo: MODELO,
          atendimento: { etiquetas_envio: ['disparo-dezembro'], resposta: { quem: 'vendedor', etiquetas: [] } },
          categoria_mensagem: 'marketing',
        },
      },
      {
        tabela: 'listas_disparo_eventos',
        linha: {
          lista_id: 'lista-1',
          tipo_evento: 'mensagem_definida',
          descricao:
            "Modelo 'Ainda procurando' escolhido; quem atende: vendedor do cliente (sem vendedor: ninguém); etiquetas: disparo-dezembro",
        },
      },
    ]);
    expect(banco.invocar).toHaveBeenCalledTimes(1);
  });

  it('o erro do servidor vira aviso claro', async () => {
    banco.modelo = MODELO;
    const mensagem = 'A Interleads ainda não está ligada: falta cadastrar a chave.';
    banco.invocar = vi.fn(async () => ({ data: null, error: { message: 'non-2xx', context: new Response(JSON.stringify({ mensagem }), { status: 502 }) } }));
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getAllByRole('button', { name: /^Enviar$/ })[0]);
    expect(await screen.findByText(mensagem)).toBeInTheDocument();
  });

  it('disparando ou encerrada: mostra, mas não deixa mudar', async () => {
    banco.modelo = MODELO;
    await abrir('disparando');
    expect(screen.getByText('Oi, Ana! Ainda procura?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Alterar' })).not.toBeInTheDocument();
  });
});

// SESSAO-78: o aviso dos clientes sem nome de pessoa ou sem os dados do pedido
describe('ListasDisparoDetalhe — o aviso de clientes sem nome ou sem os dados do pedido', () => {
  const STATUS = {
    nome: 'status_atualizado',
    idioma: 'pt_BR',
    categoria: 'UTILITY',
    texto: 'Olá, {{1}}. O seu pedido {{2}} está: {{3}}.',
    variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'pedido_numero' }, 3: { fonte: 'pedido_situacao' } },
  };
  const membro = (id: string, nome: string) => ({ id, lista_id: 'lista-1', nome_cliente: nome, telefone: `8499999000${id.slice(1)}`, status: 'aguardando_envio', snapshot_total_gasto: 1 });
  const pedido = (membro_id: string, numero: number | null) => ({
    membro_id, numero, situacao: numero ? 'Entregue' : null, data_pedido: null, data_prevista: null, total_pedido: null, itens: null,
  });

  beforeEach(() => {
    banco.modelo = null;
    banco.gravou = [];
    banco.rpcs = [];
    banco.pedidos = [];
    banco.membros = [membro('m1', 'Ana'), membro('m2', '123'), membro('m3', 'Bia')];
  });

  it('nome que não parece de pessoa: o aviso, "Ver clientes" filtra e "Mostrar todos" volta', async () => {
    const usuario = await abrir('rascunho');
    expect(screen.getByText('1 cliente desta lista está sem nome ou com um nome que não parece de pessoa')).toBeInTheDocument();
    // modelo sem pedido: nenhuma leitura de pedidos
    expect(banco.rpcs).toEqual([]);
    await usuario.click(screen.getByRole('button', { name: /Ver clientes/ }));
    expect(screen.getByText(/Mostrando só os clientes com problema/)).toBeInTheDocument();
    expect(screen.queryByText('Ana')).not.toBeInTheDocument();
    expect(screen.getByText('123')).toBeInTheDocument();
    expect(screen.getByText('O nome não tem letras')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Mostrar todos' }));
    expect(screen.getByText('Ana')).toBeInTheDocument();
  });

  it('corrigir o nome na linha grava no membro e o aviso some', async () => {
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: 'Corrigir o nome de 123' }));
    const campo = screen.getByRole('textbox', { name: /Nome do cliente/ });
    await usuario.clear(campo);
    await usuario.type(campo, 'Carla Dias');
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByText(/não parece de pessoa/)).not.toBeInTheDocument());
    expect(banco.rpcs).toContainEqual({ nome: 'plt_fn_disparo_corrigir_nome', p: { p_membro_id: 'm2', p_nome: 'Carla Dias' } });
    expect(screen.getByText('Carla Dias')).toBeInTheDocument();
  });

  it('remover na linha usa o remover de sempre, com a confirmação da casa', async () => {
    const usuario = await abrir('rascunho');
    await usuario.click(screen.getByRole('button', { name: 'Remover 123 da lista' }));
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByRole('heading', { name: 'Remover 1 membro da lista?' })).toBeInTheDocument();
    await usuario.click(within(janela).getByRole('button', { name: 'Remover da lista' }));
    await waitFor(() => expect(api.removerMembrosDaListaBulk).toHaveBeenCalledWith(['m2'], 'lista-1'));
  });

  it('disparando: o aviso fica, mas editar e remover travam', async () => {
    await abrir('disparando');
    expect(screen.getByText(/não parece de pessoa/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Corrigir o nome/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remover 123/ })).not.toBeInTheDocument();
  });

  it('modelo com o pedido: UMA leitura dos pedidos, a prévia com quem tem tudo e o resumo do "Iniciar disparo"', async () => {
    banco.modelo = STATUS;
    banco.pedidos = [pedido('m1', null), pedido('m2', 12835), pedido('m3', 12900)];
    const usuario = await abrir('rascunho');
    expect(await screen.findByText('1 cliente sem os dados do pedido que o modelo usa')).toBeInTheDocument();
    // a prévia: Ana não tem pedido, "123" não tem nome de pessoa → Bia
    expect(screen.getByText('Olá, Bia. O seu pedido 12900 está: Entregue.')).toBeInTheDocument();
    expect(banco.rpcs.filter((r) => r.nome === 'plt_fn_disparo_pedidos')).toEqual([{ nome: 'plt_fn_disparo_pedidos', p: { p_lista_id: 'lista-1' } }]);

    await usuario.click(screen.getByRole('button', { name: /^Disparar$/ }));
    expect(await screen.findByText('2 clientes não vão receber: estão sem nome ou sem os dados do pedido')).toBeInTheDocument();
    await usuario.click(screen.getAllByRole('button', { name: 'Ver clientes' }).at(-1)!);
    expect(screen.queryByText('Iniciar Disparo')).not.toBeInTheDocument();
    expect(screen.getByText(/Mostrando só os clientes com problema \(2\)/)).toBeInTheDocument();
    expect(api.iniciarFila).not.toHaveBeenCalled();
  });
});

describe('ListasDisparoDetalhe — SESSAO-75: cada botão pergunta ao motor das permissões', () => {
  beforeEach(() => {
    banco.modelo = null;
    banco.membros = null;
    banco.pedidos = [];
    banco.rpcs = [];
    vi.clearAllMocks();
  });
  afterEach(() => semPermissao.clear());

  it('com todas: os botões das listas aparecem', async () => {
    await abrir('rascunho');
    for (const nome of [/Excluir/, /^Remover$/, /Exportar CSV/, /^Disparar$/, 'Renomear lista', 'Escolher modelo'])
      expect(screen.getAllByRole('button', { name: nome }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Enviar$/ }).length).toBeGreaterThan(0);
  });

  it('sem elas: Excluir, Remover, Exportar, Disparar, Enviar, Renomear e a mensagem somem (o banco também recusa)', async () => {
    for (const c of ['comercial.listas.apagar', 'comercial.listas.membros', 'comercial.listas.exportar', 'comercial.listas.disparar',
      'comercial.listas.enviar_membro', 'comercial.listas.renomear', 'comercial.listas.mensagem']) semPermissao.add(c);
    await abrir('rascunho');
    for (const nome of [/Excluir/, /^Remover$/, /Exportar CSV/, /^Disparar$/, /^Enviar$/, 'Renomear lista', 'Escolher modelo'])
      expect(screen.queryByRole('button', { name: nome })).toBeNull();
    // ver continua: a lista e os clientes estão na tela
    expect(screen.getByText('Membros da Lista')).toBeInTheDocument();
  });
});

describe('ListasDisparoDetalhe — SESSAO-75: dentro do modo espião, nada sai', () => {
  it('"Enviar" e "Disparar" ficam desligados com o aviso; nada é chamado', async () => {
    banco.modelo = null;
    banco.membros = null;
    vi.clearAllMocks();
    const { ContextoSessao } = await import('@/autenticacao/sessao-contexto');
    const { perfilDeTeste } = await import('@/permissoes/perfisDeTeste');
    render(
      <ContextoSessao.Provider value={{ carregando: false, sessao: null, vinculos: [], recarregarPerfil: async () => {}, sair: async () => {},
        perfil: perfilDeTeste({ espiao: '75757575-0000-4000-8000-000000000075' }) }}>
        <QueryClientProvider client={new QueryClient()}>
          <ProvedorNotificacao>
            <ListasDisparoDetalhe listaId="lista-1" onBack={aoVoltar} />
          </ProvedorNotificacao>
        </QueryClientProvider>
      </ContextoSessao.Provider>,
    );
    await screen.findByText('Membros da Lista');
    expect(screen.getByText(/No teste, isto não sai do sistema/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Disparar$/ })).toBeDisabled();
    for (const b of screen.getAllByRole('button', { name: /^Enviar$/ })) expect(b).toBeDisabled();
    expect(banco.invocar).not.toHaveBeenCalled();
  });
});
