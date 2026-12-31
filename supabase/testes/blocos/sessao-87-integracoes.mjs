/**
 * SESSAO-87 · Configurações › Integrações numa leitura.
 *
 * Prova, numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; a porta nova é de quem está logado e nunca
 *      do visitante; ela só LÊ (estável: o banco recusa qualquer gravação dentro dela);
 *   2. cada linha segue a permissão de ver de hoje: o Admin vê as do chat, do
 *      estoque e a situação da entrega no Tiny, e NÃO vê as duas do dono no Tiny
 *      (a consulta de hora em hora e o acesso da fábrica); o Administrativo de
 *      PCP e Logística e o operador não veem nada que não viam; o dono vê tudo;
 *      sem login, a porta recusa;
 *   3. o estado bate com o que as portas de hoje devolvem (as mesmas fontes);
 *   4. ler não muda nada (as chaves continuam iguais depois de abrir a tela);
 *   5. o ensaio ×100: 5.000 avisos para outros programas e 5.000 chaves.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261218100000_plt_87_integracoes_abrir.sql'
const LINHAS = ['tiny_estoque', 'reposicao', 'tiny_entrega', 'tiny_consulta', 'tiny_acesso', 'interleads', 'vespera', 'chat', 'gravacao', 'outros', 'espaco']

export default async function blocoIntegracoes({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-87 · Integrações numa leitura (a atualização roda duas vezes)')
  const sql = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  await bd.exec(sql)
  await bd.exec(sql)
  conferir(true, 'a atualização roda duas vezes seguidas sem erro')

  const um = async (q) => (await bd.query(q)).rows[0]
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, q) => {
    await bd.exec('savepoint l87')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(q)
      await bd.exec('reset role')
      await bd.exec('release savepoint l87')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l87')
      await bd.exec('reset role')
      throw e
    } finally {
      await como('')
    }
  }
  const abrir = async (auth) => (await logado(auth, 'select public.plt_fn_integracoes_abrir() as r')).r

  const porta = await um(`
    select has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo,
           p.provolatile as volatil, p.prosecdef as definidor
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'plt_fn_integracoes_abrir'`)
  conferir(porta?.logado && !porta.anonimo, 'a porta é de quem está logado; o visitante não executa', JSON.stringify(porta))
  conferir(porta?.volatil === 's', 'a porta é só de leitura (estável: o banco recusa gravar dentro dela)')

  await bd.exec('begin')
  try {
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s87.teste', '8787000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    const ADM = '00000000-0000-0000-0000-0000000087a1'
    const PCP = '00000000-0000-0000-0000-0000000087a2'
    const OPE = '00000000-0000-0000-0000-0000000087a3'
    let DONO = '00000000-0000-0000-0000-0000000087a4'
    await pessoa(ADM, 'Admin 87', 'admin', 'admin', 1)
    await pessoa(PCP, 'Adm PCP Logistica 87', 'adm_pcp_logistica', 'administrativo', 2)
    await pessoa(OPE, 'Operador 87', 'operador_producao', 'operador', 3)
    await pessoa(DONO, 'Dono 87', 'admin', 'super_admin', 4)
    // o nível do dono pode ser acertado por gatilho (o dono é um só): vale o super admin que a base já tem
    const nivelDono = (await um(`select nivel from public.plt_usuarios where auth_user_id = '${DONO}'`))?.nivel
    if (nivelDono !== 'super_admin') {
      const existente = await um(`select auth_user_id from public.plt_usuarios where nivel = 'super_admin' and ativo and auth_user_id is not null limit 1`)
      if (existente) DONO = existente.auth_user_id
    }

    titulo('SESSAO-87 · cada linha com a permissão de ver de hoje')
    const adm = await abrir(ADM)
    const visiveis = (r) => LINHAS.filter((l) => r[l] !== null && r[l] !== undefined)
    conferir(
      ['tiny_estoque', 'reposicao', 'tiny_entrega', 'interleads', 'vespera', 'chat', 'gravacao', 'outros', 'espaco'].every((l) => adm[l] !== null),
      'o Admin vê o estoque, a entrega no Tiny (só a situação), o WhatsApp, o chat, outros programas e o espaço',
      visiveis(adm).join(),
    )
    conferir(adm.tiny_consulta === null && adm.tiny_acesso === null,
             'o Admin NÃO vê as duas do dono no Tiny (a consulta de hora em hora e o acesso da fábrica)')

    const dono = await abrir(DONO)
    conferir(visiveis(dono).length === LINHAS.length, 'o dono vê todas as linhas', `${visiveis(dono).join()} · nível ${nivelDono}`)

    const pcp = await abrir(PCP)
    const pcpPode = await logado(PCP, `select plt_privado.fn_pode('configuracoes.estoque.gerir') as est, plt_privado.fn_pode('configuracoes.caminhoes.gerir') as cam,
                                              plt_privado.fn_pode('configuracoes.chat.gerir') as chat, plt_privado.fn_pode('super.tiny') as tiny`)
    conferir(pcp.tiny_consulta === null && pcp.tiny_acesso === null && (pcp.tiny_estoque !== null) === pcpPode.est &&
             (pcp.tiny_entrega !== null) === pcpPode.cam && (pcp.chat !== null) === pcpPode.chat,
             'o Administrativo de PCP e Logística vê só as linhas das permissões que já tinha', `${visiveis(pcp).join() || 'nenhuma'} · ${JSON.stringify(pcpPode)}`)

    const ope = await abrir(OPE)
    conferir(visiveis(ope).length === 0, 'o operador não vê nenhuma linha', visiveis(ope).join())

    let semLogin = null
    try {
      await abrir('')
    } catch (e) {
      semLogin = e.message
    }
    conferir(/Entre de novo/.test(semLogin ?? ''), 'sem login, a porta recusa', semLogin ?? 'abriu')

    titulo('SESSAO-87 · o estado é o das portas de hoje')
    const hoje = await logado(DONO, `select public.plt_fn_tiny_estoque_situacao() as est, public.plt_fn_tiny_entrega_situacao() as ent,
                                            public.plt_fn_estoque_reposicao_situacao() as rep, public.plt_fn_chat_config() as chat`)
    conferir(
      dono.tiny_estoque.ligado_desde === hoje.est.ligado_desde && Number(dono.tiny_estoque.na_fila) === Number(hoje.est.na_fila) &&
        Number(dono.tiny_estoque.parados) === hoje.est.parados.length,
      'o saldo do Tiny: o mesmo "ligado desde", a mesma fila e a mesma contagem de parados',
    )
    conferir(dono.tiny_entrega.ligado_desde === hoje.ent.ligado_desde && Number(dono.tiny_entrega.esperando) === Number(hoje.ent.esperando),
             'a entrega no Tiny: o mesmo estado da tela dos caminhões')
    conferir(dono.reposicao.ligada === hoje.rep.ligada, 'a reposição automática: o mesmo estado')
    conferir(JSON.stringify(dono.chat.recursos) === JSON.stringify(hoje.chat.recursos) && dono.chat.criar_grupos === hoje.chat.criar_grupos,
             'o chat: as mesmas três chaves e o mesmo "quem cria grupos"')
    conferir(dono.vespera.situacao === ((await um(`select coalesce((select situacao from public.plt_avisos_entrega_config where id = 1), 'desligada') as s`)).s),
             'a mensagem da véspera: a mesma situação')
    conferir(!JSON.stringify(dono.interleads).includes('segredo'), 'o segredo das respostas da Interleads nunca sai', JSON.stringify(dono.interleads))

    titulo('SESSAO-87 · abrir não muda nada')
    const retrato = `select (select tiny_sincronizado_desde from public.plt_setores where codigo = 'estoque') as est,
                            (select tiny_entrega_desde from public.plt_setores where codigo = 'rotas') as ent,
                            (select row_to_json(k)::text from public.plt_chat_config k where id = 1) as chat,
                            (select situacao from public.plt_avisos_entrega_config where id = 1) as vesp,
                            (select count(*)::int from public.plt_logs_atividade) as logs`
    const antes = await um(retrato)
    await abrir(DONO)
    await abrir(ADM)
    const depois = await um(retrato)
    conferir(JSON.stringify(antes) === JSON.stringify(depois), 'as chaves e o registro ficam iguais depois de abrir a tela')

    titulo('SESSAO-87 · ensaio ×100 (5.000 avisos para outros programas e 5.000 chaves)')
    await bd.exec(`
      insert into public.plt_webhooks (nome, url, eventos, ativo)
        select 'E87 ' || g, 'https://exemplo.teste/' || g, '{card_criado}', g % 3 <> 0 from generate_series(1, 5000) g;
      insert into public.plt_chaves_api (nome, hash, prefixo, escopo, revogada_em)
        select 'E87 ' || g, md5('e87:' || g), 'e87' || g, 'leitura', case when g % 4 = 0 then now() end from generate_series(1, 5000) g;
      analyze public.plt_webhooks; analyze public.plt_chaves_api;`)
    const medirAbrir = async () => {
      const tempos = []
      for (let i = 0; i < 20; i += 1) {
        const ini = velocidade.agora()
        await abrir(DONO)
        tempos.push(velocidade.agora() - ini)
      }
      tempos.sort((a, b) => a - b)
      return { mediana: tempos[10], p95: tempos[18] }
    }
    const t87 = await medirAbrir()
    const cheio = await abrir(DONO)
    conferir(Number(cheio.outros.chaves_ativas) >= 3750 && Number(cheio.outros.avisos) >= 5000, 'as contas de outros programas batem com o volume', JSON.stringify(cheio.outros))
    await velocidade('a abertura de Integrações no teto de 50 ms (p95 de 20)', async (n) => (n === 1 ? t87 : medirAbrir()), (m) => m.p95 < 50)
  } finally {
    await bd.exec('rollback')
  }
}
