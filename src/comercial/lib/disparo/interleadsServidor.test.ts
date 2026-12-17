// @vitest-environment node
// SESSAO-77: as funções do servidor do disparo, sem Deno: a Interleads (fetch
// falso) e o banco (em memória). Nenhuma chamada sai daqui; nenhum valor é de verdade.
import { beforeEach, describe, expect, it } from 'vitest';
import { criarInterleads } from '../../../../supabase/functions/_shared/interleads.ts';
import { dispararPelaInterleads } from '../../../../supabase/functions/_shared/enviar-modelo.ts';
import { tratarPedido } from '../../../../supabase/functions/interleads/nucleo.ts';
import { criarConferencia, criarWebhook, segredoConfere } from '../../../../supabase/functions/webhook-interleads/nucleo.ts';

const CHAVE = 'chave-de-teste-nunca-aparece';

// ---------------------------------------------------------------- o banco falso
type Linha = Record<string, any>;
function bancoFalso(tabelas: Record<string, Linha[]>) {
  let proximo = 1;
  const from = (tabela: string) => {
    const linhas = (tabelas[tabela] ??= []);
    const filtros: ((l: Linha) => boolean)[] = [];
    let mudanca: Linha | null = null;
    let nova: Linha | null = null;
    let ordem: { c: string; asc: boolean } | null = null;
    let teto = Infinity;
    let um = false;
    const valor = (l: Linha, c: string) => {
      if (!c.includes('.')) return l[c] ?? null;
      const [t, col] = c.split('.');
      return tabelas[t].find((x) => x.id === l.lista_id)?.[col] ?? null;
    };
    const q: any = {
      select: () => q,
      eq: (c: string, v: unknown) => (filtros.push((l) => valor(l, c) === v), q),
      in: (c: string, v: unknown[]) => (filtros.push((l) => v.includes(valor(l, c))), q),
      not: (c: string, _is: string, v: unknown) => (filtros.push((l) => valor(l, c) !== v), q),
      or: () => (filtros.push((l) => l.motivo_perda !== 'erro_envio_mensagem'), q),
      order: (c: string, o: { ascending: boolean }) => ((ordem = { c, asc: o.ascending }), q),
      limit: (n: number) => ((teto = n), q),
      maybeSingle: () => ((um = true), q),
      update: (m: Linha) => ((mudanca = m), q),
      insert: (l: Linha) => ((nova = { id: `n${proximo++}`, ...l }), q),
      upsert: (l: Linha) => {
        const i = linhas.findIndex((x) => x.id === l.id);
        if (i < 0) linhas.push({ ...l });
        else Object.assign(linhas[i], l);
        return q;
      },
      then: (ok: (r: unknown) => unknown) => {
        if (nova) linhas.push(nova);
        let achadas = nova ? [nova] : linhas.filter((l) => filtros.every((f) => f(l)));
        if (mudanca) achadas.forEach((l) => Object.assign(l, mudanca));
        if (ordem) {
          const { c, asc } = ordem;
          achadas = [...achadas].sort((a, b) => (a[c] < b[c] ? -1 : 1) * (asc ? 1 : -1));
        }
        const data = achadas
          .slice(0, teto)
          .map((l) => ({ ...l, listas_disparo: tabelas.listas_disparo?.find((x) => x.id === l.lista_id) }));
        return Promise.resolve({ data: um ? (data[0] ?? null) : data, error: null }).then(ok);
      },
    };
    return q;
  };
  // SESSAO-78: a porta do último pedido — `tabelas.pedidos_dos_membros` (membro_id → linha)
  const rpc = (funcao: string, p: Record<string, unknown>) => {
    // SESSAO-75: a pergunta ao motor (a pessoa ativa daquele login com alguma das permissões)
    if (funcao === 'plt_fn_servidor_pode' || funcao === 'plt_fn_servidor_pode_sair') {
      const quem = (tabelas.plt_usuarios ?? []).find(
        (u) => u.auth_user_id === p.p_auth && u.ativo && (p.p_codigos as string[]).some((c) => (u.permissoes as string[]).includes(c)),
      );
      // SESSAO-76c: o "sair" devolve também se a pessoa está dentro de um teste do modo espião
      if (funcao === 'plt_fn_servidor_pode_sair')
        return Promise.resolve({ data: quem ? { pessoa_id: quem.id, no_teste: !!quem.espiao_sessao } : null, error: null });
      return Promise.resolve({ data: quem?.id ?? null, error: null });
    }
    if (funcao !== 'plt_fn_disparo_pedidos') throw new Error(`porta não prevista no teste: ${funcao}`);
    if (tabelas.__erro_rpc) return Promise.resolve({ data: null, error: { message: 'caiu' } });
    const linhas = (tabelas.pedidos_dos_membros ?? []).filter((l) => !p.p_membro_id || l.membro_id === p.p_membro_id);
    return Promise.resolve({ data: linhas, error: null });
  };
  return { from, rpc };
}

// ---------------------------------------------------------- a Interleads falsa
interface Pedido {
  rota: string;
  corpo: any;
}
type Resposta = { status?: number; corpo?: unknown } | 'cai';
function interleadsFalsa(rotas: Record<string, Resposta | ((p: Pedido) => Resposta)>, chave = CHAVE) {
  const pedidos: Pedido[] = [];
  const buscar = (async (url: string, o: RequestInit) => {
    const caminho = decodeURIComponent(String(url).replace('https://il.teste/api/v1/accounts/48', ''));
    const pedido = { rota: `${o.method} ${caminho}`, corpo: o.body ? JSON.parse(String(o.body)) : null };
    expect((o.headers as Record<string, string>).api_access_token).toBe(chave);
    pedidos.push(pedido);
    const achada = rotas[pedido.rota];
    if (achada === undefined) throw new Error(`rota não prevista no teste: ${pedido.rota}`);
    const r = typeof achada === 'function' ? achada(pedido) : achada;
    if (r === 'cai') throw new TypeError('fetch failed');
    return new Response(JSON.stringify(r.corpo ?? {}), { status: r.status ?? 200 });
  }) as typeof fetch;
  const api = criarInterleads({ chave, url: 'https://il.teste', contaId: 48, caixaId: 187, buscar });
  return { api, pedidos, rotas: () => pedidos.map((p) => p.rota) };
}

const TEXTO = 'Oi, {{nome}}! Ainda procura?';
const MODELO = {
  nome: 'domoby_ainda_procurando',
  idioma: 'pt_BR',
  categoria: 'MARKETING',
  texto: TEXTO,
  variaveis: { nome: { fonte: 'primeiro_nome' } },
};
const CAIXA = {
  corpo: {
    message_templates: [
      { name: MODELO.nome, status: 'APPROVED', category: 'MARKETING', language: 'pt_BR', components: [{ type: 'BODY', text: TEXTO }] },
    ],
  },
};
const CONTATO = {
  id: 5,
  phone_number: '+5584999998888',
  contact_inboxes: [{ source_id: '558499998888', inbox: { id: 187 } }],
};
const COM9 = 'GET /contacts/search?q=+5584999998888';
const SEM9 = 'GET /contacts/search?q=+558499998888';
const vazio = { corpo: { payload: [] } };
const achou = { corpo: { payload: [CONTATO] } };

describe('o envio de um membro', () => {
  let tabelas: Record<string, Linha[]>;
  const registros: string[] = [];
  beforeEach(() => {
    registros.length = 0;
    tabelas = {
      listas_disparo: [
        { id: 'L', status: 'disparando', modelo: MODELO, atendimento: { etiquetas_envio: ['disparo'], resposta: { quem: 'ninguem', etiquetas: [] } } },
      ],
      listas_disparo_membros: [
        { id: 'M', lista_id: 'L', nome_cliente: 'ANA SOUZA', telefone: '84999998888', status: 'aguardando_resposta', data_envio: 'agora', interleads_contato_id: null },
      ],
      listas_disparo_eventos: [],
    };
  });
  const membro = () => tabelas.listas_disparo_membros[0];
  const lista = () => tabelas.listas_disparo[0] as { id: string; modelo: unknown; atendimento: unknown; status: string };
  const eventos = () => tabelas.listas_disparo_eventos;
  const disparar = (api: Parameters<typeof dispararPelaInterleads>[1]) =>
    dispararPelaInterleads(bancoFalso(tabelas), api, lista(), membro() as any, (l) => registros.push(l));
  const base = {
    'GET /inboxes/187': CAIXA,
    [COM9]: achou,
    [SEM9]: vazio,
    'GET /contacts/5/conversations': vazio,
    'GET /conversations/77/labels': { corpo: { payload: ['vip'] } },
    'POST /conversations/77/labels': {},
    'POST /conversations': {
      corpo: { id: 77, messages: [{ id: 901, message_type: 1, content: 'Oi, Ana! Ainda procura?' }] },
    },
  };

  it('abre a conversa com o modelo, guarda os números, SOMA as etiquetas e registra', async () => {
    const il = interleadsFalsa(base);
    expect(await disparar(il.api)).toEqual({ ok: true, aviso: undefined });
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations')?.corpo).toEqual({
      inbox_id: 187,
      contact_id: 5,
      source_id: '558499998888',
      status: 'open',
      message: {
        content: 'Oi, Ana! Ainda procura?',
        template_params: {
          name: MODELO.nome,
          category: 'MARKETING',
          language: 'pt_BR',
          processed_params: { body: { nome: 'Ana' } },
        },
      },
    });
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')?.corpo).toEqual({ labels: ['vip', 'disparo'] });
    expect(membro()).toMatchObject({
      status: 'aguardando_resposta',
      interleads_contato_id: 5,
      interleads_conversa_id: 77,
      interleads_mensagem_id: 901,
    });
    expect(eventos()).toHaveLength(1);
    expect(eventos()[0]).toMatchObject({ tipo_evento: 'envio_registrado', descricao: "Modelo 'Ainda procurando' enviado pela Interleads." });
  });

  it('a conversa nova volta sem a mensagem: lê uma vez para achar o número; se a leitura cair, o envio vale assim mesmo', async () => {
    const sem = { ...base, 'POST /conversations': { corpo: { id: 77, messages: [] } } };
    const acha = interleadsFalsa({
      ...sem,
      'GET /conversations/77/messages': { corpo: { payload: [{ id: 901, message_type: 1, content: 'Oi, Ana! Ainda procura?' }] } },
    });
    expect((await disparar(acha.api)).ok).toBe(true);
    expect(membro().interleads_mensagem_id).toBe(901);

    const cai = interleadsFalsa({ ...sem, 'GET /conversations/77/messages': 'cai' });
    expect((await disparar(cai.api)).ok).toBe(true);
    expect(membro()).toMatchObject({ status: 'aguardando_resposta', interleads_conversa_id: 77, interleads_mensagem_id: null });
  });

  it('com conversa aberta na caixa, manda nela (não duplica conversa)', async () => {
    const il = interleadsFalsa({
      ...base,
      'GET /contacts/5/conversations': {
        corpo: { payload: [{ id: 60, inbox_id: 180, status: 'open' }, { id: 70, inbox_id: 187, status: 'resolved' }, { id: 77, inbox_id: 187, status: 'pending' }] },
      },
      'POST /conversations/77/messages': { corpo: { id: 902 } },
    });
    expect((await disparar(il.api)).ok).toBe(true);
    expect(il.rotas()).not.toContain('POST /conversations');
    expect(membro()).toMatchObject({ interleads_conversa_id: 77, interleads_mensagem_id: 902 });
  });

  it('contato que não existe é criado já ligado à caixa; resultado de outro telefone não serve', async () => {
    const il = interleadsFalsa({
      ...base,
      [COM9]: { corpo: { payload: [{ id: 9, phone_number: '+5584999998880' }] } },
      'POST /contacts': { corpo: { payload: { contact: { id: 5 }, contact_inbox: { source_id: 'novo' } } } },
    });
    expect((await disparar(il.api)).ok).toBe(true);
    expect(il.pedidos.find((p) => p.rota === 'POST /contacts')?.corpo).toEqual({
      name: 'ANA SOUZA',
      phone_number: '+5584999998888',
      inbox_id: 187,
    });
  });

  it('contato antigo sem o 9 e fora da caixa: liga à caixa; entre dois, prefere o que já está nela', async () => {
    const antigo = { id: 4, phone_number: '+558499998888', last_activity_at: 999, contact_inboxes: [] };
    const so = interleadsFalsa({
      ...base,
      [COM9]: vazio,
      [SEM9]: { corpo: { payload: [antigo] } },
      'POST /contacts/4/contact_inboxes': { corpo: { source_id: '558499998888' } },
      'GET /contacts/4/conversations': vazio,
    });
    expect((await disparar(so.api)).ok).toBe(true);
    expect(so.pedidos.find((p) => p.rota.endsWith('contact_inboxes'))?.corpo).toEqual({ inbox_id: 187, source_id: '558499998888' });

    const dois = interleadsFalsa({ ...base, [SEM9]: { corpo: { payload: [antigo] } } });
    expect((await disparar(dois.api)).ok).toBe(true);
    expect(membro().interleads_contato_id).toBe(5);
  });

  it('a etiqueta falhou DEPOIS de a mensagem sair: o membro não volta para a fila', async () => {
    const il = interleadsFalsa({ ...base, 'POST /conversations/77/labels': { status: 500 } });
    const r = await disparar(il.api);
    expect(r).toMatchObject({ ok: true, aviso: expect.stringMatching(/etiquetas não foram postas/) });
    expect(membro().status).toBe('aguardando_resposta');
  });

  it.each([
    ['sem chave', base, ''],
    ['chave recusada', { ...base, 'GET /inboxes/187': { status: 401 } }, CHAVE],
    ['modelo que sumiu', { ...base, 'GET /inboxes/187': { corpo: { message_templates: [] } } }, CHAVE],
    ['modelo que perdeu a aprovação', { ...base, 'GET /inboxes/187': { corpo: { message_templates: [{ ...CAIXA.corpo.message_templates[0], status: 'PAUSED' }] } } }, CHAVE],
  ])('%s: o membro volta e a fila PARA sozinha, com a explicação', async (_nome, rotas, chave) => {
    const il = interleadsFalsa(rotas as any, chave);
    const r = await disparar(il.api);
    expect(r).toMatchObject({ ok: false, destino: 'parar_fila' });
    expect(membro()).toMatchObject({ status: 'aguardando_envio', data_envio: null });
    expect(lista().status).toBe('em_andamento');
    expect(eventos()).toHaveLength(1);
    expect(eventos()[0].descricao).toMatch(/^O disparo parou sozinho\./);
    expect(il.rotas().some((x) => x.startsWith('POST'))).toBe(false);
  });

  it('no envio avulso (lista que não está disparando) a falha não muda a lista nem cria evento', async () => {
    lista().status = 'rascunho';
    expect(await disparar(interleadsFalsa(base, '').api)).toMatchObject({ ok: false, mensagem: expect.stringMatching(/falta cadastrar a chave/) });
    expect(lista().status).toBe('rascunho');
    expect(eventos()).toHaveLength(0);
  });

  it('número recusado: o membro é encerrado com o texto da Interleads e a fila segue', async () => {
    const il = interleadsFalsa({ ...base, [COM9]: vazio, 'POST /contacts': { status: 422, corpo: { message: 'Phone number is invalid' } } });
    expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'perder_membro' });
    expect(membro()).toMatchObject({ status: 'perdido', motivo_perda: 'erro_envio_mensagem' });
    expect(lista().status).toBe('disparando');
    expect(eventos()[0].descricao).toContain('Phone number is invalid');
  });

  it('sem nome na lista e o modelo pede o nome: encerra este membro sem chamar a Interleads', async () => {
    membro().nome_cliente = ' ';
    const il = interleadsFalsa(base);
    expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'perder_membro' });
    expect(il.pedidos).toHaveLength(0);
    expect(eventos()[0].descricao).toBe('A mensagem não saiu para 84999998888. Cliente sem nome na lista.');
  });

  it('SESSAO-78: o nome que não parece de pessoa também não sai, quando o modelo usa o nome', async () => {
    membro().nome_cliente = 'Consumidor Final';
    const il = interleadsFalsa(base);
    expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'perder_membro' });
    expect(il.pedidos).toHaveLength(0);
    expect(membro()).toMatchObject({ status: 'perdido', motivo_perda: 'erro_envio_mensagem' });
  });

  describe('SESSAO-78: o modelo do dono com o último pedido', () => {
    const TEXTO_STATUS =
      'Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}. Caso tenha alguma dúvida, é só responder esta mensagem.';
    const STATUS = {
      nome: 'status_atualizado',
      idioma: 'pt_BR',
      categoria: 'UTILITY',
      texto: TEXTO_STATUS,
      variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'pedido_numero' }, 3: { fonte: 'pedido_previsao' } },
    };
    const caixa = {
      corpo: {
        message_templates: [
          { name: 'status_atualizado', status: 'APPROVED', category: 'UTILITY', language: 'pt_BR', components: [{ type: 'BODY', text: TEXTO_STATUS }] },
        ],
      },
    };
    const pedido = (mais: Record<string, unknown> = {}) => ({
      membro_id: 'M',
      numero: 12835,
      situacao: 'Entregue',
      data_pedido: '2026-07-22',
      data_prevista: '2026-07-25',
      total_pedido: '600.00',
      itens: ['Mesa'],
      ...mais,
    });
    beforeEach(() => {
      lista().modelo = STATUS;
    });

    it('lê o pedido NA HORA do envio e manda os valores formatados', async () => {
      tabelas.pedidos_dos_membros = [pedido({ data_prevista: '2026-08-01' })]; // mudou depois de salvar a lista
      const il = interleadsFalsa({ ...base, 'GET /inboxes/187': caixa, 'POST /conversations': { corpo: { id: 77, messages: [{ id: 901, message_type: 1 }] } } });
      expect((await disparar(il.api)).ok).toBe(true);
      const msg = il.pedidos.find((p) => p.rota === 'POST /conversations')?.corpo.message;
      expect(msg.template_params.processed_params).toEqual({ body: { 1: 'Ana', 2: '12835', 3: '01/08/2026' } });
      expect(msg.content).toContain('o seu pedido 12835 foi atualizado para o status: 01/08/2026.');
    });

    it('pedido sem previsão: não sai, o cliente é encerrado e o histórico diz o que faltou', async () => {
      tabelas.pedidos_dos_membros = [pedido({ data_prevista: null })];
      const il = interleadsFalsa({ ...base, 'GET /inboxes/187': caixa });
      expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'perder_membro' });
      expect(il.pedidos).toHaveLength(0);
      expect(membro()).toMatchObject({ status: 'perdido', motivo_perda: 'erro_envio_mensagem' });
      expect(eventos()[0]).toMatchObject({
        tipo_evento: 'erro_envio_mensagem',
        descricao: 'A mensagem não saiu para ANA SOUZA. Sem previsão de entrega no último pedido.',
      });
      expect(lista().status).toBe('disparando');
    });

    it('telefone sem pedido nenhum: não sai', async () => {
      tabelas.pedidos_dos_membros = [pedido({ numero: null, situacao: null, data_pedido: null, data_prevista: null, total_pedido: null, itens: null })];
      const il = interleadsFalsa({ ...base, 'GET /inboxes/187': caixa });
      expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'perder_membro' });
      expect(eventos()[0].descricao).toBe('A mensagem não saiu para ANA SOUZA. Nenhum pedido encontrado para este telefone.');
    });

    it('não deu para ler os pedidos: volta para a fila e tenta no minuto seguinte', async () => {
      tabelas.__erro_rpc = [];
      const il = interleadsFalsa({ ...base, 'GET /inboxes/187': caixa });
      expect(await disparar(il.api)).toMatchObject({ ok: false, destino: 'tentar_depois' });
      expect(membro()).toMatchObject({ status: 'aguardando_envio', data_envio: null });
      expect(il.pedidos).toHaveLength(0);
      expect(lista().status).toBe('disparando');
    });

    it('modelo sem variável do pedido não lê o pedido', async () => {
      lista().modelo = MODELO;
      tabelas.__erro_rpc = []; // se lesse, cairia
      expect((await disparar(interleadsFalsa(base).api)).ok).toBe(true);
    });
  });

  it('recusa numa leitura não perde o cliente', async () => {
    const il = interleadsFalsa({ ...base, [COM9]: { status: 400 } });
    expect(await disparar(il.api)).toMatchObject({ destino: 'parar_fila' });
    expect(membro().status).toBe('aguardando_envio');
  });

  it('limite: volta para a fila e tenta depois, sem parar', async () => {
    const il = interleadsFalsa({ ...base, 'POST /conversations': { status: 429 } });
    expect(await disparar(il.api)).toMatchObject({ destino: 'tentar_depois' });
    expect(membro()).toMatchObject({ status: 'aguardando_envio', interleads_contato_id: null });
    expect(lista().status).toBe('disparando');
  });

  it('caiu no meio do envio e a mensagem TINHA saído: a nova tentativa acha e não manda de novo', async () => {
    const primeira = interleadsFalsa({ ...base, 'POST /conversations': 'cai' });
    expect(await disparar(primeira.api)).toMatchObject({ destino: 'tentar_depois' });
    expect(membro()).toMatchObject({ status: 'aguardando_envio', interleads_contato_id: 5 });

    membro().status = 'aguardando_resposta'; // a fila reivindica de novo
    const segunda = interleadsFalsa({
      ...base,
      'GET /contacts/5/conversations': { corpo: { payload: [{ id: 77, inbox_id: 187, status: 'open' }] } },
      'GET /conversations/77/messages': {
        corpo: { payload: [{ id: 901, message_type: 1, content: 'Oi, Ana! Ainda procura?', created_at: Date.now() / 1000 }] },
      },
    });
    expect((await disparar(segunda.api)).ok).toBe(true);
    expect(segunda.rotas().filter((r) => r === 'POST /conversations' || r.endsWith('/messages') && r.startsWith('POST'))).toEqual([]);
    expect(membro()).toMatchObject({ interleads_conversa_id: 77, interleads_mensagem_id: 901 });
  });

  it('a chave nunca aparece em registro, evento ou resposta, nem se a Interleads a devolver', async () => {
    const il = interleadsFalsa({ ...base, 'POST /conversations': { status: 422, corpo: { error: `token ${CHAVE} inválido` } } });
    const r = await disparar(il.api);
    expect(JSON.stringify([r, registros, tabelas])).not.toContain(CHAVE);
  });
});

describe('a porta da tela', () => {
  const URL_NOSSA = 'https://proj.supabase.co/functions/v1/webhook-interleads';
  const OUTROS = [
    { id: 1, url: 'https://n8n.teste/webhook/x' },
    { id: 2, url: 'https://domoby.interleads.chat/x' },
    { id: 3, url: `${URL_NOSSA}-outra?k=1` },
  ];
  const tabelas = (): Record<string, Linha[]> => ({
    plt_usuarios: [
      { id: 'adm', auth_user_id: 'a-adm', permissoes: ['comercial.listas.mensagem', 'configuracoes.interleads.ver', 'configuracoes.interleads.ligar'], ativo: true },
      { id: 'com', auth_user_id: 'a-com', permissoes: ['comercial.listas.mensagem'], ativo: true },
      { id: 'fab', auth_user_id: 'a-fab', permissoes: [], ativo: true },
      { id: 'ina', auth_user_id: 'a-ina', permissoes: ['comercial.listas.mensagem', 'configuracoes.interleads.ver', 'configuracoes.interleads.ligar'], ativo: false },
    ],
    plt_interleads_config: [],
    plt_logs_atividade: [],
  });
  const pedir = async (quem: string, acao: string, t: Record<string, Linha[]>, api: Parameters<typeof dispararPelaInterleads>[1]) => {
    const r = await tratarPedido('POST', `Bearer ${quem}`, JSON.stringify({ acao }), {
      conferirToken: async (token) => (token ? `a-${token}` : null),
      banco: bancoFalso(t),
      api,
      urlWebhook: URL_NOSSA,
    });
    return { status: r.status, corpo: r.corpo as any };
  };

  it('SESSAO-75: pergunta ao motor — o catálogo é de quem escolhe a mensagem; a ligação, de quem tem Configurações › Interleads', async () => {
    const { api, pedidos } = interleadsFalsa({});
    expect((await pedir('', 'catalogo', tabelas(), api)).status).toBe(401);
    for (const q of ['fab', 'ina', 'ninguem']) expect((await pedir(q, 'catalogo', tabelas(), api)).status).toBe(403);
    for (const a of ['estado', 'ligar_respostas', 'desligar_respostas']) {
      expect((await pedir('com', a, tabelas(), api)).status).toBe(403);
    }
    expect((await pedir('adm', 'apagar_tudo', tabelas(), api)).status).toBe(400);
    expect(pedidos).toHaveLength(0);
  });

  it('o catálogo: modelos, atendentes, times, etiquetas e vendedores casados; a 2ª vez sai da memória', async () => {
    const il = interleadsFalsa({
      'GET /inboxes/187': CAIXA,
      'GET /agents': { corpo: [{ id: 133, name: 'Gabriel', email: 'x@x' }] },
      'GET /teams': { corpo: [{ id: 9, name: 'vendas' }] },
      'GET /labels': { corpo: { payload: [{ title: 'vip', color: '#111111' }] } },
      'GET /custom_attribute_definitions?attribute_model=1': { corpo: [{ attribute_key: 'vendedor', attribute_values: ['gabriel', 'gessica'] }] },
    });
    const r = await pedir('com', 'catalogo', tabelas(), il.api);
    expect(r.corpo).toMatchObject({
      modelos: [{ nome: MODELO.nome, suportado: true }],
      atendentes: [{ id: 133, nome: 'Gabriel' }],
      times: [{ id: 9, nome: 'vendas' }],
      etiquetas: [{ titulo: 'vip', cor: '#111111' }],
      vendedores: [{ valor: 'gabriel', atendente_id: 133 }, { valor: 'gessica' }],
    });
    expect(JSON.stringify(r.corpo)).not.toContain('x@x');
    await pedir('com', 'catalogo', tabelas(), il.api);
    expect(il.pedidos).toHaveLength(5);
  });

  it('sem a chave: diz o que falta em língua de gente', async () => {
    const { api } = interleadsFalsa({}, '');
    expect(await pedir('com', 'catalogo', tabelas(), api)).toEqual({
      status: 409,
      corpo: { mensagem: 'A Interleads ainda não está ligada: falta cadastrar a chave.' },
    });
    expect((await pedir('adm', 'estado', tabelas(), api)).corpo).toMatchObject({ chave: false, chave_ok: false, respostas_ligadas: false });
  });

  it('o estado separa "recusou a chave" de "fora do ar"', async () => {
    for (const [rota, problema] of [[{ status: 401 }, 'chave_recusada'], ['cai', 'fora_do_ar']] as const) {
      const { api } = interleadsFalsa({ 'GET /inboxes/187': rota });
      expect((await pedir('adm', 'estado', tabelas(), api)).corpo).toMatchObject({ chave: true, chave_ok: false, chave_problema: problema });
    }
  });

  it('SESSAO-76c (B-X13): de dentro de um teste do modo espião, ligar e desligar não saem (e nada chega à Interleads)', async () => {
    const t = tabelas();
    t.plt_usuarios.push({ id: 'esp', auth_user_id: 'a-esp', permissoes: ['configuracoes.interleads.ligar', 'comercial.listas.mensagem'], ativo: true, espiao_sessao: 'teste-1' });
    const il = interleadsFalsa({});
    for (const a of ['ligar_respostas', 'desligar_respostas']) {
      const r = await pedir('esp', a, t, il.api);
      expect(r.status).toBe(409);
      expect(r.corpo.mensagem).toBe('No teste, isto não sai do sistema.');
    }
    expect(il.pedidos).toHaveLength(0);
    expect(t.plt_interleads_config).toHaveLength(0);
  });

  it('ligar: cadastra UM webhook, guarda o segredo, registra sem ele e não o devolve', async () => {
    const t = tabelas();
    const il = interleadsFalsa({
      'GET /inboxes/187': CAIXA,
      'GET /webhooks': { corpo: { payload: { webhooks: OUTROS } } },
      'POST /webhooks': { corpo: { payload: { webhook: { id: 50 } } } },
    });
    const r = await pedir('adm', 'ligar_respostas', t, il.api);
    expect(r.corpo).toMatchObject({ respostas_ligadas: true });
    const [config] = t.plt_interleads_config;
    expect(config).toMatchObject({ id: 1, webhook_id: 50, ligado_por: 'adm' });
    expect(config.segredo_webhook).toMatch(/^[0-9a-f]{64}$/);
    expect(il.pedidos.find((p) => p.rota === 'POST /webhooks')?.corpo).toEqual({
      webhook: { url: `${URL_NOSSA}?k=${config.segredo_webhook}`, subscriptions: ['message_created', 'message_updated'] },
    });
    expect(t.plt_logs_atividade).toHaveLength(1);
    expect(JSON.stringify([r, t.plt_logs_atividade])).not.toContain(config.segredo_webhook);
  });

  it('ligar de novo atualiza o nosso; se a Interleads falhar, continua valendo o segredo de antes', async () => {
    const t = tabelas();
    t.plt_interleads_config.push({ id: 1, segredo_webhook: 'velho', webhook_id: 50, ligado_em: 'x', ligado_por: 'adm' });
    const nossos = { corpo: { payload: { webhooks: [...OUTROS, { id: 50, url: `${URL_NOSSA}?k=velho` }] } } };
    const falha = interleadsFalsa({ 'GET /webhooks': nossos, 'PATCH /webhooks/50': { status: 500 } });
    expect((await pedir('adm', 'ligar_respostas', t, falha.api)).status).toBe(502);
    expect(t.plt_interleads_config[0].segredo_webhook).toBe('velho');
    expect(t.plt_logs_atividade).toHaveLength(0);

    const il = interleadsFalsa({ 'GET /inboxes/187': CAIXA, 'GET /webhooks': nossos, 'PATCH /webhooks/50': {} });
    expect((await pedir('adm', 'ligar_respostas', t, il.api)).status).toBe(200);
    expect(il.rotas()).not.toContain('POST /webhooks');
    expect(t.plt_interleads_config[0].segredo_webhook).not.toBe('velho');
  });

  it('desligar apaga SÓ o nosso e o segredo', async () => {
    const t = tabelas();
    t.plt_interleads_config.push({ id: 1, segredo_webhook: 's', webhook_id: 50, ligado_em: 'x', ligado_por: 'adm' });
    const il = interleadsFalsa({
      'GET /inboxes/187': CAIXA,
      'GET /webhooks': { corpo: { payload: { webhooks: [...OUTROS, { id: 50, url: `${URL_NOSSA}?k=s` }] } } },
      'DELETE /webhooks/50': {},
    });
    expect((await pedir('adm', 'desligar_respostas', t, il.api)).corpo).toMatchObject({ respostas_ligadas: false });
    expect(il.rotas().filter((r) => r.startsWith('DELETE'))).toEqual(['DELETE /webhooks/50']);
    expect(t.plt_interleads_config[0].segredo_webhook).toBeNull();
  });
});

describe('o webhook das respostas', () => {
  const ENVIO = '2026-12-10T12:00:00.000Z';
  let t: Record<string, Linha[]>;
  beforeEach(() => {
    t = {
      listas_disparo: [
        { id: 'L', modelo: MODELO, janela_resultado_dias: 7, atendimento: { etiquetas_envio: [], resposta: { quem: 'vendedor', reserva_time_id: 9, reserva_time_nome: 'vendas', etiquetas: ['respondeu'] } } },
        { id: 'VELHA', modelo: null, janela_resultado_dias: 7, atendimento: null },
      ],
      listas_disparo_membros: [
        { id: 'M', lista_id: 'L', telefone: '84999998888', status: 'aguardando_resposta', data_envio: ENVIO, interleads_contato_id: 5, interleads_conversa_id: 77, interleads_mensagem_id: 901 },
      ],
      listas_disparo_eventos: [],
      webhook_eventos_crm: [],
    };
  });
  const evento = (mais: Linha = {}) => ({
    event: 'message_created',
    id: 950,
    message_type: 'incoming',
    private: false,
    created_at: '2026-12-10T13:00:00Z',
    inbox: { id: 187 },
    account: { id: 48 },
    sender: { id: 5, phone_number: '+558499998888' },
    conversation: { id: 77 },
    ...mais,
  });
  const rotas = {
    'GET /contacts/5': { corpo: { payload: { id: 5, custom_attributes: { vendedor: 'gessica' } } } },
    'GET /agents': { corpo: [{ id: 134, name: 'Géssica' }] },
    'POST /conversations/77/assignments': {},
    'GET /conversations/77/labels': vazio,
    'POST /conversations/77/labels': {},
  };
  const montar = (il: ReturnType<typeof interleadsFalsa>) => {
    const tratar = criarWebhook({
      banco: bancoFalso(t),
      api: il.api,
      lerSegredo: async () => 'certo',
      agora: () => new Date('2026-12-10T13:00:05Z'),
    });
    return async (corpo: unknown, k = 'certo') => {
      const r = await tratar('POST', `https://x/webhook-interleads?k=${k}`, JSON.stringify(corpo));
      await r.depois?.();
      return r;
    };
  };
  const membro = (id = 'M') => t.listas_disparo_membros.find((m) => m.id === id)!;

  it('segredo errado ou ausente: 401 e nada gravado', async () => {
    const mandar = montar(interleadsFalsa({}));
    expect((await mandar(evento(), 'errado')).status).toBe(401);
    expect((await mandar(evento(), '')).status).toBe(401);
    expect(membro().status).toBe('aguardando_resposta');
    expect(await segredoConfere('a', 'a')).toBe(true);
    expect(await segredoConfere('a', 'ab')).toBe(false);
  });

  it('o segredo trocado agora vale na hora, e desligado não deixa entrar', async () => {
    let valor: string | null = 'um';
    const confere = criarConferencia(async () => valor);
    expect(await confere('um')).toBe(true);
    valor = 'dois';
    expect(await confere('dois')).toBe(true);
    valor = null;
    expect(await confere('tres')).toBe(false);
  });

  it('a resposta marca "respondeu", registra, e a conversa vai para o vendedor com as etiquetas', async () => {
    const il = interleadsFalsa(rotas);
    expect((await montar(il)(evento())).status).toBe(200);
    expect(membro()).toMatchObject({
      status: 'respondido_aguardando_resultado',
      data_resposta: '2026-12-10T13:00:05.000Z',
      prazo_resultado_limite: '2026-12-17T13:00:05.000Z',
    });
    expect(t.webhook_eventos_crm).toHaveLength(1);
    expect(t.webhook_eventos_crm[0].tipo).toBe('interleads_resposta');
    expect(t.listas_disparo_eventos.map((e) => e.descricao)).toEqual(['Cliente respondeu pelo WhatsApp.']);
    expect(il.pedidos.find((p) => p.rota.endsWith('assignments'))?.corpo).toEqual({ assignee_id: 134 });
    expect(il.pedidos.find((p) => p.rota === 'POST /conversations/77/labels')?.corpo).toEqual({ labels: ['respondeu'] });
  });

  it('o mesmo evento de novo, e as mensagens seguintes, não fazem nada — nem em outra lista mais antiga', async () => {
    t.listas_disparo_membros.push({ ...membro(), id: 'ANTIGO', data_envio: '2026-12-09T12:00:00.000Z' });
    const il = interleadsFalsa(rotas);
    const mandar = montar(il);
    await mandar(evento());
    const pedidos = il.pedidos.length;
    await mandar(evento());
    await mandar(evento({ id: 951 }));
    expect(membro('ANTIGO').status).toBe('aguardando_resposta');
    expect(t.listas_disparo_eventos).toHaveLength(1);
    expect(t.webhook_eventos_crm).toHaveLength(1);
    expect(il.pedidos).toHaveLength(pedidos);
  });

  it('conversa nova (a do envio foi fechada): acha pelo telefone, sem o 9, e guarda a conversa de agora', async () => {
    t.listas_disparo[0].atendimento = null;
    await montar(interleadsFalsa({}))(evento({ conversation: { id: 80 } }));
    expect(membro()).toMatchObject({ status: 'respondido_aguardando_resultado', interleads_conversa_id: 80 });
  });

  it('pelo telefone, lista sem modelo (a do caminho antigo) não é daqui', async () => {
    Object.assign(membro(), { lista_id: 'VELHA', interleads_conversa_id: null });
    await montar(interleadsFalsa({}))(evento());
    expect(membro().status).toBe('aguardando_resposta');
  });

  it('mensagem escrita antes do disparo não é resposta', async () => {
    await montar(interleadsFalsa({}))(evento({ created_at: '2026-12-10T11:00:00Z' }));
    expect(membro().status).toBe('aguardando_resposta');
  });

  it('cliente sem vendedor vai para o time de reserva', async () => {
    const il = interleadsFalsa({ ...rotas, 'GET /contacts/5': { corpo: { payload: { id: 5, custom_attributes: {} } } } });
    await montar(il)(evento());
    expect(il.pedidos.find((p) => p.rota.endsWith('assignments'))?.corpo).toEqual({ team_id: 9 });
  });

  it.each([
    [{ quem: 'pessoa', pessoa_id: 133, pessoa_nome: 'Gabriel' }, { assignee_id: 133 }],
    [{ quem: 'time', time_id: 10 }, { team_id: 10 }],
    [{ quem: 'ninguem' }, undefined],
  ])('quem atende %j', async (resposta, esperado) => {
    t.listas_disparo[0].atendimento = { etiquetas_envio: [], resposta };
    const il = interleadsFalsa(rotas);
    await montar(il)(evento());
    expect(il.pedidos.find((p) => p.rota.endsWith('assignments'))?.corpo).toEqual(esperado);
  });

  it('não conseguiu passar a conversa: continua "respondeu", avisa e ainda põe as etiquetas', async () => {
    t.listas_disparo[0].atendimento = { resposta: { quem: 'pessoa', pessoa_id: 133, pessoa_nome: 'Gabriel', etiquetas: ['respondeu'] } };
    const il = interleadsFalsa({ ...rotas, 'POST /conversations/77/assignments': { status: 500 } });
    await montar(il)(evento());
    expect(membro().status).toBe('respondido_aguardando_resultado');
    expect(t.listas_disparo_eventos[1].descricao).toMatch(/^Não consegui passar a conversa para Gabriel: /);
    expect(il.rotas()).toContain('POST /conversations/77/labels');
  });

  it('a falha de entrega encerra o membro com o motivo, uma vez só', async () => {
    const mandar = montar(interleadsFalsa({}));
    const falha = evento({
      event: 'message_updated',
      id: 901,
      message_type: 'outgoing',
      content_attributes: { external_error: '131026: Message undeliverable' },
    });
    await mandar(falha);
    await mandar(falha);
    expect(membro()).toMatchObject({ status: 'perdido', motivo_perda: 'erro_envio_mensagem' });
    expect(t.listas_disparo_eventos.map((e) => e.descricao)).toEqual(['O WhatsApp não entregou a mensagem: 131026: Message undeliverable']);
    expect(t.webhook_eventos_crm).toHaveLength(1);
  });

  it('o que não interessa não grava nada', async () => {
    const mandar = montar(interleadsFalsa({}));
    for (const e of [{ message_type: 'outgoing' }, { private: true }, { inbox: { id: 180 } }, { event: 'conversation_updated' }]) {
      expect((await mandar(evento(e))).status).toBe(200);
    }
    expect(t.listas_disparo_eventos.length + t.webhook_eventos_crm.length).toBe(0);
  });
});
