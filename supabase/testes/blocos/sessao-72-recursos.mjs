/**
 * SESSAO-72 · Chat 2.0 — chamadas: os recursos dentro da chamada (o dono,
 * 04/12/2026 04:48) — migration 20261217210000.
 *
 * Bloco próprio, chamado pelo `testar-migrations.mjs`. Pessoas próprias
 * (recursos.*), ids …7207aN. Tudo numa transação desfeita no fim.
 *
 * Prova: a atualização roda duas vezes; as duas portas novas são SÓ da chave
 * de serviço (quem está logado não executa); moderar a chamada — só quem
 * administra o grupo silencia, silencia todos ou tira alguém; quem é só
 * membro, quem está fora da chamada, quem é de fora da conversa e a conversa
 * particular são recusados; ninguém se tira a si mesmo; quem criou o grupo não
 * é tirado; quem já saiu não é alvo; cada ação vai para a trilha (sem
 * conteúdo); a gravação de VÍDEO numa chamada que começou de voz (a porta
 * nova) e, sem dizer, o tipo da chamada; a varredura das funções de regra
 * continua em zero; EXPLAIN com volume ×100.
 *
 * SESSAO-72b (a junção com as permissões e o modo espião): gravar pede
 * `chat.gravar` (sem ela, a porta nova recusa — como a antiga); moderar segue
 * quem administra o grupo pela MESMA regra da main (o papel de administrador ou
 * a permissão `chat.grupos.administrar`); quem está dentro de um teste do modo
 * espião não modera nem grava (nada sai); nenhuma das duas lê `auth.uid()`.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { VARREDURA } from './sessao-69-permissoes.mjs'

export default async function blocoRecursos({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  const js = (x) => JSON.stringify(x, (_k, v) => (typeof v === 'bigint' ? Number(v) : v))
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s72')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s72')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000007207a1', // cria o grupo (administra para sempre)
    bia: '00000000-0000-0000-0000-0000007207a2', // membro (vira administradora no meio)
    cid: '00000000-0000-0000-0000-0000007207a3', // membro
    dan: '00000000-0000-0000-0000-0000007207a4', // de fora da conversa
    edu: '00000000-0000-0000-0000-0000007207a5', // membro que não entrou na chamada
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  const MINHA = await readFile(path.join(MIGRATIONS, '20261217210000_plt_chat_chamada_recursos.sql'), 'utf8')

  await bd.exec('begin')
  try {
    titulo('SESSAO-72 · a atualização roda duas vezes seguidas sem erro (e por cima das que a bateria reaplicou)')
    await bd.exec(MINHA)
    await bd.exec(MINHA)
    conferir(true, 'as duas portas novas rodam duas vezes (idempotente)')
    // só os comentários e as funções saem: o que sobra (revoke/grant/set) não grava linha nenhuma
    const foraDasFuncoes = MINHA.replace(/create or replace function[\s\S]*?\$\$;/gi, '').replace(/--.*$/gm, '')
    conferir(!/\b(insert\s+into|update\s+public|delete\s+from|truncate|drop\s+(table|column))\b/i.test(foraDasFuncoes),
      'fora das funções, a atualização não grava, muda nem apaga nenhuma linha')

    titulo('SESSAO-72 · as duas portas novas: só a chave de serviço executa')
    const priv = await linhas(`
      select p.proname,
             has_function_privilege('service_role', p.oid, 'execute') as servico,
             has_function_privilege('authenticated', p.oid, 'execute') as logado,
             has_function_privilege('anon', p.oid, 'execute') as anon
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('plt_fn_chat_chamada_moderar', 'plt_fn_chat_gravacao_iniciar_v2')`)
    conferir(priv.length === 2 && priv.every((f) => f.servico && !f.logado && !f.anon),
      'moderar e iniciar a gravação (nova): só a função do servidor', js(priv))
    const unica = await um(`select count(*)::int as n from pg_proc where proname = 'plt_fn_chat_gravacao_iniciar_v2'`)
    conferir(unica.n === 1, 'a porta nova da gravação existe uma vez só (nada de duas com o mesmo nome)', js(unica))

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Recursos Ana', 'recursos.ana@teste.com', '972.413.579-11', 'recursos.ana', 'operador', '${AUTH.ana}'),
        ('Recursos Bia', 'recursos.bia@teste.com', '972.852.741-22', 'recursos.bia', 'operador', '${AUTH.bia}'),
        ('Recursos Cid', 'recursos.cid@teste.com', '972.246.813-33', 'recursos.cid', 'operador', '${AUTH.cid}'),
        ('Recursos Dan', 'recursos.dan@teste.com', '972.135.792-44', 'recursos.dan', 'operador', '${AUTH.dan}'),
        ('Recursos Edu', 'recursos.edu@teste.com', '972.975.310-55', 'recursos.edu', 'operador', '${AUTH.edu}')
      on conflict do nothing;
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'recursos.${k}'`)).id
    await bd.exec(`update public.plt_chat_config set criar_grupos = 'todos', chamadas_ligadas = true, gravacao_ligada = true where id = 1`)
    await como('ana')
    const GRUPO = (await um(`select public.plt_fn_chat_criar_grupo('Recursos — grupo', array['${P.bia}', '${P.cid}', '${P.edu}']::uuid[])::int as id`)).id
    const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.bia}')::int as id`)).id
    await como(null)

    const C = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C})`)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.cid}', ${C})`)
    const moderar = (quem, acao, alvo) =>
      `select public.plt_fn_chat_chamada_moderar('${AUTH[quem]}', ${C}, '${acao}', ${alvo ? `'${P[alvo]}'` : 'null'}) as r`

    titulo('SESSAO-72 · moderar: só quem administra o grupo, e só quem está dentro da chamada')
    await deveRecusar(moderar('bia', 'silenciar', 'cid'), 'membro comum NÃO silencia ninguém', /só quem administra/i)
    await deveRecusar(moderar('bia', 'remover', 'cid'), 'membro comum NÃO tira ninguém da chamada', /só quem administra/i)
    await deveRecusar(moderar('dan', 'silenciar', 'cid'), 'quem é de fora da conversa: recusado (não revela nada)', /não está nesta chamada/i)
    await deveRecusar(moderar('edu', 'silenciar', 'cid'), 'membro do grupo que não entrou na chamada: recusado', /não está nesta chamada/i)
    await deveRecusar(moderar('ana', 'apagar', 'cid'), 'ação desconhecida: recusada', /desconhecida/i)
    await deveRecusar(moderar('ana', 'silenciar', 'ana'), 'ninguém se silencia por aqui (é o próprio botão)', /outra pessoa/i)
    await deveRecusar(moderar('ana', 'silenciar', 'edu'), 'quem não está na chamada não é alvo', /não está mais na chamada/i)

    const s1 = (await um(moderar('ana', 'silenciar', 'cid'))).r
    conferir(s1.sala === `plt-chamada-${C}` && js(s1.alvos) === js([P.cid]),
      'a criadora silencia o Cid: devolve a sala e o alvo (a função do servidor fala com o LiveKit)', js(s1))
    const s2 = (await um(moderar('ana', 'silenciar_todos', null))).r
    conferir(s2.alvos.length === 2 && s2.alvos.includes(P.bia) && s2.alvos.includes(P.cid) && !s2.alvos.includes(P.ana),
      '"silenciar todos": todos os que estão DENTRO, menos quem pediu', js(s2))

    titulo('SESSAO-72 · tirar da chamada: quem criou o grupo não sai; isso não tira da conversa')
    await bd.exec(`select set_config('request.jwt.claim.sub', '${AUTH.ana}', false)`)
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.bia}', 'administrador')`)
    await como(null)
    await deveRecusar(moderar('bia', 'remover', 'ana'), 'outra administradora NÃO tira quem criou o grupo', /não pode ser tirado/i)
    const s3 = (await um(moderar('bia', 'silenciar', 'ana'))).r
    conferir(js(s3.alvos) === js([P.ana]), 'mas silenciar quem criou pode (como no Meet: a pessoa liga de novo quando quiser)', js(s3))
    const s4 = (await um(moderar('ana', 'remover', 'cid'))).r
    conferir(js(s4.alvos) === js([P.cid]), 'a criadora tira o Cid da chamada', js(s4))
    const membro = await um(`select saiu_em from public.plt_chat_participantes where conversa_id = ${GRUPO} and usuario_id = '${P.cid}'`)
    conferir(membro && membro.saiu_em === null, 'o Cid continua no GRUPO (tirar da chamada não tira da conversa)', js(membro))

    titulo('SESSAO-72 · quem já saiu da chamada não é alvo; a trilha guarda cada ação (sem conteúdo)')
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.cid}', ${C}, 'sair')`)
    await deveRecusar(moderar('ana', 'silenciar', 'cid'), 'o Cid saiu: não é mais alvo', /não está mais na chamada/i)
    const trilha = await linhas(`select acao, contexto from public.plt_logs_atividade
                                  where acao like 'chat_chamada_silenciar%' or acao = 'chat_chamada_remover'
                                    and (contexto ->> 'chamada_id')::bigint = ${C}
                                  order by id`)
    const minhas = trilha.filter((t) => Number(t.contexto.chamada_id) === C)
    conferir(minhas.length === 4 &&
      minhas.map((t) => t.acao).join(',') === 'chat_chamada_silenciar,chat_chamada_silenciar_todos,chat_chamada_silenciar,chat_chamada_remover' &&
      minhas.every((t) => Object.keys(t.contexto).sort().join(',') === 'alvos,chamada_id,conversa_id'),
      'quatro linhas na trilha, só com a chamada, a conversa e os alvos', js(minhas))

    titulo('SESSAO-72 · na conversa particular ninguém administra: ninguém silencia nem tira')
    const CP = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${CP})`)
    await deveRecusar(`select public.plt_fn_chat_chamada_moderar('${AUTH.ana}', ${CP}, 'silenciar', '${P.bia}')`,
      'particular: silenciar o outro é recusado', /só quem administra/i)

    titulo('SESSAO-72 · gravação: VÍDEO quando há câmera ligada, mesmo numa chamada que começou de voz')
    await bd.exec(`delete from realtime.messages where event = 'gravacao'`)
    const gv = (await um(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.ana}', ${CP}, null, true) as r`)).r
    const linhaV = await um(`select video from public.plt_chat_gravacoes where id = ${Number(gv.gravacao_id)}`)
    const trilhaV = await um(`select contexto from public.plt_logs_atividade where acao = 'chat_gravacao_iniciada'
                                and (contexto ->> 'gravacao_id')::bigint = ${Number(gv.gravacao_id)}`)
    const sinalV = await linhas(`select payload from realtime.messages where event = 'gravacao'`)
    conferir(gv.video === true && linhaV.video === true && trilhaV.contexto.video === true &&
      sinalV.length >= 2 && sinalV.every((s) => s.payload.video === true),
      'chamada de voz + câmera ligada: a gravação nasce de vídeo (linha, trilha e aviso a todos)', js({ gv: gv.video, l: linhaV, n: sinalV.length }))
    await bd.exec(`select public.plt_fn_chat_gravacao_falhar('${AUTH.ana}', ${Number(gv.gravacao_id)})`)
    const ga = (await um(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.ana}', ${CP}) as r`)).r
    conferir(ga.video === false && ga.destino === 'contato@domoby.com.br',
      'sem dizer: o tipo da chamada (voz) e o e-mail padrão — igual à porta antiga', js(ga))
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.bia}', ${CP})`,
      'uma gravação por vez (a regra da porta antiga continua)', /já está gravando/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.dan}', ${CP}, null, true)`,
      'quem é de fora da conversa não grava pela porta nova', /não participa/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.ana}', ${CP}, 'alguem@fora.com', true)`,
      'e-mail de fora continua pedindo o código confirmado', /código/i)

    titulo('SESSAO-72b · gravar pede chat.gravar (a mesma regra da porta antiga)')
    await bd.exec(`select public.plt_fn_chat_gravacao_falhar('${AUTH.ana}', ${Number(ga.gravacao_id)})`)
    await bd.exec(`update public.plt_usuarios set permissoes_tiradas = array['chat.gravar'] where id = '${P.ana}'`)
    const semGravar = await um(`select 'chat.gravar' = any (permissoes_efetivas) as tem from public.plt_usuarios where id = '${P.ana}'`)
    conferir(semGravar.tem === false, 'a Ana perdeu a permissão de gravar (o ajuste por pessoa)', js(semGravar))
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.ana}', ${CP}, null, true)`,
      'sem chat.gravar: a porta nova NÃO grava', /permissão de gravar/i)
    await bd.exec(`update public.plt_usuarios set permissoes_tiradas = '{}' where id = '${P.ana}'`)

    titulo('SESSAO-72b · o modo espião: de dentro de um teste, nem moderar nem gravar (nada sai)')
    const TESTE = '75000000-0000-4000-8000-0000000072b1'
    await bd.exec(`update public.plt_usuarios set espiao_sessao = '${TESTE}' where id = '${P.bia}'`)
    await deveRecusar(moderar('bia', 'silenciar', 'ana'), 'a Bia (administradora) dentro de um teste: moderar recusa', /No teste, isto não sai do sistema/)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar_v2('${AUTH.bia}', ${CP}, null, true)`,
      'dentro de um teste: a porta nova de gravar recusa', /No teste, isto não sai do sistema/)
    await bd.exec(`update public.plt_usuarios set espiao_sessao = null where id = '${P.bia}'`)
    const s5 = (await um(moderar('bia', 'silenciar', 'ana'))).r
    conferir(js(s5.alvos) === js([P.ana]), 'fora do teste, a mesma Bia modera de novo', js(s5))

    titulo('SESSAO-72b · quem age é a pessoa do login conferido — nunca auth.uid() direto')
    const corpos = await linhas(`select proname, prosrc from pg_proc where proname in ('plt_fn_chat_chamada_moderar', 'plt_fn_chat_gravacao_iniciar_v2')`)
    conferir(corpos.length === 2 && corpos.every((c) => !c.prosrc.includes('auth.uid()') && c.prosrc.includes('fn_chat_chamada_pessoa(p_auth)')),
      'as duas portas: a pessoa vem de fn_chat_chamada_pessoa(p_auth), sem auth.uid()', corpos.map((c) => c.proname).join(', '))
    // um membro comum, com a regra da main (a permissão de administrar grupos) — vale como quem administra
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.edu}', ${C})`)
    await deveRecusar(moderar('edu', 'silenciar', 'bia'), 'o Edu, membro comum: não silencia', /só quem administra/i)
    await bd.exec(`update public.plt_usuarios set permissoes_extra = array['chat.grupos.administrar'] where id = '${P.edu}'`)
    const s6 = (await um(moderar('edu', 'silenciar', 'bia'))).r
    conferir(js(s6.alvos) === js([P.bia]), 'com a permissão de administrar grupos (a mesma regra da main), o Edu silencia', js(s6))
    await bd.exec(`update public.plt_usuarios set permissoes_extra = '{}' where id = '${P.edu}'`)

    titulo('SESSAO-72 · a varredura das funções de regra continua em zero')
    const varredura = await linhas(VARREDURA)
    conferir(varredura.length === 0, 'nenhuma função usada em regra sem permissão para quem está logado', js(varredura))

    titulo('SESSAO-72 · EXPLAIN com volume ×100 (as consultas de moderar)')
    await bd.exec(`
      set constraints all immediate;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_guardar;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_push;
      insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video, situacao, criada_em, atendida_em, encerrada_em)
      select ${GRUPO}, '${P.ana}', false, 'encerrada', now() - (g || ' minutes')::interval,
             now() - (g || ' minutes')::interval, now() - (g || ' minutes')::interval + interval '3 minutes'
        from generate_series(1, 100000) g;
      insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em, saiu_em)
      select c.id, x.u, 'atendeu', c.criada_em, c.encerrada_em
        from public.plt_chat_chamadas c
        cross join (values ('${P.ana}'::uuid), ('${P.bia}'::uuid), ('${P.cid}'::uuid)) x(u)
       where c.id > ${CP}
      on conflict do nothing;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_guardar;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_push;
      analyze public.plt_chat_chamadas;
      analyze public.plt_chat_chamada_participantes;
    `)
    async function medir(nome, sql) {
      const plano = (await linhas(`explain (analyze, buffers) ${sql}`)).map((l) => l['QUERY PLAN'])
      const tempo = velocidade.tempoDoPlano(plano)
      const seq = plano.some((l) => /Seq Scan on plt_chat_chamada/.test(l))
      console.log(`    ${nome}: ${tempo.toFixed(2)} ms${seq ? ' (VARREDURA SEQUENCIAL)' : ''}`)
      for (const l of plano) console.log(`      ${l}`)
      // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas
      conferir(!seq, `${nome}: pelo índice, sem varredura sequencial`)
      await velocidade(`${nome}: ≤ 50 ms`, async (n) => (n === 1 ? tempo
        : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${sql}`))), (ms) => ms < 50)
    }
    await medir('quem está dentro da chamada (a pessoa e o alvo)', `
      select 1 from public.plt_chat_chamada_participantes p
       where p.chamada_id = ${C} and p.usuario_id = '${P.bia}' and p.entrou_em is not null and p.saiu_em is null`)
    await medir('"silenciar todos": os que estão dentro', `
      select coalesce(array_agg(p.usuario_id order by p.entrou_em), '{}')
        from public.plt_chat_chamada_participantes p
       where p.chamada_id = ${C} and p.usuario_id <> '${P.ana}' and p.entrou_em is not null and p.saiu_em is null`)
    // SESSAO-102: grava, mas "silenciar todos" é idempotente (já roda 20 vezes por medida)
    await velocidade('a porta de moderar inteira, com volume: ≤ 50 ms (média de 20)', async () => {
      const t0 = velocidade.agora()
      for (let i = 0; i < 20; i++) await bd.query(moderar('ana', 'silenciar_todos', null))
      const media = (velocidade.agora() - t0) / 20
      console.log(`    a porta inteira (silenciar todos, 20×): ${media.toFixed(2)} ms em média`)
      return media
    }, (ms) => ms < 50)
  } finally {
    await bd.exec('rollback')
    await como(null)
  }
}
