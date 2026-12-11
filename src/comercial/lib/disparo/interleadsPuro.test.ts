// @vitest-environment node
// SESSAO-77: as regras puras do disparo pela Interleads (o mesmo arquivo que as
// funções do servidor usam).
import { describe, expect, it } from 'vitest';
import {
  casarVendedor,
  catalogoDeModelos,
  decidirEvento,
  formasDoTelefone,
  lerAtendimento,
  lerModelo,
  montarProcessedParams,
  motivoNaoSuportado,
  nomeLegivel,
  normalizarTelefone,
  primeiroNome,
  somarEtiquetas,
  telefoneE164,
  telefoneValido,
  textoFinal,
  valoresDasVariaveis,
  variaveisDoTexto,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import type { ModeloDaMeta } from '../../../../supabase/functions/_shared/interleads-puro.ts';

describe('telefone', () => {
  it('normaliza com e sem o 55, com e sem o 9º dígito', () => {
    expect(normalizarTelefone('+55 (84) 99999-8888')).toBe('84999998888');
    expect(normalizarTelefone('558499998888')).toBe('8499998888');
    expect(normalizarTelefone('84999998888')).toBe('84999998888');
    // DDD 55 (Santa Maria, RS): 11 dígitos começando por 55 não é o DDI
    expect(normalizarTelefone('55999998888')).toBe('55999998888');
    expect(normalizarTelefone(null)).toBe('');
  });
  it('vira +55… para a Interleads', () => {
    expect(telefoneE164('84999998888')).toBe('+5584999998888');
    expect(telefoneE164('+5584999998888')).toBe('+5584999998888');
  });
  it('dá as duas formas do celular, a dele primeiro', () => {
    expect(formasDoTelefone('84999998888')).toEqual(['84999998888', '8499998888']);
    expect(formasDoTelefone('+558499998888')).toEqual(['8499998888', '84999998888']);
  });
  it('num fixo não inventa o 9 (seria o celular de outra pessoa)', () => {
    expect(formasDoTelefone('8432221111')).toEqual(['8432221111']);
  });
  it('recusa telefone incompleto', () => {
    expect(telefoneValido('84999998888')).toBe(true);
    expect(telefoneValido('8432221111')).toBe(true);
    expect(telefoneValido('99998888')).toBe(false);
    expect(telefoneValido('')).toBe(false);
  });
});

describe('modelo', () => {
  it('acha as variáveis com nome e numeradas, sem repetir', () => {
    expect(variaveisDoTexto('Oi, {{nome}}! Seu {{ produto }}, {{nome}}')).toEqual(['nome', 'produto']);
    expect(variaveisDoTexto('Oi, {{1}}! Pedido {{2}}')).toEqual(['1', '2']);
    expect(variaveisDoTexto('Sem nada')).toEqual([]);
  });
  it('monta os valores, o texto final e o formato do envio', () => {
    const modelo = {
      texto: 'Oi, {{1}} ({{2}})! {{3}}',
      variaveis: {
        '1': { fonte: 'primeiro_nome' as const },
        '2': { fonte: 'nome_completo' as const },
        '3': { fonte: 'texto' as const, valor: ' Até\n dia 20 ' },
      },
    };
    const valores = valoresDasVariaveis(modelo, ' ANA  souza ');
    expect(valores).toEqual({ '1': 'Ana', '2': 'ANA souza', '3': 'Até dia 20' });
    expect(textoFinal(modelo.texto, valores)).toBe('Oi, Ana (ANA souza)! Até dia 20');
    expect(montarProcessedParams(valores)).toEqual({ body: valores });
  });
  it('o modelo de teste do dono, status_atualizado: suportado, três variáveis numeradas e o envio certo', () => {
    const texto =
      'Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}. Caso tenha alguma dúvida, é só responder esta mensagem.';
    const [m] = catalogoDeModelos([
      { name: 'status_atualizado', status: 'APPROVED', category: 'UTILITY', language: 'pt_BR', components: [{ type: 'BODY', text: texto }] },
    ]);
    expect(m).toEqual({
      nome: 'status_atualizado',
      nome_legivel: 'Status atualizado',
      idioma: 'pt_BR',
      categoria: 'UTILITY',
      texto,
      variaveis: ['1', '2', '3'],
      botoes: [],
      suportado: true,
    });
    const modelo = lerModelo({
      ...m,
      variaveis: { '1': { fonte: 'primeiro_nome' }, '2': { fonte: 'texto', valor: 'TESTE-01' }, '3': { fonte: 'texto', valor: 'em produção' } },
    })!;
    const valores = valoresDasVariaveis(modelo, 'ANA SOUZA');
    expect(textoFinal(texto, valores)).toBe(
      'Olá, Ana. Passando para informar que o seu pedido TESTE-01 foi atualizado para o status: em produção. Caso tenha alguma dúvida, é só responder esta mensagem.',
    );
    expect(montarProcessedParams(valores)).toEqual({ body: { '1': 'Ana', '2': 'TESTE-01', '3': 'em produção' } });
  });
  it('um nome com "$&" não estraga o texto, e a variável sem valor continua à vista', () => {
    expect(textoFinal('Oi, {{nome}}! {{x}}', { nome: '$& $1', x: '' })).toBe('Oi, $& $1! {{x}}');
  });
  it('nome legível', () => {
    expect(nomeLegivel('domoby_ainda_procurando')).toBe('Ainda procurando');
    expect(nomeLegivel('promo')).toBe('Promo');
  });

  const corpo = { type: 'BODY', text: 'Oi, {{nome}}!' };
  const meta = (...extras: NonNullable<ModeloDaMeta['components']>): ModeloDaMeta => ({
    name: 'domoby_x',
    status: 'APPROVED',
    category: 'MARKETING',
    language: 'pt_BR',
    components: [corpo, ...extras],
  });
  it('aceita corpo de texto, título e rodapé fixos e botões fixos', () => {
    expect(
      motivoNaoSuportado(
        meta({ type: 'HEADER', format: 'TEXT', text: 'Domoby' }, { type: 'FOOTER', text: 'Domoby' }, {
          type: 'BUTTONS',
          buttons: [{ type: 'QUICK_REPLY', text: 'Quero' }, { type: 'URL', url: 'https://domoby.com.br' }],
        }),
      ),
    ).toBeNull();
  });
  it.each([
    ['imagem', meta({ type: 'HEADER', format: 'IMAGE' }), /imagem/],
    ['localização', meta({ type: 'HEADER', format: 'LOCATION' }), /localização/],
    ['variável no título', meta({ type: 'HEADER', format: 'TEXT', text: 'Oi {{1}}' }), /título/],
    ['botão com variável', meta({ type: 'BUTTONS', buttons: [{ type: 'URL', url: 'https://x/{{1}}' }] }), /botão que muda/],
    ['botão de Pix', meta({ type: 'BUTTONS', buttons: [{ type: 'ORDER_DETAILS' }] }), /tipo de botão/],
    ['carrossel', meta({ type: 'CAROUSEL' }), /carrossel/],
    ['sem corpo', { ...meta(), components: [] }, /sem texto/],
    ['não aprovado', { ...meta(), status: 'REJECTED' }, /aprovado/],
  ])('não aceita ainda: %s, e diz por quê', (_nome, modelo, motivo) => {
    expect(motivoNaoSuportado(modelo)).toMatch(motivo);
  });
  it('o catálogo só traz aprovados, os que dá para usar primeiro', () => {
    const c = catalogoDeModelos([
      { ...meta({ type: 'CAROUSEL' }), name: 'domoby_a' },
      { ...meta(), name: 'domoby_b' },
      { ...meta(), name: 'domoby_c', status: 'PENDING' },
    ]);
    expect(c.map((m) => [m.nome, m.suportado])).toEqual([['domoby_b', true], ['domoby_a', false]]);
    expect(c[0]).toMatchObject({ nome_legivel: 'B', variaveis: ['nome'], categoria: 'MARKETING', idioma: 'pt_BR' });
    expect(c[0]).not.toHaveProperty('motivo');
  });
  it('lê o modelo gravado desconfiando', () => {
    const bom = { nome: 'm', idioma: 'pt_BR', categoria: 'MARKETING', texto: 'Oi, {{nome}}', variaveis: { nome: { fonte: 'primeiro_nome' } } };
    expect(lerModelo(bom)).toEqual(bom);
    expect(lerModelo(null)).toBeNull();
    expect(lerModelo({ ...bom, variaveis: {} })).toBeNull();
    expect(lerModelo({ ...bom, variaveis: { nome: { fonte: 'texto', valor: ' ' } } })).toBeNull();
    expect(lerModelo({ ...bom, texto: 'Oi, {{constructor}}' })).toBeNull();
  });
});

describe('nome e vendedor', () => {
  it('primeiro nome com a inicial maiúscula', () => {
    expect(primeiroNome('  ÉRICA   maria ')).toBe('Érica');
    expect(primeiroNome('joão')).toBe('João');
    expect(primeiroNome(null)).toBe('');
  });
  const atendentes = [{ id: 133, nome: 'Gabriel Lima' }, { id: 134, nome: 'Géssica' }, { id: 1, nome: 'Ana A' }, { id: 2, nome: 'Ana B' }];
  it('casa pelo primeiro nome, sem acento nem maiúscula', () => {
    expect(casarVendedor('gabriel', atendentes)?.id).toBe(133);
    expect(casarVendedor('GESSICA', atendentes)?.id).toBe(134);
  });
  it('não adivinha: sem vendedor, desconhecido ou dois iguais', () => {
    for (const v of [undefined, '', 'pedro', 'ana', 5]) expect(casarVendedor(v, atendentes)).toBeNull();
  });
});

describe('atendimento e etiquetas', () => {
  it('nulo ou estranho vira ninguém, sem etiquetas', () => {
    for (const v of [null, [], 'x', { resposta: { quem: 'todos', etiquetas: 'a' } }]) {
      expect(lerAtendimento(v)).toMatchObject({ etiquetas_envio: [], resposta: { quem: 'ninguem', etiquetas: [] } });
    }
  });
  it('soma sem repetir', () => {
    expect(somarEtiquetas(['vip', 'a'], ['a', 'disparo'])).toEqual(['vip', 'a', 'disparo']);
  });
});

describe('o que fazer com cada evento do webhook', () => {
  const entrada = {
    event: 'message_created',
    id: 900,
    message_type: 'incoming',
    private: false,
    created_at: '2026-12-10T12:00:00Z',
    account: { id: 48 },
    inbox: { id: 187 },
    sender: { id: 5, phone_number: '+558499998888' },
    conversation: { id: 77, inbox_id: 187 },
  };
  const decidir = (e: unknown) => decidirEvento(e, 48, 187);

  it('a resposta do cliente: a conversa, o contato e o telefone', () => {
    expect(decidir(entrada)).toEqual({
      tipo: 'resposta',
      conversaId: 77,
      contatoId: 5,
      telefone: '8499998888',
      quando: new Date('2026-12-10T12:00:00Z'),
    });
  });
  it('sem o telefone no remetente, usa o da conversa', () => {
    const e = { ...entrada, sender: { id: 5 }, conversation: { id: 77, meta: { sender: { phone_number: '+5584999998888' } } } };
    expect(decidir(e)).toMatchObject({ tipo: 'resposta', telefone: '84999998888' });
  });
  it.each([
    ['saída de atendente', { ...entrada, message_type: 'outgoing' }],
    ['nota privada', { ...entrada, private: true }],
    ['outra caixa', { ...entrada, inbox: { id: 180 } }],
    ['outra conta', { ...entrada, account: { id: 1 } }],
    ['evento desconhecido', { ...entrada, event: 'conversation_created' }],
    ['lixo', 'oi'],
    ['nada', null],
  ])('ignora: %s', (_nome, evento) => {
    expect(decidir(evento).tipo).toBe('ignorar');
  });

  const mudou = { ...entrada, event: 'message_updated', message_type: 'outgoing' };
  it('a falha de entrega, venha o estado de onde vier', () => {
    const motivo = '131026: Message undeliverable';
    expect(decidir({ ...mudou, status: 'failed', content_attributes: { external_error: motivo } })).toEqual({
      tipo: 'falha',
      mensagemId: 900,
      motivo,
    });
    expect(decidir({ ...mudou, conversation: { id: 77, messages: [{ id: 900, status: 'failed' }] } }).tipo).toBe('falha');
    expect(decidir({ ...mudou, content_attributes: { external_error: motivo } }).tipo).toBe('falha');
  });
  it('entregue ou lida não é falha', () => {
    expect(decidir({ ...mudou, status: 'delivered' }).tipo).toBe('ignorar');
    expect(decidir({ ...mudou, status: 'read', content_attributes: { external_error: 'velho' } }).tipo).toBe('ignorar');
    expect(decidir(mudou).tipo).toBe('ignorar');
  });
});
