// @vitest-environment node
// SESSAO-78: as variáveis com o último pedido do cliente, a regra do "nome de
// pessoa" e o aviso da lista (o mesmo arquivo de regras que o servidor usa).
import { describe, expect, it } from 'vitest';
import {
  FONTES,
  faltasParaEnviar,
  formatarData,
  formatarProdutos,
  formatarValor,
  lerModelo,
  motivoDoNome,
  pareceNomeDePessoa,
  textoFinal,
  usaPedido,
  valoresDasVariaveis,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import type { PedidoDoMembro, Variavel } from '../../../../supabase/functions/_shared/interleads-puro.ts';
import { linhaNaoRecebem, linhasDoAviso, membroDaPrevia, problemasDaLista } from './pedidosDaLista';

/** O modelo de teste do dono (status_atualizado), como está na Meta. */
const TEXTO =
  'Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}. Caso tenha alguma dúvida, é só responder esta mensagem.';
const modelo = (variaveis: Record<string, Variavel>, texto = TEXTO) => ({
  nome: 'status_atualizado',
  idioma: 'pt_BR',
  categoria: 'UTILITY',
  texto,
  variaveis,
});
const STATUS = modelo({ 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'pedido_numero' }, 3: { fonte: 'pedido_situacao' } });
/** A referência conferida em 09/12: o número de teste do dono tem o 12835. */
const PEDIDO: PedidoDoMembro = {
  numero: 12835,
  situacao: 'Entregue',
  data_pedido: '2026-07-22',
  data_prevista: '2026-07-25',
  total_pedido: '600.00',
  itens: ['Mesa Lisboa'],
};

describe('as opções novas da variável', () => {
  it('a tela oferece as seis do pedido, além do nome e do texto fixo', () => {
    expect(FONTES.map((f) => f.rotulo)).toEqual([
      'Primeiro nome no sistema',
      'Nome completo no sistema',
      'Primeiro nome na Interleads',
      'Nome completo na Interleads',
      'Número do último pedido',
      'Situação do último pedido',
      'Data do último pedido',
      'Previsão de entrega do último pedido',
      'Valor do último pedido',
      'Produtos do último pedido',
      // SESSAO-84: a data contada do dia do envio, logo antes do texto fixo
      'Data (a partir do dia do envio)',
      'Texto fixo',
    ]);
  });

  it('o modelo do dono vira a frase da prévia', () => {
    const valores = valoresDasVariaveis(STATUS, 'WAGNER COSTA', PEDIDO);
    expect(valores).toEqual({ 1: 'Wagner', 2: '12835', 3: 'Entregue' });
    expect(textoFinal(STATUS.texto, valores)).toContain('o seu pedido 12835 foi atualizado para o status: Entregue.');
  });

  it('cada formato', () => {
    const tudo = modelo(
      {
        a: { fonte: 'pedido_data' },
        b: { fonte: 'pedido_previsao' },
        c: { fonte: 'pedido_valor' },
        d: { fonte: 'pedido_produtos' },
      },
      '{{a}} {{b}} {{c}} {{d}}',
    );
    expect(valoresDasVariaveis(tudo, 'Ana', PEDIDO)).toEqual({ a: '22/07/2026', b: '25/07/2026', c: 'R$ 600,00', d: 'Mesa Lisboa' });
    expect(formatarData('2026-12-01')).toBe('01/12/2026');
    expect(formatarData(null)).toBe('');
    expect(formatarValor(1234.5)).toBe('R$ 1.234,50');
    expect(formatarValor('1234567.891')).toBe('R$ 1.234.567,89');
    expect(formatarValor(0)).toBe('R$ 0,00');
    expect(formatarValor(null)).toBe('');
    expect(formatarValor('abc')).toBe('');
    // sem o espaço invisível do formatador do navegador
    expect(formatarValor(600)).not.toContain(String.fromCharCode(160));
  });

  it('produtos: até 2 nomes, ", " e "e mais N"; o mesmo produto não repete', () => {
    expect(formatarProdutos(['Mesa'])).toBe('Mesa');
    expect(formatarProdutos(['Mesa', 'Cadeira'])).toBe('Mesa, Cadeira');
    expect(formatarProdutos(['Mesa', 'Cadeira', 'Banco'])).toBe('Mesa, Cadeira e mais 1');
    expect(formatarProdutos(['Mesa', 'Cadeira', 'Cadeira', 'Banco', 'Nicho'])).toBe('Mesa, Cadeira e mais 2');
    expect(formatarProdutos([])).toBe('');
    expect(formatarProdutos(null)).toBe('');
  });

  it('as regras da Meta: sem quebra de linha, sem tabulação, sem mais de 4 espaços seguidos', () => {
    const sujo: PedidoDoMembro = {
      ...PEDIDO,
      situacao: 'Preparando\n\tenvio',
      itens: ['Mesa     Lisboa\n', '\tCadeira  Alta'],
    };
    const m = modelo({ 1: { fonte: 'pedido_situacao' }, 2: { fonte: 'pedido_produtos' }, 3: { fonte: 'texto', valor: 'a\n\nb     c' } });
    const valores = valoresDasVariaveis(m, 'Ana', sujo);
    expect(valores).toEqual({ 1: 'Preparando envio', 2: 'Mesa Lisboa, Cadeira Alta', 3: 'a b c' });
    for (const v of Object.values(valores)) expect(v).not.toMatch(/[\n\t]| {5,}/);
    expect(valoresDasVariaveis(modelo({ 1: { fonte: 'nome_completo' } }, '{{1}}'), ' ANA \n  SOUZA\t', null)[1]).toBe('ANA SOUZA');
  });

  it('a lista grava as fontes novas e o servidor as aceita', () => {
    expect(lerModelo(STATUS)).not.toBeNull();
    expect(lerModelo(modelo({ 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'pedido_inventado' as never }, 3: { fonte: 'texto', valor: 'x' } }))).toBeNull();
    expect(usaPedido(STATUS)).toBe(true);
    expect(usaPedido(modelo({ 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'texto', valor: 'a' }, 3: { fonte: 'texto', valor: 'b' } }))).toBe(false);
  });
});

describe('quando falta o dado, a mensagem não sai', () => {
  it('sem pedido para o telefone', () => {
    expect(faltasParaEnviar(STATUS, 'Ana', null)).toEqual(['Nenhum pedido encontrado para este telefone']);
  });
  it('pedido sem previsão de entrega', () => {
    const m = modelo({ 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'pedido_numero' }, 3: { fonte: 'pedido_previsao' } });
    expect(faltasParaEnviar(m, 'Ana', { ...PEDIDO, data_prevista: null })).toEqual(['Sem previsão de entrega no último pedido']);
  });
  it('cada dado que falta, em língua de gente', () => {
    const vazio: PedidoDoMembro = { numero: 1, situacao: null, data_pedido: null, data_prevista: null, total_pedido: null, itens: [] };
    const m = modelo(
      { a: { fonte: 'pedido_situacao' }, b: { fonte: 'pedido_data' }, c: { fonte: 'pedido_valor' }, d: { fonte: 'pedido_produtos' } },
      '{{a}}{{b}}{{c}}{{d}}',
    );
    expect(faltasParaEnviar(m, 'Ana', vazio)).toEqual([
      'Sem situação no último pedido',
      'Sem data no último pedido',
      'Sem valor no último pedido',
      'Sem produtos no último pedido',
    ]);
  });
  it('o nome só conta quando o modelo usa o nome', () => {
    expect(faltasParaEnviar(STATUS, '  ', PEDIDO)).toEqual(['Cliente sem nome na lista']);
    expect(faltasParaEnviar(STATUS, '123', PEDIDO)).toEqual(['O nome não tem letras']);
    const semNome = modelo({ 1: { fonte: 'texto', valor: 'cliente' }, 2: { fonte: 'pedido_numero' }, 3: { fonte: 'pedido_situacao' } });
    expect(faltasParaEnviar(semNome, '123', PEDIDO)).toEqual([]);
  });
  it('tudo certo: nada falta', () => {
    expect(faltasParaEnviar(STATUS, 'Ana', PEDIDO)).toEqual([]);
  });
});

describe('a regra do "nome de pessoa"', () => {
  it.each([
    'Ana',
    'Maria da Silva',
    'JOSÉ CARLOS',
    'João Pedro Ávila',
    "D'Ávila Souza",
    'Bia',
    'Ana Clara 2ª via',
  ])('"%s" parece nome de pessoa', (nome) => {
    expect(pareceNomeDePessoa(nome)).toBe(true);
  });
  it.each([
    [null, 'Sem nome'],
    ['', 'Sem nome'],
    ['   ', 'Sem nome'],
    ['123', 'O nome não tem letras'],
    ['(84) 99999-0000', 'O nome não tem letras'],
    ['ana@gmail.com', 'O nome parece um e-mail'],
    ['Ana 84999990000', 'O nome tem um número de telefone'],
    ['Ana 8499-9990', 'O nome tem um número de telefone'],
    ['J', 'O nome tem só uma ou duas letras'],
    ['AB', 'O nome tem só uma ou duas letras'],
    ['A. B.', 'O nome tem só uma ou duas letras'],
    ['Cliente', 'O nome não parece de pessoa'],
    ['CLIENTE 123', 'O nome não parece de pessoa'],
    ['Consumidor Final', 'O nome não parece de pessoa'],
    ['consumidor', 'O nome não parece de pessoa'],
    ['TESTE AGENTE', 'O nome não parece de pessoa'],
    ['Teste', 'O nome não parece de pessoa'],
    ['null', 'O nome não parece de pessoa'],
    ['undefined', 'O nome não parece de pessoa'],
    ['Sem nome', 'O nome não parece de pessoa'],
    ['Não informado', 'O nome não parece de pessoa'],
    ['Desconhecido', 'O nome não parece de pessoa'],
  ])('%j não parece: %s', (nome, motivo) => {
    expect(motivoDoNome(nome)).toBe(motivo);
  });
});

describe('o aviso do topo da lista', () => {
  const membros = [
    { id: 'a', nome_cliente: 'Ana Souza', status: 'aguardando_envio' },
    { id: 'b', nome_cliente: '123', status: 'aguardando_envio' },
    { id: 'c', nome_cliente: '', status: 'aguardando_envio' },
    { id: 'd', nome_cliente: 'Davi', status: 'aguardando_envio' },
    { id: 'e', nome_cliente: 'Cliente', status: 'ganho' }, // já recebeu: não muda mais, fora da conta
  ];
  const pedidos = { a: PEDIDO, b: PEDIDO, c: null, d: null };

  it('conta nomes, dados do pedido e quem não recebe', () => {
    const p = problemasDaLista(membros, STATUS, pedidos);
    expect(p.semNome).toEqual(['b', 'c']);
    expect(p.semDados).toEqual(['c', 'd']);
    expect(p.naoRecebem).toEqual(['b', 'c', 'd']);
    expect(p.motivos).toEqual({
      b: ['O nome não tem letras'],
      c: ['Sem nome', 'Nenhum pedido encontrado para este telefone'],
      d: ['Nenhum pedido encontrado para este telefone'],
    });
    expect(linhasDoAviso(p)).toEqual([
      '2 clientes desta lista estão sem nome ou com um nome que não parece de pessoa',
      '2 clientes sem os dados do pedido que o modelo usa',
    ]);
    expect(linhaNaoRecebem(p.naoRecebem.length)).toBe('3 clientes não vão receber: estão sem nome ou sem os dados do pedido');
  });

  it('sem os pedidos lidos ainda: só a linha do nome, e a conta de quem não recebe espera', () => {
    const p = problemasDaLista(membros, STATUS, undefined);
    expect(p.semNome).toEqual(['b', 'c']);
    expect(p.semDados).toEqual([]);
    expect(p.naoRecebem).toEqual([]);
  });

  it('modelo sem nome nem pedido: o nome estranho aparece, mas recebe', () => {
    const fixo = modelo({ 1: { fonte: 'texto', valor: 'cliente' }, 2: { fonte: 'texto', valor: 'x' }, 3: { fonte: 'texto', valor: 'y' } });
    const p = problemasDaLista(membros, fixo, undefined);
    expect(p.semNome).toEqual(['b', 'c']);
    expect(p.naoRecebem).toEqual([]);
    expect(linhasDoAviso(p)).toHaveLength(1);
  });

  it('singular e sem aviso', () => {
    expect(linhasDoAviso({ semNome: ['x'], semDados: ['y'] })).toEqual([
      '1 cliente desta lista está sem nome ou com um nome que não parece de pessoa',
      '1 cliente sem os dados do pedido que o modelo usa',
    ]);
    expect(linhasDoAviso({ semNome: [], semDados: [] })).toEqual([]);
    expect(linhaNaoRecebem(0)).toBeNull();
    expect(linhaNaoRecebem(1)).toBe('1 cliente não vai receber: está sem nome ou sem os dados do pedido');
  });

  it('a prévia usa o primeiro membro que tem todos os dados', () => {
    const ordem = [membros[2], membros[1], membros[3], membros[0]];
    expect(membroDaPrevia(ordem, STATUS, pedidos)?.id).toBe('a');
    expect(membroDaPrevia(ordem, null, pedidos)?.id).toBe('c');
    expect(membroDaPrevia([membros[2]], STATUS, pedidos)?.id).toBe('c');
    expect(membroDaPrevia([], STATUS, pedidos)).toBeNull();
  });
});
