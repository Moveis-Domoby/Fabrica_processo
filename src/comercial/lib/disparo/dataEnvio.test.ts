// @vitest-environment node
// SESSAO-84 · a variável "Data" (D, D+1… contada do dia do envio) e o aviso do
// domingo. O relógio é sempre fixo; a Interleads e o banco são falsos: nenhuma
// mensagem sai daqui.
import { describe, expect, it } from 'vitest';
import {
  avisosDoDisparo,
  dataPorExtenso,
  diaDoEnvio,
  diasDoDisparo,
  domingosPrometidos,
  hojeNaFabrica,
  opcoesDeDia,
  ritmoRealMs,
  valorDaDataDoEnvio,
} from '../../../../supabase/functions/_shared/data-envio-puro.ts';
import {
  FONTES,
  diasDoModelo,
  faltasParaEnviar,
  lerModelo,
  textoFinal,
  valoresDasVariaveis,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import {
  FONTES_VESPERA,
  lerConfigAviso,
  lerModeloVespera,
  problemasParaLigar,
  valoresDaVespera,
} from '../../../../supabase/functions/_shared/aviso-entrega-puro.ts';
import { criarInterleads } from '../../../../supabase/functions/_shared/interleads.ts';
import { dispararPelaInterleads, mandarModelo } from '../../../../supabase/functions/_shared/enviar-modelo.ts';
import { rodadaDeAvisos } from '../../../../supabase/functions/_shared/aviso-entrega.ts';
import { destinoDoAviso } from '@/notificacoes/api';
import { hojeNaFabrica as hojeDaTela } from '@/rotas/diaDaEntrega';

/** Uma hora de Natal (UTC−3) em milissegundos. */
const natal = (iso: string) => Date.parse(`${iso}-03:00`);

describe('a conta do dia (o fuso de Natal)', () => {
  it('com o relógio em 15/12/2026, 10h: D, D+1 e D+30', () => {
    const t = natal('2026-12-15T10:00:00');
    expect(valorDaDataDoEnvio(0, t)).toBe('terça-feira (15/12)');
    expect(valorDaDataDoEnvio(1, t)).toBe('quarta-feira (16/12)');
    expect(valorDaDataDoEnvio(30, t)).toBe('quinta-feira (14/01)');
  });

  it('23h59 ainda é o dia; 00h01 já é o seguinte; às 21h30 (o UTC já virou) continua o dia de Natal', () => {
    expect(diaDoEnvio(0, natal('2026-12-15T23:59:00'))).toBe('2026-12-15');
    expect(diaDoEnvio(0, natal('2026-12-16T00:01:00'))).toBe('2026-12-16');
    const t = natal('2026-12-15T21:30:00');
    expect(new Date(t).toISOString().slice(0, 10)).toBe('2026-12-16'); // o UTC já é 16
    expect(diaDoEnvio(0, t)).toBe('2026-12-15');
    expect(diaDoEnvio(1, t)).toBe('2026-12-16');
  });

  it('virada de mês, de ano e o 29/02 do ano bissexto', () => {
    expect(diaDoEnvio(1, natal('2026-11-30T12:00:00'))).toBe('2026-12-01');
    expect(diaDoEnvio(1, natal('2026-12-31T12:00:00'))).toBe('2027-01-01');
    expect(diaDoEnvio(1, natal('2028-02-28T12:00:00'))).toBe('2028-02-29');
    expect(dataPorExtenso('2028-02-29')).toBe('terça-feira (29/02)');
    expect(diaDoEnvio(1, natal('2027-02-28T12:00:00'))).toBe('2027-03-01');
  });

  it('a tela e o servidor usam a mesma conta do "hoje"', () => {
    const t = natal('2026-12-15T21:30:00');
    expect(hojeDaTela(t)).toBe(hojeNaFabrica(t));
  });

  it('as opções do "Qual dia": D a D+30, com o dia calculado ao lado', () => {
    const o = opcoesDeDia(natal('2026-12-15T10:00:00'));
    expect(o).toHaveLength(31);
    expect(o.slice(0, 4).map((x) => x.rotulo)).toEqual([
      'D (Hoje) · ter 15/12',
      'D+1 (Amanhã) · qua 16/12',
      'D+2 (Depois de amanhã) · qui 17/12',
      'D+3 · sex 18/12',
    ]);
    expect(o[30]).toEqual({ valor: '30', rotulo: 'D+30 · qui 14/01' });
  });

  it('sem dia de envio (lista encerrada ou sem ninguém aguardando), a prévia mostra "D+1 do dia do envio"', () => {
    expect(valorDaDataDoEnvio(1, null)).toBe('D+1 do dia do envio');
    expect(valorDaDataDoEnvio(0, null)).toBe('D do dia do envio');
  });
});

const TEXTO = 'Oi, {{1}}! Sua entrega vai até {{2}} e o prazo é {{3}}.';
const comData = (dias: unknown, dias3: unknown = 2) => ({
  nome: 'domoby_entrega_amanha',
  idioma: 'pt_BR',
  categoria: 'UTILITY',
  texto: TEXTO,
  variaveis: { '1': { fonte: 'primeiro_nome' }, '2': { fonte: 'data_envio', dias }, '3': { fonte: 'data_envio', dias: dias3 } },
});

describe('a variável no disparo do Comercial', () => {
  it('aparece na lista logo antes de "Texto fixo"', () => {
    const i = FONTES.findIndex((f) => f.valor === 'data_envio');
    expect(FONTES[i].rotulo).toBe('Data (a partir do dia do envio)');
    expect(FONTES[i + 1].valor).toBe('texto');
  });

  it('a leitura desconfiada: o dia é inteiro de 0 a 30 (fora disso, o modelo é inválido)', () => {
    expect(lerModelo(comData(0))).not.toBeNull();
    expect(lerModelo(comData(30))).not.toBeNull();
    for (const ruim of [undefined, -1, 31, 1.5, '1', null]) expect(lerModelo(comData(ruim))).toBeNull();
    // gravar, fechar e abrir de novo: o dia escolhido volta
    expect(lerModelo(comData(1))?.variaveis['2']).toEqual({ fonte: 'data_envio', dias: 1 });
  });

  it('várias variáveis de data com dias diferentes; sai sempre a data, nunca "hoje"/"amanhã"', () => {
    const m = lerModelo(comData(1, 3))!;
    const t = natal('2026-12-15T10:00:00');
    const texto = textoFinal(m.texto, valoresDasVariaveis(m, 'ANA SOUZA', null, null, t));
    expect(texto).toBe('Oi, Ana! Sua entrega vai até quarta-feira (16/12) e o prazo é sexta-feira (18/12).');
    expect(texto).not.toMatch(/hoje|amanhã/i);
    expect(diasDoModelo(m)).toEqual([1, 3]);
    expect(faltasParaEnviar(m, 'ANA SOUZA', null)).toEqual([]);
  });

  it('modelo com as variáveis de antes: o mesmo texto de antes, qualquer que seja a hora', () => {
    const antigo = lerModelo({ ...comData(1), texto: 'Oi, {{1}}!', variaveis: { '1': { fonte: 'primeiro_nome' } } })!;
    expect(textoFinal(antigo.texto, valoresDasVariaveis(antigo, 'ANA', null, null, natal('2026-12-19T10:00:00')))).toBe('Oi, Ana!');
    expect(diasDoModelo(antigo)).toEqual([]);
  });
});

describe('a variável na mensagem da véspera', () => {
  const vespera = (dias: unknown) => ({
    nome: 'domoby_vespera',
    idioma: 'pt_BR',
    categoria: 'UTILITY',
    texto: 'Entrega em {{1}}; responda até {{2}}.',
    variaveis: { '1': { fonte: 'entrega_data' }, '2': { fonte: 'data_envio', dias } },
    botoes: [{ titulo: 'Confirmo', acao: 'confirma' }],
  });

  it('aparece na lista logo antes de "Texto fixo"', () => {
    const i = FONTES_VESPERA.findIndex((f) => f.valor === 'data_envio');
    expect(FONTES_VESPERA[i + 1].valor).toBe('texto');
  });

  it('a leitura da véspera NÃO joga fora o dia (e recusa o dia inválido)', () => {
    expect(lerModeloVespera(vespera(1))?.variaveis['2']).toEqual({ fonte: 'data_envio', dias: 1 });
    expect(lerModeloVespera(vespera(31))).toBeNull();
    expect(lerConfigAviso({ modelo: vespera(2) }).modelo?.variaveis['2'].dias).toBe(2);
  });

  it('a data conta do envio; a {Data} da entrega continua a da entrega', () => {
    const m = lerModeloVespera(vespera(0))!;
    const v = valoresDaVespera(m, {
      cliente_nome: 'Ana',
      numeros: [1],
      dia_entrega: '2026-12-16',
      janela_inicio: '08:30',
      janela_fim: '12:30',
      endereco_curto: null,
      agora_ms: natal('2026-12-15T18:15:00'),
    });
    expect(v).toEqual({ '1': 'quarta-feira (16/12)', '2': 'terça-feira (15/12)' });
  });

  it('ligar com a data sem o dia é recusado', () => {
    const c = lerConfigAviso({ situacao: 'desligada' });
    c.modelo = { ...lerModeloVespera(vespera(1))!, variaveis: { '1': { fonte: 'entrega_data' }, '2': { fonte: 'data_envio' } } };
    expect(problemasParaLigar(c, 'producao')).toContain('Escolha o dado de cada variável do modelo.');
  });
});

describe('o domingo e a meia-noite', () => {
  const sab = natal('2026-12-19T14:10:00');
  it('D+1 no sábado, D+2 na sexta… prometem domingo; D no domingo e D+1 na sexta, não', () => {
    expect(domingosPrometidos([1], sab)).toEqual(['2026-12-20']);
    expect(domingosPrometidos([2], natal('2026-12-18T10:00:00'))).toEqual(['2026-12-20']);
    expect(domingosPrometidos([3], natal('2026-12-17T10:00:00'))).toEqual(['2026-12-20']);
    expect(domingosPrometidos([1], natal('2026-12-18T10:00:00'))).toEqual([]);
    expect(domingosPrometidos([0], natal('2026-12-20T10:00:00'))).toEqual([]);
  });

  it('o ritmo real da fila é o maior entre o intervalo e 1 minuto', () => {
    expect(ritmoRealMs(10)).toBe(60_000);
    expect(ritmoRealMs(120)).toBe(120_000);
    // 400 clientes às 18h, 1 por minuto: atravessa a meia-noite
    expect(diasDoDisparo(natal('2026-12-15T18:00:00'), 400, 10)).toEqual(['2026-12-15', '2026-12-16']);
  });

  it('"Iniciar Disparo": a linha da meia-noite só com a data no modelo e o fim no outro dia', () => {
    const as18 = natal('2026-12-15T18:00:00');
    expect(avisosDoDisparo([1], as18, 400, 60).meiaNoite).toMatch(/^Este disparo deve passar da meia-noite/);
    expect(avisosDoDisparo([1], as18, 100, 60).meiaNoite).toBeNull();
    expect(avisosDoDisparo([], as18, 400, 60)).toEqual({ meiaNoite: null, domingo: null });
  });

  it('"Iniciar Disparo": a linha do domingo só quando a data de algum dia previsto cai nele', () => {
    expect(avisosDoDisparo([1], sab, 50, 60).domingo).toBe('Os clientes vão ler domingo (20/12). A logística será avisada.');
    // sexta 23h: uma parte sai na sexta (sábado), outra no sábado (domingo)
    expect(avisosDoDisparo([1], natal('2026-12-18T23:00:00'), 120, 60).domingo).toBe(
      'Parte dos clientes vai ler domingo (20/12). A logística será avisada.',
    );
    expect(avisosDoDisparo([1], natal('2026-12-17T10:00:00'), 50, 60).domingo).toBeNull();
  });

  it('o toque no aviso abre Rotas › Programação', () => {
    expect(destinoDoAviso({ tipo: 'mensagem_domingo', card_id: null })).toBe('/fabrica/rotas/programacao');
  });
});

// ------------------------------------------------------- o servidor (falsos)
type Linha = Record<string, any>;
function bancoFalso(opcoes: { erroDomingo?: boolean } = {}) {
  const portas: { nome: string; p: Record<string, unknown> }[] = [];
  const escritas: { tabela: string; op: string; dados: Linha }[] = [];
  const from = (tabela: string) => {
    let op = 'select';
    let dados: Linha = {};
    const q: any = {
      select: () => q,
      eq: () => q,
      update: (m: Linha) => ((op = 'update'), (dados = m), q),
      insert: (m: Linha) => ((op = 'insert'), (dados = m), q),
      then: (ok: (r: unknown) => unknown) => {
        if (op !== 'select') escritas.push({ tabela, op, dados });
        return Promise.resolve({ data: op === 'update' ? [{ id: 'x' }] : [], error: null }).then(ok);
      },
    };
    return q;
  };
  const rpc = (nome: string, p: Record<string, unknown>) => {
    portas.push({ nome, p });
    if (nome.endsWith('_domingo_avisar') && opcoes.erroDomingo) return Promise.resolve({ data: null, error: { message: 'caiu' } });
    if (nome === 'plt_fn_aviso_entrega_anotar') return Promise.resolve({ data: true, error: null });
    return Promise.resolve({ data: 1, error: null });
  };
  return { banco: { from, rpc }, portas, escritas };
}

const corpoDe = (texto: string) => ({
  message_templates: [
    { name: 'domoby_entrega_amanha', status: 'APPROVED', category: 'UTILITY', language: 'pt_BR', components: [{ type: 'BODY', text: texto }] },
  ],
});
function interleadsFalsa(opcoes: { falhaEnvio?: boolean; mensagensAntigas?: Linha[]; texto?: string } = {}) {
  const enviados: any[] = [];
  const buscar = (async (url: string, o: RequestInit) => {
    const rota = `${o.method} ${decodeURIComponent(String(url).replace('https://il.teste/api/v1/accounts/48', ''))}`;
    const corpo = o.body ? JSON.parse(String(o.body)) : null;
    const r = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status });
    if (rota === 'GET /inboxes/187') return r(corpoDe(opcoes.texto ?? TEXTO));
    if (rota.startsWith('GET /contacts/search')) return r({ payload: [{ id: 5, phone_number: '+5584999998888', contact_inboxes: [{ source_id: 's', inbox: { id: 187 } }] }] });
    if (rota === 'GET /contacts/5/conversations') return r({ payload: opcoes.mensagensAntigas ? [{ id: 77, inbox_id: 187, status: 'resolved' }] : [] });
    if (rota === 'GET /conversations/77/messages') return r({ payload: opcoes.mensagensAntigas ?? [] });
    if (rota === 'POST /conversations') {
      if (opcoes.falhaEnvio) return r({ error: 'recusado' }, 422);
      enviados.push(corpo);
      return r({ id: 77, messages: [{ id: 901, message_type: 1, content: corpo.message.content }] });
    }
    if (rota.includes('/labels')) return r({ payload: [] });
    throw new Error(`rota não prevista: ${rota}`);
  }) as typeof fetch;
  return { api: criarInterleads({ chave: 'k', url: 'https://il.teste', contaId: 48, caixaId: 187, buscar }), enviados };
}

describe('o envio do disparo com a data', () => {
  const lista = (dias = 1) => ({ id: 'L', modelo: comData(dias, dias), atendimento: null });
  const membro = { id: 'M', nome_cliente: 'Ana Souza', telefone: '84999998888', interleads_contato_id: null };

  it('a prévia e o envio dão o mesmo texto para a mesma hora', async () => {
    const t = natal('2026-12-15T10:00:00');
    const { banco } = bancoFalso();
    const il = interleadsFalsa();
    const r = await dispararPelaInterleads(banco, il.api, lista(), membro, () => {}, () => t);
    expect(r.ok).toBe(true);
    const previa = textoFinal(TEXTO, valoresDasVariaveis(lerModelo(comData(1, 1))!, 'Ana Souza', null, null, t));
    expect(il.enviados[0].message.content).toBe(previa);
    expect(il.enviados[0].message.template_params.processed_params.body['2']).toBe('quarta-feira (16/12)');
  });

  it('D+1 enviada no sábado: o servidor pede o aviso do domingo (depois de a mensagem sair)', async () => {
    const { banco, portas } = bancoFalso();
    const r = await dispararPelaInterleads(banco, interleadsFalsa().api, lista(1), membro, () => {}, () => natal('2026-12-19T14:10:00'));
    expect(r.ok).toBe(true);
    const aviso = portas.find((p) => p.nome === 'plt_fn_disparo_domingo_avisar');
    expect(aviso?.p).toEqual({
      p_lista_id: 'L',
      p_domingos: ['2026-12-20'],
      p_modelo: 'Entrega amanha',
      p_enviado_em: '2026-12-19T17:10:00.000Z',
    });
  });

  it('D+2 na sexta também; D+1 na sexta e D no domingo, não', async () => {
    const pede = async (dias: number, quando: string) => {
      const { banco, portas } = bancoFalso();
      await dispararPelaInterleads(banco, interleadsFalsa().api, lista(dias), membro, () => {}, () => natal(quando));
      return portas.some((p) => p.nome === 'plt_fn_disparo_domingo_avisar');
    };
    expect(await pede(2, '2026-12-18T10:00:00')).toBe(true);
    expect(await pede(1, '2026-12-18T10:00:00')).toBe(false);
    expect(await pede(0, '2026-12-20T10:00:00')).toBe(false);
  });

  it('a mensagem que falhou não avisa', async () => {
    const { banco, portas } = bancoFalso();
    const r = await dispararPelaInterleads(banco, interleadsFalsa({ falhaEnvio: true }).api, lista(1), membro, () => {}, () => natal('2026-12-19T14:10:00'));
    expect(r.ok).toBe(false);
    expect(portas.some((p) => p.nome === 'plt_fn_disparo_domingo_avisar')).toBe(false);
  });

  it('o aviso falhando não devolve o cliente à fila nem manda de novo', async () => {
    const { banco, escritas } = bancoFalso({ erroDomingo: true });
    const il = interleadsFalsa();
    const registros: string[] = [];
    const r = await dispararPelaInterleads(banco, il.api, lista(1), membro, (l) => registros.push(l), () => natal('2026-12-19T14:10:00'));
    expect(r.ok).toBe(true);
    expect(il.enviados).toHaveLength(1);
    expect(escritas.some((e) => e.op === 'update' && e.dados.status === 'aguardando_envio')).toBe(false);
    expect(registros.some((l) => /aviso do domingo não saiu/.test(l))).toBe(true);
  });

  it('nova tentativa depois da meia-noite: o texto mudou, mas o nome do modelo acha a mensagem — não manda duas vezes', async () => {
    const t = natal('2026-12-16T00:05:00');
    const antiga = {
      id: 555,
      message_type: 1,
      content: 'Oi, Ana! Sua entrega vai até quarta-feira (16/12) e o prazo é quarta-feira (16/12).', // saiu às 23h58 do dia 15
      created_at: Math.floor(natal('2026-12-15T23:58:00') / 1000),
      additional_attributes: { template_params: { name: 'domoby_entrega_amanha' } },
    };
    const il = interleadsFalsa({ mensagensAntigas: [antiga] });
    const m = lerModelo(comData(1, 1))!;
    const valores = valoresDasVariaveis(m, 'Ana Souza', null, null, t);
    expect(valores['2']).toBe('quinta-feira (17/12)'); // o texto de agora é outro
    const r = await mandarModelo(il.api, m, valores, '84999998888', 'Ana Souza', { conferirAntes: true, agoraMs: t });
    expect(r.mensagem_id).toBe(555);
    expect(il.enviados).toHaveLength(0);
  });
});

describe('o envio da véspera com a data', () => {
  const MODELO_V = {
    nome: 'domoby_entrega_amanha',
    idioma: 'pt_BR',
    categoria: 'UTILITY',
    texto: TEXTO,
    variaveis: { '1': { fonte: 'primeiro_nome' }, '2': { fonte: 'data_envio', dias: 1 }, '3': { fonte: 'data_envio', dias: 1 } },
    botoes: [{ titulo: 'Confirmo', acao: 'confirma' }],
  };
  const rodada = async (modo: 'producao' | 'teste' | 'amostra') => {
    const { banco, portas } = bancoFalso();
    (banco as any).rpc = ((orig) => (nome: string, p: Record<string, unknown>) => {
      if (nome === 'plt_fn_aviso_entrega_preparar')
        return Promise.resolve({
          data: {
            situacao: 'producao',
            modelo: MODELO_V,
            conversa: { etiquetas_envio: [] },
            avisos: [
              { id: 9, modo, dia_entrega: '2026-12-21', rota: 1, telefone: '84999998888', cliente_nome: 'Ana', numeros: [1], endereco_curto: null, janela_inicio: '08:30', janela_fim: '12:30', contato_id: null, incerto: false },
            ],
          },
          error: null,
        });
      return orig(nome, p);
    })(banco.rpc);
    const il = interleadsFalsa();
    await rodadaDeAvisos(banco, il.api, { criar: true, intervaloMs: 0, dormir: async () => {}, agora: () => natal('2026-12-19T18:15:00') });
    return { portas, il };
  };

  it('Produção no sábado com D+1: a data sai e a logística é avisada', async () => {
    const { portas, il } = await rodada('producao');
    expect(il.enviados[0].message.content).toContain('domingo (20/12)');
    expect(portas.find((p) => p.nome === 'plt_fn_aviso_entrega_domingo_avisar')?.p.p_domingos).toEqual(['2026-12-20']);
  });

  it('o teste e a amostra não avisam', async () => {
    for (const modo of ['teste', 'amostra'] as const) {
      const { portas } = await rodada(modo);
      expect(portas.some((p) => p.nome === 'plt_fn_aviso_entrega_domingo_avisar')).toBe(false);
    }
  });
});
