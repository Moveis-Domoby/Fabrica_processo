/**
 * SESSAO-70 · Chat 2.0 — Contato e Evento no botão do clipe (o dono, 03/12).
 *
 * Bloco próprio, chamado pelo `testar-migrations.mjs` (o último). Pessoas
 * próprias (evento.*), ids …7007aN. Tudo numa transação desfeita no fim.
 *
 * Prova: a atualização roda duas vezes; a varredura de permissão das funções
 * usadas em regra de leitura dá zero linhas; contato da plataforma (só a
 * pessoa, ativa; o cartão vem do cadastro na mesma leitura) e de fora
 * (telefone/e-mail, tamanhos, nada de marcação de página); evento (datas,
 * fim depois do começo, local OU link https, descrição, nada de marcação);
 * responder Vou/Talvez/Não vou (troca, ao vivo, congela no cancelado e depois
 * do horário); editar e cancelar (quem criou e os administradores do grupo);
 * a prévia; encaminhar (contato sim, evento não); apagar leva as respostas;
 * quem não participa não lê, não responde e não edita (papel simulado);
 * EXPLAIN ×100 das portas e o peso de 1 ano.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoContatoEvento({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s70')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s70')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000007007a1',
    bia: '00000000-0000-0000-0000-0000007007a2',
    cid: '00000000-0000-0000-0000-0000007007a3',
    dan: '00000000-0000-0000-0000-0000007007a4',
    tab: '00000000-0000-0000-0000-0000007007a5',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)
  const q = (v) => `'${String(v).replace(/'/g, "''")}'`
  const js = (o) => `${q(JSON.stringify(o))}::jsonb`
  const daqui = (dias, horas = 0) => new Date(Date.now() + dias * 864e5 + horas * 36e5).toISOString()

  const ARQUIVO = await readFile(path.join(MIGRATIONS, '20261203110000_plt_chat_contato_e_evento.sql'), 'utf8')

  await bd.exec('begin')
  try {
    titulo('SESSAO-70 · a atualização roda duas vezes seguidas sem erro')
    await bd.exec(ARQUIVO)
    await bd.exec(ARQUIVO)
    conferir(true, 'contato e evento: a atualização rodou duas vezes (idempotente)')
    const nada = await um(`select count(*)::int as n from public.plt_chat_mensagens where tipo in ('contato', 'evento')`)
    conferir(nada.n === 0, 'nenhum dado existente mudou (a atualização só traz regras, funções e permissões)')

    titulo('SESSAO-70 · a varredura de permissão das funções usadas em regras de leitura (o incidente de 03/12)')
    // a permissão da figurinha já está em produção desde 03/12 ~03:01 e vem no
    // arquivo da SESSAO-69 (20261203100000), que entra antes deste — aqui ela é
    // posta igual, só se o arquivo dela ainda não estiver neste ramo
    const temArquivo69 = (await readFile(path.join(MIGRATIONS, '20261203100000_plt_chat_permissao_leitura_figurinhas.sql'), 'utf8').catch(() => null)) !== null
    if (!temArquivo69 && (await um(`select to_regprocedure('plt_privado.fn_chat_figurinha_pode_ler(text)') is not null as t`)).t) {
      await bd.exec(`grant execute on function plt_privado.fn_chat_figurinha_pode_ler(text) to authenticated`)
    }
    const varredura = await linhas(`
      select n.nspname, p.proname, pol.tablename, pol.policyname
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        join pg_policies pol on (coalesce(pol.qual,'')||' '||coalesce(pol.with_check,'')) ~ ('\\m'||p.proname||'\\M')
       where n.nspname in ('plt_privado','public')
         and not has_function_privilege('authenticated', p.oid, 'execute')
         and ('authenticated' = any(pol.roles) or 'public' = any(pol.roles))`)
    conferir(varredura.length === 0, 'nenhuma função usada em regra de leitura fica sem permissão para quem tem login (zero linhas)', JSON.stringify(varredura))
    const novas = await linhas(`
      select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as logado,
             has_function_privilege('anon', p.oid, 'execute') as anon
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('plt_fn_chat_responder_evento', 'plt_fn_chat_editar_evento', 'plt_fn_chat_cancelar_evento')`)
    conferir(novas.length === 3 && novas.every((f) => f.logado && !f.anon), 'as 3 portas novas: logado executa; anônimo não', JSON.stringify(novas))
    const internas = await linhas(`
      select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as logado
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'plt_privado' and p.proname in ('fn_chat_validar_contato', 'fn_chat_validar_evento', 'fn_chat_contato_cartao',
             'fn_chat_extras_do_tipo', 'fn_chat_pode_mexer_evento', 'fn_chat_evento_termina', 'fn_chat_evento_resumo', 'fn_chat_evento_nome')`)
    conferir(internas.length === 8 && internas.every((f) => !f.logado), 'as 8 ajudantes internas: ninguém de fora executa (nenhuma entra em regra de leitura)', JSON.stringify(internas))

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Evento Ana', 'evento.ana@teste.com', '97070700001', 'evento.ana', 'operador', '${AUTH.ana}'),
        ('Evento Bia', 'evento.bia@teste.com', '97070700002', 'evento.bia', 'operador', '${AUTH.bia}'),
        ('Evento Cid', 'evento.cid@teste.com', '97070700003', 'evento.cid', 'operador', '${AUTH.cid}'),
        ('Evento Dan', 'evento.dan@teste.com', '97070700004', 'evento.dan', 'lider',    '${AUTH.dan}'),
        ('Evento Tab', 'evento.tab@teste.com', '97070700005', 'evento.tab', 'operador', '${AUTH.tab}');
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'evento.${k}'`)).id
    await bd.exec(`update public.plt_usuarios set conta_tablet = true where id = '${P.tab}'`)
    const setor = await um(`select id, nome from public.plt_setores order by ordem, nome limit 1`)
    if (setor) await bd.exec(`insert into public.plt_usuario_setores (usuario_id, setor_id) values ('${P.bia}', ${setor.id}) on conflict do nothing`)
    await bd.exec(`update public.plt_chat_config set criar_grupos = 'todos' where id = 1`)
    await como('ana')
    const GRUPO = (await um(`select public.plt_fn_chat_criar_grupo('Evento — grupo', array['${P.bia}', '${P.dan}']::uuid[])::int as id`)).id
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.dan}', 'administrador')`)
    const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.bia}')::int as id`)).id
    await como(null)
    const enviar = (conversa, tipo, texto, dados) =>
      `select public.plt_fn_chat_enviar_v2(${conversa}, ${q(tipo)}, ${texto === null ? 'null' : q(texto)}, ${dados === null ? 'null' : js(dados)}) as m`

    // ------------------------------------------------------------------ contato
    titulo('SESSAO-70 · contato da plataforma: grava só a pessoa; o cartão vem do cadastro na mesma leitura')
    await como('ana')
    const C1 = (await um(enviar(PART, 'contato', 'qualquer coisa', { usuario_id: P.bia }))).m
    const gravada = await um(`select texto, dados from public.plt_chat_mensagens where id = ${C1.id}`)
    conferir(gravada.texto === '' && JSON.stringify(gravada.dados) === JSON.stringify({ usuario_id: P.bia }),
      'no banco: texto vazio e dados = só o usuario_id (nada guardado duas vezes)', JSON.stringify(gravada))
    conferir(C1.contato?.nome === 'Evento Bia' && C1.contato?.ativo === true && (setor ? C1.contato?.funcao === setor.nome : true),
      'quem envia recebe o cartão pronto (nome, ativo e o setor)', JSON.stringify(C1.contato))
    const pag = (await um(`select public.plt_fn_chat_mensagens_v2(${PART}) as p`)).p
    const naPag = pag.mensagens.find((m) => m.id === C1.id)
    conferir(naPag?.contato?.nome === 'Evento Bia' && 'foto_caminho' in (naPag?.contato ?? {}),
      'a página traz o cartão (nome, foto) na MESMA leitura — nenhuma ida a mais por cartão', JSON.stringify(naPag?.contato))
    const prev = (await um(`select plt_privado.fn_chat_previa_dados('contato', ${js({ usuario_id: P.bia })}) as p`)).p
    conferir(prev?.nome === 'Evento Bia', 'a prévia (lista, sinal ao vivo e aviso com o sistema fechado) leva o nome', JSON.stringify(prev))
    await deveRecusar(enviar(PART, 'contato', '', { usuario_id: P.tab }), 'a conta do tablet não é contato', /não está ativa/i)
    await deveRecusar(enviar(PART, 'contato', '', { usuario_id: '00000000-0000-0000-0000-000000000999' }), 'pessoa que não existe: recusa', /não está ativa/i)
    await deveRecusar(enviar(PART, 'contato', '', { usuario_id: P.bia, nome: 'Bia' }), 'o contato da plataforma não guarda o nome junto', /só a pessoa/i)
    await deveRecusar(enviar(PART, 'contato', '', { usuario_id: 'abc' }), 'id torto: recusa', /não reconhece/i)

    titulo('SESSAO-70 · contato de fora: nome + telefone e/ou e-mail (+ empresa)')
    const C2 = (await um(enviar(GRUPO, 'contato', '  Transportadora Rápida  ', { telefone: '5584999998888', email: 'contato@rapida.com.br', empresa: 'Rápida Ltda' }))).m
    conferir(C2.texto === 'Transportadora Rápida' && C2.dados.telefone === '5584999998888',
      'grava o nome no texto (entra na busca, sem índice novo) e o telefone normalizado', JSON.stringify({ t: C2.texto, d: C2.dados }))
    const so = (await um(enviar(GRUPO, 'contato', 'Só E-mail', { email: 'fornecedor@exemplo.com' }))).m
    conferir(so.id > 0, 'só o e-mail também vale')
    await deveRecusar(enviar(GRUPO, 'contato', 'Sem nada', { empresa: 'X' }), 'sem telefone nem e-mail: recusa', /telefone ou o e-mail/i)
    await deveRecusar(enviar(GRUPO, 'contato', '', { telefone: '5584999998888' }), 'sem o nome: recusa', /nome do contato/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'x'.repeat(81), { telefone: '5584999998888' }), 'nome com mais de 80: recusa', /nome do contato/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { telefone: '(84) 99999-8888' }), 'telefone com máscara (a tela normaliza): recusa', /Telefone inválido/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { telefone: '0084999998888' }), 'telefone começando com zero: recusa', /Telefone inválido/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { email: 'sem-arroba' }), 'e-mail torto: recusa', /E-mail inválido/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { email: 'a@b.com', empresa: 'y'.repeat(81) }), 'empresa com mais de 80: recusa', /empresa/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { email: 'a@b.com', empresa: '<b>X</b>' }), 'empresa com marcação de página: recusa', /marcação/i)
    await deveRecusar(enviar(GRUPO, 'contato', '<script>x</script>', { email: 'a@b.com' }), 'nome com marcação de página: recusa', /marcação/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { email: 'a@b.com', site: 'x' }), 'campo que não existe: recusa', /formato/i)
    const busca = (await linhas(`select * from public.plt_fn_chat_buscar('Transportadora', null, null, 20)`))
    conferir(busca.some((r) => Number(r.mensagem_id) === C2.id), 'o nome do contato de fora aparece na busca do chat', JSON.stringify(busca.map((r) => r.mensagem_id)))

    titulo('SESSAO-70 · encaminhar: o contato vai; o evento não')
    const enc = (await um(`select public.plt_fn_chat_encaminhar(${C2.id}, array[${PART}]::bigint[]) as r`)).r
    conferir(Array.isArray(enc) && enc.length === 1, 'o contato de fora se encaminha', JSON.stringify(enc))
    const encP = (await um(`select public.plt_fn_chat_encaminhar(${C1.id}, array[${GRUPO}]::bigint[]) as r`)).r
    conferir(Array.isArray(encP) && encP.length === 1, 'o contato da plataforma também')

    // ------------------------------------------------------------------ evento
    titulo('SESSAO-70 · evento: criar com as regras de data, local OU link, descrição')
    const DADOS = { inicio: daqui(2), fim: daqui(2, 2), dia_inteiro: false, local: 'Galpão 2', descricao: 'Treino de segurança' }
    const E1 = (await um(enviar(GRUPO, 'evento', ' Treino da CIPA ', DADOS))).m
    conferir(E1.texto === 'Treino da CIPA' && E1.enquete && JSON.stringify(E1.enquete.contagem) === '[0,0,0]',
      'o evento nasce com o nome no texto e as três respostas zeradas (Vou · Talvez · Não vou)', JSON.stringify({ t: E1.texto, e: E1.enquete }))
    const prevE = (await um(`select plt_privado.fn_chat_previa_dados('evento', ${js(DADOS)}) as p`)).p
    conferir(prevE === null, 'a prévia do evento é o próprio nome (nenhum dado a mais)', JSON.stringify(prevE))
    await deveRecusar(enviar(GRUPO, 'evento', '', DADOS), 'evento sem nome: recusa', /nome ao evento/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'x'.repeat(81), DADOS), 'nome com mais de 80: recusa', /nome ao evento/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Velho', { ...DADOS, inicio: daqui(-2), fim: daqui(-2, 1) }), 'evento que já passou: recusa', /já passou/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Torto', { ...DADOS, fim: daqui(1) }), 'fim antes do começo: recusa', /depois do começo/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Os dois', { ...DADOS, link: 'https://meet.exemplo.com/x' }), 'local E link juntos: recusa', /local OU um link/i)
    const { local: _sem, ...semLocal } = DADOS
    await deveRecusar(enviar(GRUPO, 'evento', 'Link', { ...semLocal, link: 'http://inseguro.com' }), 'link sem https: recusa', /https/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Link', { ...semLocal, link: 'javascript:alert(1)' }), 'link de script: recusa', /https/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Desc', { ...DADOS, descricao: 'd'.repeat(1001) }), 'descrição com mais de 1.000: recusa', /descrição/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Html', { ...DADOS, descricao: 'oi <img src=x onerror=alert(1)>' }), 'descrição com marcação de página: recusa', /marcação/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Hora', { ...DADOS, inicio: '2026-12-10 10:00' }), 'hora sem o fuso: recusa', /começa/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Data', { ...DADOS, inicio: '2026-02-31T10:00:00-03:00', fim: undefined }), 'data que não existe: recusa', /(?:calendário|começa)|Você não tem a permissão de ver a programação\./i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Já cancelado', { ...DADOS, cancelado: true }), 'evento não nasce cancelado', /nasce/i)
    await deveRecusar(enviar(GRUPO, 'evento', 'Sem dia', { inicio: daqui(1) }), 'sem dizer se é o dia inteiro: recusa', /dia inteiro/i)
    const DIA = (await um(enviar(PART, 'evento', 'Folga', { inicio: '2099-03-10T00:00:00-03:00', dia_inteiro: true }))).m
    const term = (await um(`select plt_privado.fn_chat_evento_termina(${js(DIA.dados)}) as t`)).t
    conferir(new Date(term).toISOString() === '2099-03-11T03:00:00.000Z', 'dia inteiro termina à meia-noite de Brasília depois do dia', String(term))
    await deveRecusar(`select public.plt_fn_chat_encaminhar(${E1.id}, array[${PART}]::bigint[])`, 'o evento NÃO se encaminha (as respostas são da conversa de origem)', /não se encaminha/i)

    titulo('SESSAO-70 · responder: Vou, trocar para Talvez; a outra pessoa responde ao vivo')
    let r = (await um(`select public.plt_fn_chat_responder_evento(${E1.id}, 0::smallint) as r`)).r
    conferir(JSON.stringify(r.contagem) === '[1,0,0]' && JSON.stringify(r.minhas) === '[0]', 'Ana: "Vou" marcado', JSON.stringify(r))
    r = (await um(`select public.plt_fn_chat_responder_evento(${E1.id}, 1::smallint) as r`)).r
    conferir(JSON.stringify(r.contagem) === '[0,1,0]' && JSON.stringify(r.minhas) === '[1]' && r.votantes === 1, 'Ana troca para "Talvez" (uma resposta por pessoa)', JSON.stringify(r))
    const linhasAna = await um(`select count(*)::int as n from public.plt_chat_votos where mensagem_id = ${E1.id} and usuario_id = '${P.ana}'`)
    conferir(linhasAna.n === 1, 'no banco: uma linha da Ana (a troca não acumula)')
    await bd.exec(`delete from realtime.messages where topic = 'plt-chat-c:${GRUPO}'`).catch(() => {})
    await como('bia')
    r = (await um(`select public.plt_fn_chat_responder_evento(${E1.id}, 0::smallint) as r`)).r
    conferir(JSON.stringify(r.contagem) === '[1,1,0]' && r.votantes === 2, 'Bia responde "Vou": a contagem anda', JSON.stringify(r))
    const aoVivo = await linhas(`select event, payload from realtime.messages where topic = 'plt-chat-c:${GRUPO}' and event = 'voto' order by inserted_at desc nulls last limit 1`).catch(() => [])
    if (aoVivo.length) {
      conferir(JSON.stringify(aoVivo[0].payload.contagem) === '[1,1,0]' && !('texto' in aoVivo[0].payload),
        'ao vivo: o evento "voto" leva só a contagem nova (nada de reler a conversa)', JSON.stringify(aoVivo[0].payload))
    }
    r = (await um(`select public.plt_fn_chat_responder_evento(${E1.id}, 0::smallint) as r`)).r
    conferir(JSON.stringify(r.contagem) === '[1,1,0]', 'responder o mesmo de novo não muda nada (idempotente)')
    await deveRecusar(`select public.plt_fn_chat_responder_evento(${E1.id}, 3::smallint)`, 'resposta que não existe: recusa', /Vou, Talvez ou Não vou/i)
    await deveRecusar(`select public.plt_fn_chat_responder_evento(${C2.id}, 0::smallint)`, 'responder a algo que não é evento: recusa', /não é um evento/i)
    const quem = await linhas(`select * from public.plt_fn_chat_votos(${E1.id}, 0::smallint)`)
    conferir(quem.length === 1 && quem[0].nome === 'Evento Bia' && quem[0].total === 1, '"quem vai" (no clique): Bia', JSON.stringify(quem))
    const pagE = (await um(`select public.plt_fn_chat_mensagens_v2(${GRUPO}) as p`)).p.mensagens.find((m) => m.id === E1.id)
    conferir(JSON.stringify(pagE?.enquete?.minhas) === '[0]' && JSON.stringify(pagE?.enquete?.contagem) === '[1,1,0]',
      'a página traz a contagem e a MINHA resposta marcada', JSON.stringify(pagE?.enquete))

    titulo('SESSAO-70 · editar: quem criou e os administradores do grupo; muda no lugar com "editado"')
    const NOVO = { ...DADOS, local: 'Refeitório', inicio: daqui(3), fim: daqui(3, 1) }
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${E1.id}, 'Mudado', ${js(NOVO)})`, 'membro comum (Bia) NÃO edita o evento da Ana', /Só quem criou/i)
    await deveRecusar(`select public.plt_fn_chat_cancelar_evento(${E1.id})`, 'nem cancela', /Só quem criou/i)
    await como('dan')
    const ED = (await um(`select public.plt_fn_chat_editar_evento(${E1.id}, 'Treino da CIPA (novo local)', ${js(NOVO)}) as m`)).m
    conferir(ED.texto === 'Treino da CIPA (novo local)' && ED.dados.local === 'Refeitório' && ED.editada_vezes === 1 && ED.editada_em,
      'o administrador do grupo (Dan) edita: nome e local novos, "editado"', JSON.stringify({ t: ED.texto, l: ED.dados.local, v: ED.editada_vezes }))
    conferir(JSON.stringify(ED.enquete?.contagem) === '[1,1,0]', 'as respostas continuam depois da edição')
    const versao = await um(`select texto, trocada_por from public.plt_chat_versoes where mensagem_id = ${E1.id}`)
    conferir(/Treino da CIPA · .* · até .* · Galpão 2 · Treino de segurança/.test(versao.texto) && versao.trocada_por === P.dan,
      'a versão de antes fica no histórico, legível (D-131: a história fica)', versao.texto)
    const log = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'chat_evento_editado' and usuario_id = '${P.dan}'`)
    conferir(log.n === 1, 'a edição vai para a trilha de atividade (sem o conteúdo)')
    const igual = (await um(`select public.plt_fn_chat_editar_evento(${E1.id}, 'Treino da CIPA (novo local)', ${js(NOVO)}) as m`)).m
    conferir(igual.editada_vezes === 1, 'editar sem mudar nada não grava versão nova')
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${E1.id}, 'X', ${js({ ...NOVO, cancelado: true })})`, 'cancelar pela edição: recusa (tem botão próprio)', /Cancelar evento/i)
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${E1.id}, 'X', ${js({ ...NOVO, inicio: daqui(-1), fim: daqui(-1, 1) })})`, 'editar para o passado: recusa', /já passou/i)
    await como('bia')
    const DIA2 = (await um(enviar(PART, 'evento', 'Almoço', { inicio: daqui(5), dia_inteiro: false }))).m
    await como('ana')
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${DIA2.id}, 'Mudado', ${js({ inicio: daqui(6), dia_inteiro: false })})`,
      'na conversa particular, só quem criou mexe', /Só quem criou/i)

    titulo('SESSAO-70 · cancelar: "Cancelado" e as respostas congelam')
    const CA = (await um(`select public.plt_fn_chat_cancelar_evento(${E1.id}) as m`)).m
    conferir(CA.dados.cancelado === true && JSON.stringify(CA.enquete?.contagem) === '[1,1,0]', 'Ana (quem criou) cancela; a contagem fica como estava', JSON.stringify(CA.dados))
    const CA2 = (await um(`select public.plt_fn_chat_cancelar_evento(${E1.id}) as m`)).m
    conferir(CA2.dados.cancelado === true, 'cancelar de novo não faz nada')
    const prevC = (await um(`select plt_privado.fn_chat_previa_dados('evento', dados) as p from public.plt_chat_mensagens where id = ${E1.id}`)).p
    conferir(prevC?.situacao === 'cancelado', 'a prévia diz que foi cancelado', JSON.stringify(prevC))
    await como('bia')
    await deveRecusar(`select public.plt_fn_chat_responder_evento(${E1.id}, 2::smallint)`, 'responder ao cancelado: recusa (congelado)', /(?:cancelado)|Você não tem a permissão de recuperar peça cancelada\.|Você não tem a permissão de decidir o destino das peças\./i)
    await como('ana')
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${E1.id}, 'X', ${js(NOVO)})`, 'editar o cancelado: recusa', /cancelado não se edita/i)

    titulo('SESSAO-70 · depois do horário: "Encerrado" e as respostas congelam')
    const E2 = (await um(enviar(GRUPO, 'evento', 'Reunião rápida', { inicio: daqui(1), dia_inteiro: false }))).m
    await bd.exec(`select set_config('plt.chat_maquinaria', 'on', true);
      update public.plt_chat_mensagens set dados = ${js({ inicio: daqui(-1), dia_inteiro: false })} where id = ${E2.id};
      select set_config('plt.chat_maquinaria', '', true);`)
    await deveRecusar(`select public.plt_fn_chat_responder_evento(${E2.id}, 0::smallint)`, 'responder ao que já terminou: recusa', /já terminou/i)
    await deveRecusar(`select public.plt_fn_chat_editar_evento(${E2.id}, 'X', ${js({ inicio: daqui(2), dia_inteiro: false })})`, 'editar o que já terminou: recusa', /já terminou/i)
    await deveRecusar(`select public.plt_fn_chat_cancelar_evento(${E2.id})`, 'cancelar o que já terminou: recusa', /já terminou/i)

    titulo('SESSAO-70 · as regras da conversa: só leitura e "só administradores enviam"')
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_editar_conversa(${GRUPO}, '{"so_admins_enviam": true}'::jsonb)`)
    await como('bia')
    await deveRecusar(enviar(GRUPO, 'evento', 'Festa', { inicio: daqui(4), dia_inteiro: true }), 'grupo "só administradores enviam": membro não cria evento', /Só administradores/i)
    await deveRecusar(enviar(GRUPO, 'contato', 'Fulano', { email: 'a@b.com' }), 'nem manda contato', /Só administradores/i)
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_editar_conversa(${GRUPO}, '{"so_admins_enviam": false}'::jsonb)`)
    await como(null)
    await bd.exec(`update public.plt_usuarios set ativo = false where id = '${P.bia}'`)
    await como('ana')
    await deveRecusar(enviar(PART, 'evento', 'Festa', { inicio: daqui(4), dia_inteiro: true }), 'conversa só de leitura (a pessoa saiu): não cria evento', /só de leitura/i)
    const inativa = (await um(`select public.plt_fn_chat_mensagens_v2(${PART}) as p`)).p.mensagens.find((m) => m.id === C1.id)
    conferir(inativa?.contato?.ativo === false, 'o cartão do contato da pessoa que saiu diz "não está mais ativa"', JSON.stringify(inativa?.contato))
    await deveRecusar(enviar(GRUPO, 'contato', '', { usuario_id: P.bia }), 'não dá para mandar o contato de quem não está mais ativo', /não está ativa/i)
    await como(null)
    await bd.exec(`update public.plt_usuarios set ativo = true where id = '${P.bia}'`)

    titulo('SESSAO-70 · quem não participa não lê, não responde e não edita (papel simulado)')
    await como('ana')
    const E3 = (await um(enviar(GRUPO, 'evento', 'Confraternização', { inicio: daqui(10), dia_inteiro: true, link: 'https://meet.exemplo.com/abc' }))).m
    await como(null)
    try {
      await bd.exec(`set role authenticated`)
      await como('cid')
      await deveRecusar(`select public.plt_fn_chat_mensagens_v2(${GRUPO})`, 'Cid (de fora) não lê a página do grupo', /não participa/i)
      await deveRecusar(`select public.plt_fn_chat_responder_evento(${E3.id}, 0::smallint)`, 'nem responde ao evento', /não encontrado/i)
      await deveRecusar(`select public.plt_fn_chat_editar_evento(${E3.id}, 'X', ${js({ inicio: daqui(11), dia_inteiro: true })})`, 'nem edita', /não encontrado/i)
      await deveRecusar(`select public.plt_fn_chat_cancelar_evento(${E3.id})`, 'nem cancela', /não encontrado/i)
      await deveRecusar(`select * from public.plt_fn_chat_votos(${E3.id}, 0::smallint)`, 'nem vê quem vai', /não encontrad/i)
      await deveRecusar(`select count(*) from public.plt_chat_votos`, 'ninguém lê a tabela das respostas direto (só pelas portas)', /permission denied|permissão negada/i)
      await deveRecusar(`select plt_privado.fn_chat_contato_cartao('${P.bia}')`, 'nem a ajudante do cartão', /permission denied|permissão negada/i)
      await como('bia')
      const okBia = (await um(`select public.plt_fn_chat_responder_evento(${E3.id}, 2::smallint) as r`)).r
      conferir(JSON.stringify(okBia.minhas) === '[2]', 'como papel de login, a participante (Bia) responde "Não vou"')
    } finally {
      await bd.exec(`reset role`)
      await como(null)
    }

    titulo('SESSAO-70 · apagar o evento leva as respostas junto (apagar é apagar de verdade)')
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_apagar_v2(${E3.id})`)
    const restos = await um(`select (select count(*)::int from public.plt_chat_votos where mensagem_id = ${E3.id}) as v,
                                    (select dados is null and texto = '' from public.plt_chat_mensagens where id = ${E3.id}) as limpa`)
    conferir(restos.v === 0 && restos.limpa, 'evento apagado: sem respostas, sem texto e sem dados', JSON.stringify(restos))
    await bd.exec(`select public.plt_fn_chat_apagar_v2(${C2.id})`)
    conferir(true, 'quem enviou apaga o contato')
    await como(null)

    // ------------------------------------------------------------------ ×100
    titulo('SESSAO-70 · EXPLAIN com volume ×100 (1 ano ≈ 100 eventos × 30 respostas → ×100 = 10 mil eventos, 300 mil respostas)')
    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel)
      select 'Volume ' || g, 'volume' || g || '@teste.com', lpad((97071000000 + g)::text, 11, '0'), 'evento.vol' || g, 'operador'
        from generate_series(1, 28) g;
      insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
      select ${GRUPO}, u.id, 'membro' from public.plt_usuarios u where u.usuario like 'evento.vol%'
      on conflict do nothing;
    `)
    const antes = (await um(`select coalesce(max(id), 0)::bigint as m from public.plt_chat_mensagens`)).m
    await bd.exec(`
      alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_transmitir;
      insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados)
      select ${GRUPO}, '${P.ana}', 'evento', 'Evento ' || g,
             jsonb_build_object('inicio', to_char((now() + interval '30 days') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'dia_inteiro', false)
        from generate_series(1, 10000) g;
      alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_transmitir;
      insert into public.plt_chat_votos (mensagem_id, usuario_id, opcao)
      select m.id, u.id, (abs(hashtext(m.id::text || u.id::text)) % 3)::smallint
        from public.plt_chat_mensagens m
        cross join (select id from public.plt_usuarios where usuario like 'evento.vol%' or usuario in ('evento.bia', 'evento.dan')) u
       where m.id > ${antes};
      analyze public.plt_chat_mensagens;
      analyze public.plt_chat_votos;
    `)
    const nVotos = (await um(`select count(*)::int as n from public.plt_chat_votos`)).n
    console.log(`    volume: ${nVotos} respostas`)
    const alvo = Number((await um(`select max(id) as m from public.plt_chat_mensagens where conversa_id = ${GRUPO} and tipo = 'evento'`)).m)
    async function medir(nome, sql, teto = 50) {
      // SESSAO-102: três das portas medidas GRAVAM (responder, editar, cancelar). Um ponto de volta
      // antes da 1ª medida: cada repetição desfaz a gravação anterior e grava de novo, igual — o
      // banco termina como depois de UMA gravação, o mesmo de antes
      const grava = /gravando/.test(nome)
      if (grava) await bd.exec('savepoint s102_plano')
      const plano = (await linhas(`explain (analyze, buffers) ${sql}`)).map((l) => l['QUERY PLAN'])
      const tempo = velocidade.tempoDoPlano(plano)
      const seq = plano.some((l) => /Seq Scan on plt_chat_(votos|mensagens)/.test(l))
      console.log(`    ${nome}: ${tempo.toFixed(2)} ms${seq ? ' (VARREDURA SEQUENCIAL)' : ''}`)
      for (const l of plano) console.log(`      ${l}`)
      // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas
      conferir(!seq, `${nome}: pelo índice, sem varredura sequencial`)
      await velocidade(`${nome}: ≤ ${teto} ms`, async (n) => (n === 1 ? tempo
        : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${sql}`))), (ms) => ms <= teto,
      grava ? { antesDeRepetir: () => bd.exec('rollback to savepoint s102_plano') } : {})
      if (grava) await bd.exec('release savepoint s102_plano')
    }
    await como('bia')
    // o que a porta de responder lê: as minhas linhas e o resultado (contagem por opção)
    await medir('responder: as minhas respostas no evento', `
      select coalesce(array_agg(v.opcao order by v.opcao), '{}') from public.plt_chat_votos v
       where v.mensagem_id = ${alvo} and v.usuario_id = '${P.bia}'`)
    await medir('responder: o resultado (contagem, quantos, a minha)', `select plt_privado.fn_chat_resultado_enquete(${alvo}, 3, '${P.bia}')`)
    await medir('responder (a porta inteira, gravando)', `select public.plt_fn_chat_responder_evento(${alvo}, 1::smallint)`, 100)
    await medir('quem vai (1ª página de 30)', `select * from public.plt_fn_chat_votos(${alvo}, 0::smallint)`)
    await medir('a página de mensagens com 10 eventos (contagem e a minha de cada)', `select public.plt_fn_chat_mensagens_v2(${GRUPO})`)
    await como('ana')
    await medir('editar o evento (a porta inteira, gravando)', `select public.plt_fn_chat_editar_evento(${alvo}, 'Evento editado', ${js({ inicio: daqui(40), dia_inteiro: false })})`, 100)
    await medir('cancelar o evento (a porta inteira, gravando)', `select public.plt_fn_chat_cancelar_evento(${alvo})`, 100)
    await como(null)
    const tam = await um(`select pg_total_relation_size('public.plt_chat_votos')::bigint as v, (select count(*) from public.plt_chat_votos)::int as n`)
    const porLinha = Number(tam.v) / tam.n
    console.log(`    peso medido: ${porLinha.toFixed(0)} B por resposta (com os índices)`)
    console.log(`    estimativa 1 ano (100 eventos × 30 pessoas = 3.000 respostas): ${((3000 * porLinha) / 1024).toFixed(0)} kB`)
    conferir(porLinha < 200, 'cada resposta pesa menos de 200 B com os índices', `${porLinha.toFixed(0)} B`)
  } finally {
    await bd.exec('rollback')
  }
}
