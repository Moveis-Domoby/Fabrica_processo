// ============================================================================
// SESSAO-62 · Chat 2.0 · Emojis e figurinhas — o bloco da bateria
// (importado pelo testar-migrations.mjs depois do bloco da fundação: reaplica
// a migration das figurinhas por cima — E-81 — e prova o tipo ligado, o
// arquivo único pelo conteúdo, as portas, as permissões, os limites, a
// limpeza da madrugada e o volume ×100 com EXPLAIN).
// ============================================================================
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export async function blocoS62({ bd, MIGRATIONS, titulo, conferir, velocidade, deveRecusar, linhas, comoChat, PESSOA }) {
  const MIG62 = '20261201120000_plt_chat2_figurinhas.sql'
  const sha = (n) => n.toString(16).padStart(64, '0')

  titulo('SESSAO-62 · a migration das figurinhas de novo (idempotente, por cima da fundação)')
  {
    let ok = true
    for (const rodada of [1, 2]) {
      try {
        await bd.exec(await readFile(path.join(MIGRATIONS, MIG62), 'utf8'))
      } catch (erro) {
        ok = false
        conferir(false, `${MIG62} (rodada ${rodada})`, erro.message)
      }
    }
    conferir(ok, 'a migration das figurinhas rodou duas vezes seguidas por cima da fundação')
  }

  const F = {}
  // uma conversa própria (o bloco da fundação mexe nas dela): a líder cria o
  // grupo com o Operador Um; o Operador Dois fica de fora
  await comoChat('lider')
  const CONV = (await linhas(`select public.plt_fn_chat_criar_canal('Figurinhas — Montagem', array['${PESSOA.op1}']::uuid[])::int as id`))[0].id
  await comoChat(null)
  titulo('SESSAO-62 · importar: o MESMO conteúdo é UMA figurinha só (dedupe pelo sha256)')
  {
    await comoChat('op1')
    const a = (await linhas(`select public.plt_fn_chat_figurinha_importar('${sha(0xa1)}', false, 40000, 512, 512) as f`))[0].f
    const a2 = (await linhas(`select public.plt_fn_chat_figurinha_importar('${sha(0xa1).toUpperCase()}', false, 40000, 512, 512) as f`))[0].f
    await comoChat('op2')
    const a3 = (await linhas(`select public.plt_fn_chat_figurinha_importar('${sha(0xa1)}', false, 40000, 512, 512) as f`))[0].f
    const qtd = (await linhas(`select count(*)::int as n from public.plt_chat_figurinhas where sha256 = '${sha(0xa1)}'`))[0].n
    conferir(a.id === a2.id && a.id === a3.id && qtd === 1 && a.minha === true && a3.minha === true,
      'o mesmo arquivo importado 3 vezes (2 pessoas, maiúsculas no nome) = UMA linha; cada pessoa a tem nas suas', JSON.stringify({ a, a2, a3, qtd }))
    F.a = a.id
    await comoChat('op1')
    F.b = (await linhas(`select (public.plt_fn_chat_figurinha_importar('${sha(0xb2)}', true, 300000, 512, 512)->>'id')::int as id`))[0].id
    await deveRecusar(`select public.plt_fn_chat_figurinha_importar('${sha(0xc3)}', false, 150000, 512, 512)`,
      'figurinha PARADA acima de 100 kB é recusada (P9)', /grande demais/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_importar('${sha(0xc4)}', true, 600000, 512, 512)`,
      'figurinha ANIMADA acima de 500 kB é recusada (P9)', /grande demais/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_importar('nao-e-um-hash', false, 1000, 512, 512)`,
      'nome de arquivo que não é o resumo do conteúdo é recusado', /formato/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_importar('${sha(0xc5)}', false, 1000, 800, 800)`,
      'figurinha maior que 512 × 512 é recusada', /512/i)
  }

  titulo('SESSAO-62 · enviar figurinha: o tipo ligado; o banco escreve os dados; recentes de uso')
  {
    await comoChat('op1')
    const antes = (await linhas(`select usada_em from public.plt_chat_minhas_figurinhas where usuario_id = '${PESSOA.op1}' and figurinha_id = ${F.a}`))[0].usada_em
    const m = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.a}), null, 'aaaaaaaa-0000-4000-8000-000000000062') as m`))[0].m
    conferir(m.tipo === 'figurinha' && m.dados.figurinha_id === F.a && m.dados.sha256 === sha(0xa1) && m.dados.animada === false && m.texto === '',
      'enviar só com o id: a mensagem volta com o sha256 e "animada" escritos pelo BANCO', JSON.stringify(m.dados))
    const depois = (await linhas(`select usada_em from public.plt_chat_minhas_figurinhas where usuario_id = '${PESSOA.op1}' and figurinha_id = ${F.a}`))[0].usada_em
    conferir(new Date(depois) >= new Date(antes), 'enviar marca "usei agora" na coleção de quem enviou (a ordem "recentes de uso")')
    const m2 = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.a}, 'sha256', '${sha(0xff)}', 'animada', true)) as m`))[0].m
    conferir(m2.dados.sha256 === sha(0xa1) && m2.dados.animada === false,
      'quem envia NÃO consegue mentir o arquivo: o banco reescreve sha256/animada a partir do id', JSON.stringify(m2.dados))
    const sinal = (await linhas(`select payload from realtime.messages where topic = 'plt-chat-c:${CONV}' and event = 'mensagem' order by inserted_at desc limit 1`))[0]?.payload
    conferir(sinal?.tipo === 'figurinha' && sinal?.dados?.sha256 === sha(0xa1), 'a figurinha vai ao vivo para a conversa com os dados completos', JSON.stringify(sinal?.dados))
    await deveRecusar(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', 999999))`,
      'figurinha que não existe é recusada', /não existe mais/i)
    await deveRecusar(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', '{}'::jsonb)`,
      'figurinha sem o id é recusada', /Escolha uma figurinha/i)
    const mx = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.a}, 'url', 'https://x')) as m`))[0].m
    conferir(Object.keys(mx.dados).sort().join() === 'animada,figurinha_id,sha256',
      'campo a mais (um endereço qualquer) NÃO fica gravado: o banco reescreve os dados só com o que conhece', JSON.stringify(mx.dados))
    await comoChat(null)
    await deveRecusar(`select plt_privado.fn_chat_validar_figurinha(jsonb_build_object('figurinha_id', ${F.a}, 'url', 'https://x'))`,
      'o validador sozinho recusa o campo a mais (vale para quem passar por fora do gatilho)', /formato/i)
    await comoChat('op1')
    await comoChat('op2')
    await deveRecusar(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.a}))`,
      'quem não participa da conversa não envia figurinha nela', /não participa/i)
    await comoChat(null)
    await deveRecusar(`insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados) values (${CONV}, '${PESSOA.op1}', 'figurinha', '', '{"figurinha_id": 999999}')`,
      'o validador vale também para quem grava direto na tabela (gatilho — M-14)', /não existe mais/i)
    F.msg = m.id
  }

  titulo('SESSAO-62 · revisão r1: ninguém pega figurinha que não viu (o número é sequencial)')
  {
    // op1 cria uma figurinha PESSOAL (de uma foto) e não manda para ninguém
    await comoChat('op1')
    F.c = (await linhas(`select (public.plt_fn_chat_figurinha_importar('${sha(0xc7)}', false, 30000, 512, 512)->>'id')::int as id`))[0].id
    for (const quem of ['lider', 'op2']) {
      await comoChat(quem)
      await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.c}, 'adicionar')`,
        `${quem} NÃO adiciona pelo número a figurinha pessoal de outra pessoa que nunca viu`, /não existe mais/i)
      await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.c}, 'favoritar')`,
        `${quem} NÃO favorita pelo número a figurinha que nunca viu`, /não existe mais/i)
    }
    await comoChat('lider')
    await deveRecusar(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.c}))`,
      'NÃO envia (numa conversa em que está) a figurinha de outra pessoa que nunca viu', /não existe mais/i)
    const naoTem = (await linhas(`select count(*)::int as n from public.plt_chat_minhas_figurinhas where figurinha_id = ${F.c} and usuario_id <> '${PESSOA.op1}'`))[0].n
    conferir(naoTem === 0, 'nenhuma tentativa pôs a figurinha alheia na coleção de ninguém', String(naoTem))
    // op1 manda na conversa em que a líder está: a líder passa a poder; op2 (fora da conversa) não
    await comoChat('op1')
    await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.c}))`)
    await comoChat('lider')
    const rl = (await linhas(`select public.plt_fn_chat_figurinha_acao(${F.c}, 'adicionar') as r`))[0].r
    conferir(rl.minha === true, 'depois que a dona ENVIA numa conversa em que a líder está, a líder pode adicionar', JSON.stringify(rl))
    const ml = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.c})) as m`))[0].m
    conferir(ml.dados.figurinha_id === F.c, '…e reenviar (encaminhar) a recebida', JSON.stringify(ml.dados))
    await comoChat('op2')
    await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.c}, 'favoritar')`,
      'quem está FORA da conversa continua sem ver', /não existe mais/i)
    // quem tem o arquivo tem o conteúdo: importar o mesmo resumo dá a figurinha
    const imp = (await linhas(`select public.plt_fn_chat_figurinha_importar('${sha(0xc7)}', false, 30000, 512, 512) as f`))[0].f
    conferir(imp.id === F.c && imp.minha === true, 'importar o MESMO conteúdo (quem tem o arquivo) dá a figurinha, sem duplicar', JSON.stringify(imp))
    const vaza = (await linhas(`select current_setting('plt.figurinha_importada', true) as v`))[0].v
    conferir(!vaza, 'a marca de "acabou de importar" não sobra depois da transação', String(vaza))
  }

  titulo('SESSAO-62 · minhas figurinhas: adicionar a recebida, favoritar, página com favoritas primeiro, remover')
  {
    // a figurinha B chega à líder por uma mensagem na conversa (revisão r1: só pega quem viu)
    await comoChat('op1')
    await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.b}))`)
    await comoChat('lider')
    await linhas(`select public.plt_fn_chat_figurinha_acao(${F.c}, 'remover')`)
    const r1 = (await linhas(`select public.plt_fn_chat_figurinha_acao(${F.b}, 'favoritar') as r`))[0].r
    conferir(r1.minha === true && r1.favorita === true, 'favoritar uma figurinha recebida já a põe nas minhas, como favorita', JSON.stringify(r1))
    const r2 = (await linhas(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'adicionar') as r`))[0].r
    const r2b = (await linhas(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'adicionar') as r`))[0].r
    conferir(r2.minha && !r2.favorita && r2b.minha, '"Adicionar às minhas" duas vezes = uma vez (idempotente)', JSON.stringify({ r2, r2b }))
    const pag = await linhas(`select * from public.plt_fn_chat_figurinhas_minhas()`)
    conferir(pag.length === 2 && pag[0].id === F.b && pag[0].favorita === true, 'a página das minhas vem com as favoritas primeiro', JSON.stringify(pag.map((p) => [p.id, p.favorita])))
    const ab = (await linhas(`select public.plt_fn_chat_figurinhas_abrir() as a`))[0].a
    conferir(ab.minhas.length === 2 && ab.admin === false && Array.isArray(ab.pacotes), 'abrir a aba Figurinhas = UMA ida: pacotes, a 1ª página das minhas e se é admin', JSON.stringify(ab))
    const r3 = (await linhas(`select public.plt_fn_chat_figurinha_acao(${F.b}, 'remover') as r`))[0].r
    const ainda = (await linhas(`select count(*)::int as n from public.plt_chat_figurinhas where id = ${F.b}`))[0].n
    conferir(r3.minha === false && ainda === 1, 'remover das minhas: sai da coleção, o ARQUIVO fica (outros usam)', JSON.stringify({ r3, ainda }))
    await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'apagar_de_todos')`, 'ação desconhecida é recusada', /desconhecida/i)
  }

  titulo('SESSAO-62 · pacotes pessoais: criar, pôr, reordenar, mover, renomear, apagar — e ninguém mais vê')
  {
    await comoChat('op1')
    const p1 = (await linhas(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'Galpão') as p`))[0].p
    const p2 = (await linhas(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'Risadas') as p`))[0].p
    await linhas(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'por_no_pacote', ${p1.id})`)
    await linhas(`select public.plt_fn_chat_figurinha_acao(${F.b}, 'por_no_pacote', ${p1.id})`)
    let itens = await linhas(`select * from public.plt_fn_chat_figurinhas_do_pacote(${p1.id})`)
    conferir(itens.map((i) => i.id).join() === `${F.a},${F.b}`, 'pôr no pacote: entra no fim, na ordem', JSON.stringify(itens))
    await linhas(`select public.plt_fn_chat_figurinha_pacote('reordenar', ${p1.id}, null, false, array[${F.b}, ${F.a}]::bigint[])`)
    itens = await linhas(`select * from public.plt_fn_chat_figurinhas_do_pacote(${p1.id})`)
    conferir(itens.map((i) => i.id).join() === `${F.b},${F.a}`, 'reordenar troca a ordem', JSON.stringify(itens))
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('reordenar', ${p1.id}, null, false, array[${F.a}]::bigint[])`,
      'reordenar com a lista incompleta (o pacote mudou) é recusado', /mudou/i)
    await linhas(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'mover', ${p2.id}, ${p1.id})`)
    const emP1 = (await linhas(`select count(*)::int as n from public.plt_fn_chat_figurinhas_do_pacote(${p1.id})`))[0].n
    const emP2 = (await linhas(`select count(*)::int as n from public.plt_fn_chat_figurinhas_do_pacote(${p2.id})`))[0].n
    conferir(emP1 === 1 && emP2 === 1, 'mover entre pacotes: sai de um e entra no outro', JSON.stringify({ emP1, emP2 }))
    const ren = (await linhas(`select public.plt_fn_chat_figurinha_pacote('renomear', ${p2.id}, '  Risadas da semana  ') as p`))[0].p
    conferir(ren.nome === 'Risadas da semana' && ren.qtd === 1, 'renomear (sem os espaços das pontas)', JSON.stringify(ren))
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('renomear', ${p2.id}, '${'x'.repeat(41)}')`,
      'nome de pacote com mais de 40 letras é recusado', /40 letras/i)
    // ninguém mais vê o pacote pessoal
    await comoChat('op2')
    await deveRecusar(`select * from public.plt_fn_chat_figurinhas_do_pacote(${p1.id})`,
      'o pacote PESSOAL de outra pessoa é invisível (não encontrado)', /não encontrado/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'por_no_pacote', ${p1.id})`,
      'ninguém põe figurinha no pacote pessoal de outra pessoa', /não encontrado/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('apagar', ${p1.id})`,
      'ninguém apaga o pacote pessoal de outra pessoa', /não encontrado/i)
    const abOp2 = (await linhas(`select public.plt_fn_chat_figurinhas_abrir() as a`))[0].a
    conferir(!abOp2.pacotes.some((p) => p.id === p1.id || p.id === p2.id), 'a abertura de outra pessoa não lista os meus pacotes', JSON.stringify(abOp2.pacotes))
    // o pacote pessoal não vai junto na mensagem
    await comoChat('op1')
    const mp = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.b}, 'pacote_id', ${p1.id})) as m`))[0].m
    conferir(mp.dados.pacote_id === undefined, 'o pacote PESSOAL não vai na mensagem (só o da empresa mostra "Ver pacote")', JSON.stringify(mp.dados))
    await linhas(`select public.plt_fn_chat_figurinha_pacote('apagar', ${p2.id})`)
    const fica = (await linhas(`select count(*)::int as n from public.plt_chat_minhas_figurinhas where usuario_id = '${PESSOA.op1}' and figurinha_id = ${F.a}`))[0].n
    conferir(fica === 1, 'apagar o pacote: as figurinhas continuam nas minhas')
    // limite de pacotes
    for (let i = 0; i < 19; i++) await linhas(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'Extra ${i}')`)
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'O vigésimo primeiro')`,
      'até 20 pacotes por pessoa', /20 pacotes/i)
    await bd.exec(`delete from public.plt_chat_figurinha_pacotes where dono_id = '${PESSOA.op1}' and nome like 'Extra %'`)
    F.p1 = p1.id
  }

  titulo('SESSAO-62 · o pacote da empresa: só o admin publica; todos veem; fica na trilha')
  {
    await comoChat('op1')
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'Domoby', true)`,
      'quem não é admin NÃO cria o pacote da empresa', /Só o admin/i)
    await comoChat('admin')
    const pe = (await linhas(`select public.plt_fn_chat_figurinha_pacote('criar', null, 'Domoby', true) as p`))[0].p
    // o admin não está na conversa: ele põe pelo ARQUIVO (importar o mesmo conteúdo) — revisão r1
    await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'por_no_pacote', ${pe.id})`,
      'nem o admin põe no pacote da empresa, pelo número, figurinha que nunca viu', /não existe mais/i)
    await linhas(`select public.plt_fn_chat_figurinha_importar('${sha(0xa1)}', false, 40000, 512, 512, ${pe.id})`)
    const naoMinha = (await linhas(`select count(*)::int as n from public.plt_chat_minhas_figurinhas where usuario_id = '${PESSOA.admin}' and figurinha_id = ${F.a}`))[0].n
    conferir(pe.empresa === true && naoMinha === 0, 'o admin cria o pacote da empresa e põe figurinha nele (sem entrar nas figurinhas pessoais dele)', JSON.stringify(pe))
    const trilha = (await linhas(`select count(*)::int as n from public.plt_logs_atividade where acao = 'chat_figurinha_pacote_empresa' and (contexto->>'pacote_id')::bigint = ${pe.id}`))[0].n
    conferir(trilha >= 2, 'criar o pacote e pôr figurinha nele ficam na trilha de atividade (D-40)', `${trilha} registros`)
    await comoChat('op2')
    const ab = (await linhas(`select public.plt_fn_chat_figurinhas_abrir() as a`))[0].a
    const visto = ab.pacotes.find((p) => p.id === pe.id)
    conferir(visto?.empresa === true && visto?.qtd === 1 && visto?.capa === sha(0xa1), 'todo mundo vê o pacote da empresa na abertura (com a capa e quantas tem)', JSON.stringify(visto))
    const itens = await linhas(`select * from public.plt_fn_chat_figurinhas_do_pacote(${pe.id})`)
    conferir(itens.length === 1 && itens[0].minha === true, 'as figurinhas do pacote da empresa dizem se já são minhas', JSON.stringify(itens))
    await deveRecusar(`select public.plt_fn_chat_figurinha_acao(${F.a}, 'tirar_do_pacote', ${pe.id})`,
      'quem não é admin não mexe no pacote da empresa', /Só o admin/i)
    await deveRecusar(`select public.plt_fn_chat_figurinha_pacote('renomear', ${pe.id}, 'Outro')`,
      'quem não é admin não renomeia o pacote da empresa', /Só o admin/i)
    // a figurinha enviada do pacote da empresa leva o pacote (o "Ver pacote")
    await comoChat('op1')
    const m = (await linhas(`select public.plt_fn_chat_enviar_v2(${CONV}, 'figurinha', '', jsonb_build_object('figurinha_id', ${F.a}, 'pacote_id', ${pe.id})) as m`))[0].m
    conferir(m.dados.pacote_id === pe.id, 'a figurinha enviada do pacote da empresa leva o pacote junto ("Ver pacote")', JSON.stringify(m.dados))
    F.pe = pe.id
  }

  titulo('SESSAO-62 · RLS: as tabelas das figurinhas fora da API (só pelas portas)')
  {
    await comoChat('op2')
    await bd.exec('set role authenticated')
    for (const t of ['plt_chat_figurinhas', 'plt_chat_minhas_figurinhas', 'plt_chat_figurinha_pacotes', 'plt_chat_figurinha_pacote_itens']) {
      await deveRecusar(`select * from public.${t} limit 1`, `quem tem login NÃO lê ${t} direto`, /permission denied|permissão negada/i)
    }
    await deveRecusar(`insert into public.plt_chat_minhas_figurinhas (usuario_id, figurinha_id) values ('${PESSOA.op2}', ${F.b})`,
      'quem tem login NÃO grava direto na coleção', /permission denied|permissão negada/i)
    await deveRecusar(`select * from public.plt_fn_chat_figurinhas_orfas_tirar(10)`,
      'a limpeza NÃO é executável por quem tem login (só a chave de serviço)', /permission denied|permissão negada/i)
    await bd.exec('reset role')
    const pr = (await linhas(`
      select has_function_privilege('anon', 'public.plt_fn_chat_figurinhas_abrir(integer)', 'execute') as anon_abrir,
             has_function_privilege('authenticated', 'public.plt_fn_chat_figurinhas_abrir(integer)', 'execute') as logado_abrir,
             has_function_privilege('service_role', 'public.plt_fn_chat_figurinhas_orfas_tirar(integer)', 'execute') as servico_limpa,
             has_function_privilege('authenticated', 'plt_privado.fn_chat_validar_figurinha(jsonb)', 'execute') as validador,
             has_function_privilege('authenticated', 'plt_privado.fn_chat_figurinhas_limpeza_relogio()', 'execute') as relogio`))[0]
    conferir(!pr.anon_abrir && pr.logado_abrir && pr.servico_limpa && !pr.validador && !pr.relogio,
      'as portas só para quem tem login; a limpeza só para a chave de serviço; a maquinaria fora da API', JSON.stringify(pr))
    await comoChat(null)
    await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)
    await deveRecusar(`select public.plt_fn_chat_figurinhas_abrir()`, 'sem login, a porta recusa', /Entre na plataforma/i)
  }

  titulo('SESSAO-62 · a limpeza da madrugada: só a figurinha que ninguém usa sai (banco e arquivo)')
  {
    await comoChat(null)
    await bd.exec(`
      insert into public.plt_chat_figurinhas (sha256, animada, tamanho, largura, altura, criada_em)
      values ('${sha(0xd1)}', false, 1000, 512, 512, now() - interval '3 days'),
             ('${sha(0xd2)}', false, 1000, 512, 512, now());`)
    // a figurinha órfã antiga mas CITADA por mensagem fica
    await bd.exec(`update public.plt_chat_figurinhas set criada_em = now() - interval '3 days' where id = ${F.b}`)
    await comoChat('op1')
    await linhas(`select public.plt_fn_chat_figurinha_acao(${F.b}, 'remover')`)
    await comoChat(null)
    const rel = (await linhas(`select plt_privado.fn_chat_figurinhas_limpeza_relogio() as r`))[0].r
    conferir(rel === 'sem_endereco', 'com órfã e sem o endereço da função configurado, o relógio só decide (não chama nada)', rel)
    const tirados = (await linhas(`select * from public.plt_fn_chat_figurinhas_orfas_tirar(50) as caminho`)).map((r) => r.caminho)
    const restam = (await linhas(`select sha256 from public.plt_chat_figurinhas where sha256 in ('${sha(0xd1)}', '${sha(0xd2)}', '${sha(0xb2)}')`)).map((r) => r.sha256)
    conferir(tirados.length === 1 && tirados[0] === `figurinhas/${sha(0xd1)}.webp` && restam.includes(sha(0xd2)) && restam.includes(sha(0xb2)) && !restam.includes(sha(0xd1)),
      'sai só a órfã antiga (devolve o caminho para apagar o arquivo); a recém-subida e a que uma mensagem cita ficam', JSON.stringify({ tirados, restam }))
    const rel2 = (await linhas(`select plt_privado.fn_chat_figurinhas_limpeza_relogio() as r`))[0].r
    conferir(rel2 === 'nada_a_fazer', 'sem órfã, o relógio nem chama a função do servidor', rel2)
  }

  titulo('SESSAO-62 · volume ×100 e EXPLAIN: as portas das figurinhas dentro do orçamento')
  {
    await comoChat(null)
    // 5.000 figurinhas; op2 com 500 (o teto), 300 favoritas; 20 pacotes da
    // pessoa com 120 cada; 3.000 mensagens de figurinha.
    await bd.exec(`alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_transmitir`)
    await bd.exec(`
      insert into public.plt_chat_figurinhas (sha256, animada, tamanho, largura, altura, criada_por, criada_em)
      select lpad(to_hex(1000000 + g), 64, '0'), g % 10 = 0, 20000 + g, 512, 512, '${PESSOA.lider}', now() - make_interval(days => g % 30)
        from generate_series(1, 5000) g
      on conflict do nothing;
      insert into public.plt_chat_minhas_figurinhas (usuario_id, figurinha_id, favorita, usada_em)
      select u.id, f.id, (f.id % 3 = 0), now() - make_interval(mins => f.id::int)
        from (select id from public.plt_chat_figurinhas where sha256 like '00000000%' order by id limit 500) f
        cross join (select id from public.plt_usuarios where usuario in ('chat.op2', 'chat.lider', 'chat.admin')) u
      on conflict do nothing;
      insert into public.plt_chat_figurinha_pacotes (nome, dono_id)
      select 'Volume ' || g, '${PESSOA.lider}' from generate_series(1, 20) g;
      insert into public.plt_chat_figurinha_pacote_itens (pacote_id, figurinha_id, ordem)
      select p.id, f.id, f.rn
        from (select id from public.plt_chat_figurinha_pacotes where nome like 'Volume %') p
        cross join (select id, row_number() over (order by id)::smallint as rn from public.plt_chat_figurinhas where sha256 like '00000000%' order by id limit 120) f
      on conflict do nothing;
      insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados)
      select ${CONV}, '${PESSOA.lider}', 'figurinha', '',
             jsonb_build_object('figurinha_id', (select id from public.plt_chat_figurinhas where sha256 = lpad(to_hex(1000000 + (g % 5000) + 1), 64, '0')))
        from generate_series(1, 3000) g;
      analyze public.plt_chat_figurinhas; analyze public.plt_chat_minhas_figurinhas;
      analyze public.plt_chat_figurinha_pacotes; analyze public.plt_chat_figurinha_pacote_itens; analyze public.plt_chat_mensagens;`)
    await bd.exec(`alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_transmitir`)
    const vol = (await linhas(`select (select count(*) from public.plt_chat_figurinhas)::int as f,
                                      (select count(*) from public.plt_chat_minhas_figurinhas)::int as m,
                                      (select count(*) from public.plt_chat_figurinha_pacote_itens)::int as i,
                                      (select count(*) from public.plt_chat_mensagens where tipo = 'figurinha')::int as msg`))[0]
    console.log(`  volume: ${vol.f} figurinhas, ${vol.m} nas coleções, ${vol.i} itens de pacote, ${vol.msg} mensagens de figurinha`)
    const pacoteVol = (await linhas(`select id::int as id from public.plt_chat_figurinha_pacotes where nome = 'Volume 10'`))[0].id
    await comoChat('lider')
    const pag1 = await linhas(`select * from public.plt_fn_chat_figurinhas_minhas()`)
    const ult = pag1[pag1.length - 1]
    async function medir(nome, sql) {
      const tempos = []
      for (let i = 0; i < 7; i++) {
        const t0 = velocidade.agora()
        await bd.query(sql)
        tempos.push(velocidade.agora() - t0)
      }
      tempos.sort((a, b) => a - b)
      console.log(`  ⏱ ${nome}: mediana ${tempos[3].toFixed(1)} ms (pior ${tempos[6].toFixed(1)} ms)`)
      return tempos[3]
    }
    // SESSAO-102: as medidas numa função, para o ajudante repetir só elas. O "favoritar" grava,
    // mas é idempotente (já roda 7 vezes por medida): repetir não muda as conferências seguintes
    let alheia = null // lida dentro da medida (como antes, já sem pessoa) e usada pelas conferências de baixo
    const medirT62 = async () => { const T = {}
    await comoChat('lider')
    T.abrir = await medir('abrir a aba Figurinhas (20 pacotes + 60 minhas)', `select public.plt_fn_chat_figurinhas_abrir()`)
    T.minhas = await medir('minhas, 2ª página (cursor)', `select * from public.plt_fn_chat_figurinhas_minhas(${ult.favorita}, '${new Date(ult.usada_em).toISOString()}', ${ult.id})`)
    T.pacote = await medir('um pacote de 120', `select * from public.plt_fn_chat_figurinhas_do_pacote(${pacoteVol})`)
    T.acao = await medir('favoritar (escrita)', `select public.plt_fn_chat_figurinha_acao(${pag1[5].id}, 'favoritar')`)
    await comoChat(null)
    T.orfas = await medir('procurar órfãs (a limpeza)', `select * from plt_privado.fn_chat_figurinhas_orfas(100)`)
    // revisão r1: quem vê a figurinha — o pior caso (ninguém deu nada à pessoa: todos os caminhos são olhados)
    alheia = (await linhas(`select id::int as id from public.plt_chat_figurinhas where sha256 = lpad(to_hex(1000000 + 4999), 64, '0')`))[0].id
    T.visivel = await medir('quem vê a figurinha (pior caso: não vê)', `select plt_privado.fn_chat_figurinha_visivel(${alheia}, '${PESSOA.op2}')`)
    T.visivelMsg = await medir('quem vê a figurinha (pela mensagem da conversa)', `select plt_privado.fn_chat_figurinha_visivel(${alheia}, '${PESSOA.op1}')`)
    return T }
    await velocidade('toda porta das figurinhas responde em menos de 50 ms com o volume ×100 (PGlite)',
      () => medirT62(), (m) => Object.values(m).every((t) => t < 50))

    await comoChat('lider')
    const plano = async (sql) => (await linhas(`explain (analyze, buffers, costs off) ${sql}`)).map((l) => l['QUERY PLAN']).join('\n')
    const pMinhas = await plano(`select f.id from public.plt_chat_minhas_figurinhas m join public.plt_chat_figurinhas f on f.id = m.figurinha_id
       where m.usuario_id = '${PESSOA.lider}' and (m.favorita, m.usada_em, m.figurinha_id) < (${ult.favorita}, '${new Date(ult.usada_em).toISOString()}', ${ult.id})
       order by m.favorita desc, m.usada_em desc, m.figurinha_id desc limit 60`)
    const pPacote = await plano(`select f.id from public.plt_chat_figurinha_pacote_itens i join public.plt_chat_figurinhas f on f.id = i.figurinha_id
       where i.pacote_id = ${pacoteVol} order by i.ordem limit 120`)
    const pCita = await plano(`select 1 from public.plt_chat_mensagens x where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = ${F.a}`)
    const pOrfas = await plano(`select f.id from public.plt_chat_figurinhas f
       where f.criada_em < now() - interval '1 day'
         and not exists (select 1 from public.plt_chat_minhas_figurinhas m where m.figurinha_id = f.id)
         and not exists (select 1 from public.plt_chat_figurinha_pacote_itens i where i.figurinha_id = f.id)
         and not exists (select 1 from public.plt_chat_mensagens x where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = f.id)
       order by f.id limit 100`)
    const pVisivel = await plano(`select 1 from public.plt_chat_mensagens x join public.plt_chat_participantes pa on pa.conversa_id = x.conversa_id and pa.usuario_id = '${PESSOA.op2}'
       where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = ${alheia} limit 1`)
    conferir(/plt_chat_mensagens_figurinha_idx/.test(pVisivel) && !/Seq Scan on plt_chat_mensagens/.test(pVisivel),
      'quem vê a figurinha pela mensagem: índice parcial das figurinhas + participação — sem varrer as mensagens', pVisivel)
    for (const [nome, p] of [['quem vê (pela mensagem)', pVisivel], ['minhas (2ª página)', pMinhas], ['um pacote', pPacote], ['mensagens que citam a figurinha', pCita], ['procura das órfãs (a limpeza)', pOrfas]]) {
      console.log(`  --- EXPLAIN ${nome} ---\n${p.split('\n').map((l) => '    ' + l).join('\n')}`)
    }
    conferir(/plt_chat_minhas_figurinhas_lista_idx/.test(pMinhas) && !/Seq Scan on plt_chat_minhas_figurinhas/.test(pMinhas),
      'a página das minhas anda pelo índice (pessoa, favorita, uso, id) — sem varrer a coleção', pMinhas)
    conferir(/plt_chat_figurinha_pacote_itens_(ordem_idx|pkey)/.test(pPacote) && !/Seq Scan on plt_chat_figurinha_pacote_itens/.test(pPacote),
      'o pacote anda pelo índice (pacote, ordem)', pPacote)
    conferir(/plt_chat_mensagens_figurinha_idx/.test(pCita) && !/Seq Scan on plt_chat_mensagens/.test(pCita),
      '"alguma mensagem usa esta figurinha?" sai do índice parcial — sem varrer as mensagens', pCita)
    conferir(!/Seq Scan on plt_chat_mensagens/.test(pOrfas), 'a limpeza não varre as mensagens (pergunta ao índice parcial por figurinha)', pOrfas)

    // o peso por linha (1 ano, 30 pessoas: estimativa no reporte)
    const peso = (await linhas(`
      select pg_total_relation_size('public.plt_chat_figurinhas')::bigint as fig,
             pg_total_relation_size('public.plt_chat_minhas_figurinhas')::bigint as minhas,
             pg_total_relation_size('public.plt_chat_figurinha_pacote_itens')::bigint as itens,
             pg_relation_size('public.plt_chat_mensagens_figurinha_idx')::bigint as idx_msg`))[0]
    const bpl = (b, n) => (Number(b) / n).toFixed(0)
    console.log(`  📦 figurinhas ${bpl(peso.fig, vol.f)} B/linha · coleção ${bpl(peso.minhas, vol.m)} B/linha · itens de pacote ${bpl(peso.itens, vol.i)} B/linha · índice das mensagens de figurinha ${bpl(peso.idx_msg, vol.msg)} B/mensagem`)
    await comoChat(null)
  }
}
