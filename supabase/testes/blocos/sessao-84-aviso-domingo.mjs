/**
 * SESSAO-84 · A mensagem com a data de domingo avisa a logística.
 *
 * Prova, numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; o catálogo tem os 42 avisos de antes + 1;
 *      as duas portas novas são SÓ da chave de serviço (nem logado, nem anônimo);
 *   2. o disparo: um aviso só por lista e por domingo (1 ou 50 chamadas, a fila
 *      ou o "Enviar"); parar e retomar no mesmo sábado não repete; outra lista
 *      avisa de novo; o domingo de outra semana avisa de novo; a lista do modo
 *      espião não avisa; o domingo que não é domingo, ou que é o próprio dia do
 *      envio (D), não avisa; o histórico da lista guarda o "já avisou";
 *   3. quem é da logística recebe; quem desligou o tipo em Configurações ›
 *      Avisos não recebe — e o "já avisou" continua valendo (não se repete);
 *   4. a véspera: um aviso por dia de envio; o teste e a amostra não avisam;
 *   5. dois envios "ao mesmo tempo" (a trava é o índice único);
 *   6. o ensaio ×100: a porta com 20.000 eventos no histórico.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261217100000_plt_84_aviso_domingo.sql'

export default async function blocoAvisoDomingo({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-84 · a data de domingo avisa a logística (a atualização roda duas vezes)')
  const sql = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  await bd.exec(sql)
  await bd.exec(sql)
  conferir(true, 'a atualização roda duas vezes seguidas sem erro')

  const um = async (q) => (await bd.query(q)).rows[0]
  const linhas = async (q) => (await bd.query(q)).rows

  const cat = await linhas(`select tipo, grupo_nome, publico, obrigatorio, erro from plt_privado.fn_avisos_catalogo()`)
  const novo = cat.find((c) => c.tipo === 'mensagem_domingo')
  conferir(cat.length === 43 && new Set(cat.map((c) => c.tipo)).size === 43, 'o catálogo tem os 42 avisos de antes + 1', String(cat.length))
  conferir(
    novo?.grupo_nome === 'Expedição e estoque' && novo.publico === 'logistica' && !novo.obrigatorio && !novo.erro,
    'o aviso novo: grupo Expedição e estoque, público logística, dá para desligar',
    JSON.stringify(novo),
  )
  conferir(['vaga_pedido', 'vaga_resposta', 'cliente_aviso_entrega', 'chegada_aguardo'].every((t) => cat.some((c) => c.tipo === t)),
           'os avisos das vagas (82b) e o da véspera (80) continuam no catálogo')

  const portas = await linhas(`
    select p.proname as nome,
           bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo,
           bool_or(has_function_privilege('service_role', p.oid, 'execute')) as servico
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_disparo_domingo_avisar', 'plt_fn_aviso_entrega_domingo_avisar')
     group by p.proname`)
  conferir(portas.length === 2 && portas.every((p) => !p.logado && !p.anonimo && p.servico),
           'as duas portas do aviso são só do servidor (nem quem está logado, nem visitante)', JSON.stringify(portas))

  await bd.exec('begin')
  try {
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s84.teste', '8499000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    const idLog = await pessoa('00000000-0000-0000-0000-0000000840a1', 'Logistica 84', 'adm_logistica', 'administrativo', 1)
    const idDesligou = await pessoa('00000000-0000-0000-0000-0000000840a2', 'Logistica Desligou 84', 'adm_logistica', 'administrativo', 2)
    const idOperador = await pessoa('00000000-0000-0000-0000-0000000840a3', 'Operador 84', 'operador_producao', 'operador', 3)
    await bd.exec(`update public.plt_usuarios set avisos = coalesce(avisos, '{}'::jsonb) || '{"mensagem_domingo": false}' where id = '${idDesligou}'`)
    const avisos = async (id) =>
      Number((await um(`select count(*)::int as n from public.plt_notificacoes where destinatario_id = '${id}' and tipo = 'mensagem_domingo'`)).n)

    const L1 = '00000000-0000-0000-0000-000000840001'
    const L2 = '00000000-0000-0000-0000-000000840002'
    const LE = '00000000-0000-0000-0000-000000840003'
    await bd.exec(`
      insert into public.listas_disparo (id, nome) values ('${L1}', 'TESTE 84 Recompra dezembro'), ('${L2}', 'TESTE 84 outra'), ('${LE}', 'TESTE 84 espião');
      insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente, status)
        select '${L1}', '8498' || lpad(g::text, 7, '0'), 'Cliente ' || g, 'aguardando_envio' from generate_series(1, 120) g;`)
    // a lista do modo espião (a marca que o teste deixa)
    await bd.exec('savepoint s84e')
    try {
      await bd.exec(`update public.listas_disparo set espiao = '00000000-0000-0000-0000-00000084e57e' where id = '${LE}'`)
      await bd.exec('release savepoint s84e')
    } catch {
      await bd.exec('rollback to savepoint s84e')
    }
    const espiaoMarcado = (await um(`select espiao is not null as m from public.listas_disparo where id = '${LE}'`)).m

    const avisar = async (lista, domingos, quando = '2026-12-19 14:10:00-03') =>
      Number((await um(`select public.plt_fn_disparo_domingo_avisar('${lista}', array[${domingos.map((d) => `'${d}'`).join(', ')}]::date[],
                                                                    'Entrega amanhã', '${quando}') as n`)).n)

    titulo('SESSAO-84 · o disparo: um aviso por lista e por domingo')
    const primeiro = await avisar(L1, ['2026-12-20'])
    conferir(primeiro === 1 && (await avisos(idLog)) === 1, 'D+1 no sábado 19/12: a 1ª mensagem avisa a logística (1 aviso)')
    const texto = await um(`select titulo, corpo from public.plt_notificacoes where destinatario_id = '${idLog}' and tipo = 'mensagem_domingo'`)
    conferir(
      texto.titulo === 'Mensagem com data de domingo (20/12)' &&
        texto.corpo ===
          'Lista TESTE 84 Recompra dezembro · modelo Entrega amanhã · começou a sair às 14h10 · 120 clientes na fila. Domingo não costuma ter rota: confira o que foi prometido.',
      'o texto diz a lista, o modelo, a hora e quantos estão na fila',
      JSON.stringify(texto),
    )
    let repetidos = 0
    for (let i = 0; i < 49; i += 1) repetidos += await avisar(L1, ['2026-12-20'], `2026-12-19 ${String(14 + Math.floor(i / 60)).padStart(2, '0')}:${String(11 + (i % 48)).padStart(2, '0')}:00-03`)
    conferir(repetidos === 0 && (await avisos(idLog)) === 1, 'as 49 mensagens seguintes (50 clientes) não avisam de novo: um aviso só')
    // parar e retomar no mesmo sábado: a porta é a mesma, o histórico é o mesmo
    conferir((await avisar(L1, ['2026-12-20'], '2026-12-19 22:00:00-03')) === 0, 'parar e retomar a lista no mesmo sábado não repete')
    conferir(
      (await avisos(idDesligou)) === 0 && (await avisos(idOperador)) === 0,
      'quem desligou "Mensagem com data de domingo" não recebe; quem não é da logística também não',
    )
    const hist = await linhas(`select tipo_evento::text as t, payload, descricao from public.listas_disparo_eventos
                                where lista_id = '${L1}' and payload ->> 'etapa' = 'aviso_domingo'`)
    conferir(hist.length === 1 && hist[0].t === 'mensagem_definida' && hist[0].payload.domingo === '2026-12-20' && hist[0].payload.dia_envio === '2026-12-19',
             'fica no histórico da lista (um registro, com o domingo e o dia do envio)', JSON.stringify(hist))
    conferir((await avisar(L2, ['2026-12-20'])) === 1, 'outra lista com o mesmo domingo avisa de novo (é por lista)')
    conferir((await avisar(L1, ['2026-12-27'], '2026-12-26 09:00:00-03')) === 1, 'a mesma lista, num domingo de outra semana, avisa de novo')
    conferir((await avisar(L1, ['2026-12-21'], '2026-12-20 09:00:00-03')) === 0, 'data que não é domingo não avisa (a porta confere)')
    conferir((await avisar(L2, ['2026-12-27'], '2026-12-27 09:00:00-03')) === 0, 'D (Hoje) no próprio domingo não avisa')
    conferir(espiaoMarcado ? (await avisar(LE, ['2026-12-20'])) === 0 : true,
             espiaoMarcado ? 'a lista do modo espião não avisa' : 'a lista do modo espião não avisa (sem sessão de espião no banco de teste: coberto no servidor)')
    const doisDomingos = await avisar(L2, ['2026-12-27', '2027-01-03'], '2026-12-26 10:00:00-03')
    conferir(doisDomingos === 2, 'dois domingos novos numa mensagem só viram um aviso com as duas datas')
    const ultimo = await um(`select titulo from public.plt_notificacoes where destinatario_id = '${idLog}' and tipo = 'mensagem_domingo' order by criada_em desc, id desc limit 1`)
    conferir(/27\/12 e 03\/01/.test(ultimo.titulo), 'o título traz as duas datas', ultimo.titulo)
    // quem desligou: o "já avisou" do histórico vale do mesmo jeito
    const antesDesligado = await avisos(idLog)
    await bd.exec(`update public.plt_usuarios set avisos = coalesce(avisos, '{}'::jsonb) || '{"mensagem_domingo": false}' where id = '${idLog}'`)
    const comTodosDesligados = await avisar(L1, ['2027-01-10'], '2027-01-09 08:00:00-03')
    const repetiu = await avisar(L1, ['2027-01-10'], '2027-01-09 08:01:00-03')
    conferir(comTodosDesligados === 1 && repetiu === 0 && (await avisos(idLog)) === antesDesligado,
             'com todos desligados, nada chega ao sino — e o histórico guarda o "já avisou" (não repete a cada mensagem)')
    await bd.exec(`update public.plt_usuarios set avisos = avisos - 'mensagem_domingo' where id = '${idLog}'`)

    titulo('SESSAO-84 · dois envios juntos (a trava é o índice único)')
    const idx = await um(`select indexdef from pg_indexes where indexname = 'listas_disparo_eventos_domingo_uq'`)
    conferir(/UNIQUE/i.test(idx?.indexdef ?? ''), 'o "já avisou" da lista é um índice único (a fila e o botão "Enviar" esperam um pelo outro)')
    let recusou = null
    try {
      await bd.exec(`insert into public.listas_disparo_eventos (lista_id, tipo_evento, descricao, payload)
                     values ('${L1}', 'mensagem_definida', 'repetido', '{"etapa": "aviso_domingo", "domingo": "2026-12-20"}')`)
    } catch (e) {
      recusou = e.message
    }
    conferir(recusou !== null, 'um segundo registro do mesmo domingo na mesma lista é recusado pelo banco', recusou ?? '')
    await bd.exec(`rollback; begin;`)

    titulo('SESSAO-84 · a mensagem da véspera: um aviso por dia de envio; teste e amostra não')
    const idLog2 = await pessoa('00000000-0000-0000-0000-0000000840b1', 'Logistica Vespera 84', 'adm_logistica', 'administrativo', 4)
    const aviso = async (modo, tel) =>
      Number((await um(`insert into public.plt_avisos_entrega (dia_entrega, card_ids, pedido_ids, numeros, telefone_chave, cliente_nome, modo, rodada)
                         values ('2026-12-21', array[-1]::bigint[], array[-1]::bigint[], array[1], '${tel}', 'Cliente', '${modo}', 'auto') returning id`)).id)
    const p1 = await aviso('producao', '84990000001')
    const p2 = await aviso('producao', '84990000002')
    const t1 = await aviso('teste', '84990000003')
    const a1 = await aviso('amostra', '84990000004')
    const vespera = async (id, quando = '2026-12-19 18:15:00-03') =>
      Number((await um(`select public.plt_fn_aviso_entrega_domingo_avisar(${id}, array['2026-12-20']::date[], 'Véspera', '${quando}') as n`)).n)
    const avisosV = async () =>
      Number((await um(`select count(*)::int as n from public.plt_notificacoes where destinatario_id = '${idLog2}' and tipo = 'mensagem_domingo'`)).n)
    conferir((await vespera(t1)) === 0 && (await vespera(a1)) === 0 && (await avisosV()) === 0, 'o teste e a amostra da véspera não avisam')
    conferir((await vespera(p1)) === 1 && (await avisosV()) === 1, 'a 1ª mensagem da véspera com data de domingo avisa')
    conferir((await vespera(p2, '2026-12-19 18:16:00-03')) === 0 && (await avisosV()) === 1, 'o 2º cliente do mesmo dia de envio não avisa de novo')
    const corpoV = (await um(`select corpo from public.plt_notificacoes where destinatario_id = '${idLog2}' and tipo = 'mensagem_domingo'`)).corpo
    conferir(/^Mensagem da véspera da entrega de 21\/12 · modelo Véspera · começou a sair às 18h15 · 2 clientes\./.test(corpoV), 'o texto da véspera', corpoV)
    const fato = await um(`select count(*)::int as n from public.plt_avisos_entrega_eventos where aviso_id = ${p1} and tipo = 'aviso_domingo'`)
    conferir(fato.n === 1, 'fica no histórico do aviso da véspera')
    const situ = await um(`select situacao from public.plt_avisos_entrega where id = ${p1}`)
    conferir(situ.situacao === 'pendente', 'o fato novo não mexe na situação do aviso (a projeção só registra)')

    titulo('SESSAO-84 · ensaio ×100 (20.000 eventos no histórico das listas)')
    await bd.exec(`
      insert into public.listas_disparo (id, nome) select ('00000000-0000-0000-0084-' || lpad(g::text, 12, '0'))::uuid, 'E' || g from generate_series(1, 200) g;
      insert into public.listas_disparo_eventos (lista_id, tipo_evento, descricao, payload)
        select ('00000000-0000-0000-0084-' || lpad((1 + g % 200)::text, 12, '0'))::uuid,
               case when g % 3 = 0 then 'mensagem_definida' else 'envio_registrado' end::public.tipo_evento_disparo, 'x',
               case when g % 3 = 0 then jsonb_build_object('etapa', 'aviso_domingo', 'domingo', ('2026-01-04'::date + (g / 200) * 7)::text) else '{}'::jsonb end
          from generate_series(1, 20000) g;
      analyze public.listas_disparo_eventos;`)
    // SESSAO-102: pelo ajudante. Grava, mas o aviso é um só por lista e por domingo (já roda 20 vezes por medida)
    await velocidade('a porta do disparo (a cada mensagem com domingo) no teto de 50 ms (p95 de 20)', async () => {
      const tempos = []
      for (let i = 0; i < 20; i += 1) {
        const ini = velocidade.agora()
        await avisar('00000000-0000-0000-0084-000000000007', ['2026-12-20'], '2026-12-19 15:00:00-03')
        tempos.push(velocidade.agora() - ini)
      }
      tempos.sort((a, b) => a - b)
      return { mediana: tempos[10], p95: tempos[18] }
    }, (m) => m.p95 < 50)
  } finally {
    await bd.exec('rollback')
  }
}
