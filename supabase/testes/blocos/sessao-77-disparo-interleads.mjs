/**
 * SESSAO-77 · O disparo direto pela Interleads.
 *
 * Prova: a atualização roda duas vezes; nenhuma linha que já existia muda; as
 * colunas recusam o que não é objeto; quem tem o Comercial grava o modelo e quem
 * não tem não enxerga a lista; o segredo do webhook é ilegível para quem está
 * logado (até o admin); e o ensaio ×100 das duas buscas do webhook (pela
 * conversa e pelo telefone) e da falha de entrega. Tudo desfeito no fim.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { VARREDURA } from './sessao-69-permissoes.mjs'

export default async function blocoDisparoInterleads({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-77 · disparo pela Interleads')
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  const ADMIN = '00000000-0000-0000-0000-0000007707a1'
  const COMERCIAL = '00000000-0000-0000-0000-0000007707a2'
  const FABRICA = '00000000-0000-0000-0000-0000007707a3'
  const LISTA = '00000000-0000-0000-0000-000000770001'

  async function comoLogado(auth, sql) {
    await bd.exec('savepoint s77')
    try {
      await bd.exec(`select set_config('request.jwt.claim.sub', '${auth}', true)`)
      await bd.exec('set local role authenticated')
      const r = await linhas(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint s77')
      return { linhas: r, erro: null }
    } catch (e) {
      await bd.exec('rollback to savepoint s77')
      return { linhas: [], erro: e.message }
    } finally {
      await bd.exec(`select set_config('request.jwt.claim.sub', '', true)`)
    }
  }
  const recusa = async (sql) => {
    await bd.exec('savepoint s77r')
    try {
      await bd.exec(sql)
      await bd.exec('release savepoint s77r')
      return null
    } catch (e) {
      await bd.exec('rollback to savepoint s77r')
      return e.message
    }
  }

  await bd.exec('begin')
  try {
    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
        ('Disparo Admin', 'disparo.admin@teste.com', '977.413.579-11', 'disparo.admin', 'admin', '${ADMIN}', '{fabrica,comercial}'),
        ('Disparo Comercial', 'disparo.comercial@teste.com', '977.852.741-22', 'disparo.comercial', 'operador', '${COMERCIAL}', '{comercial}'),
        ('Disparo Fabrica', 'disparo.fabrica@teste.com', '977.246.813-33', 'disparo.fabrica', 'operador', '${FABRICA}', '{fabrica}');
      insert into public.listas_disparo (id, nome) values ('${LISTA}', 'TESTE 77');
      insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ('${LISTA}', '84999990077', 'Ana');`)

    // a Supabase dá às tabelas novas o acesso de quem está logado; o banco de teste
    // não: sem isto, as recusas abaixo passariam pelo motivo errado
    await bd.exec(`grant select, update on public.listas_disparo to authenticated;
      grant all on public.plt_interleads_config to authenticated`)

    const foto = `select md5(coalesce((select string_agg(l::text, '|' order by l.id) from public.listas_disparo l), '')
      || coalesce((select string_agg(m::text, '|' order by m.id) from public.listas_disparo_membros m), '')) as f`
    const antes = (await um(foto)).f
    const migration = await readFile(path.join(MIGRATIONS, '20261209100000_plt_disparo_interleads.sql'), 'utf8')
    await bd.exec(migration)
    await bd.exec(migration)
    conferir((await um(foto)).f === antes, 'a atualização roda de novo (2×) e nenhuma linha que existia muda')
    const nova = await um(`select modelo, atendimento from public.listas_disparo where id = '${LISTA}'`)
    conferir(nova.modelo === null && nova.atendimento === null, 'lista nova nasce sem modelo e sem atendimento')
    conferir(
      Number((await um('select count(*) as n from public.plt_interleads_config')).n) === 0,
      'a configuração nasce sem linha (respostas desligadas)',
    )

    for (const [coluna, valor] of [['modelo', '[]'], ['modelo', '"x"'], ['atendimento', '[1]'], ['atendimento', 'null']]) {
      const e = await recusa(`update public.listas_disparo set ${coluna} = '${valor}'::jsonb where id = '${LISTA}'`)
      conferir(/listas_disparo_(modelo|atendimento)_ck/.test(e ?? ''), `${coluna} recusa ${valor}`)
    }

    const gravar = `update public.listas_disparo set modelo = '{"nome":"m"}', atendimento = '{"etiquetas_envio":[]}' where id = '${LISTA}' returning id`
    const semModulo = await comoLogado(FABRICA, gravar)
    conferir(semModulo.erro === null && semModulo.linhas.length === 0, 'quem não tem o Comercial não grava o modelo')
    const gravou = await comoLogado(COMERCIAL, gravar)
    conferir(gravou.linhas.length === 1, `quem tem o Comercial grava o modelo e o atendimento ${gravou.erro ?? ''}`)

    await bd.exec(`insert into public.plt_interleads_config (segredo_webhook, webhook_id) values ('segredo-de-teste', 1)`)
    conferir(!!(await recusa(`insert into public.plt_interleads_config (id) values (2)`)), 'a configuração é uma linha só')
    for (const [quem, auth] of [['o admin', ADMIN], ['quem tem o Comercial', COMERCIAL]]) {
      const r = await comoLogado(auth, 'select segredo_webhook from public.plt_interleads_config')
      conferir(/permission denied/.test(r.erro ?? ''), `o segredo é ilegível pelo navegador para ${quem}`)
    }
    conferir((await linhas(VARREDURA)).length === 0, 'nenhuma função de regra sem permissão (a varredura segue em zero)')

    // ×100: a produção tem 153 membros em 6 listas
    await bd.exec(`
      insert into public.listas_disparo (id, nome, modelo)
        select ('00000000-0000-0000-0077-' || lpad(i::text, 12, '0'))::uuid, 'L' || i, '{"nome":"m"}' from generate_series(1, 600) i;
      insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente, status, data_envio, interleads_conversa_id, interleads_mensagem_id)
        select ('00000000-0000-0000-0077-' || lpad((1 + i % 600)::text, 12, '0'))::uuid, '84' || (900000000 + i), 'C' || i,
               'aguardando_resposta', now() - (i || ' minutes')::interval, i, 500000 + i
          from generate_series(1, 16000) i;
      analyze public.listas_disparo; analyze public.listas_disparo_membros;`)
    const explicar = async (nome, sql, indice) => {
      await bd.query(sql)
      const plano = (await linhas(`explain (analyze, buffers) ${sql}`)).map((l) => l['QUERY PLAN']).join('\n')
      const ms = velocidade.tempoDoPlano(plano)
      console.log(`  ⏱️  ${nome}: ${ms} ms com 16.000 membros em 600 listas`)
      // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas
      conferir(indice.test(plano), `${nome}: pelo índice`)
      await velocidade(`${nome}: ≤ 50 ms`, async (n) => (n === 1 ? ms
        : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${sql}`))), (t) => t <= 50)
    }
    const consulta = (filtro) => `select m.id, m.lista_id, m.status, m.data_envio, l.modelo, l.atendimento, l.janela_resultado_dias
        from public.listas_disparo_membros m join public.listas_disparo l on l.id = m.lista_id
       where m.data_envio is not null and (m.motivo_perda is null or m.motivo_perda <> 'erro_envio_mensagem') and ${filtro}
       order by m.data_envio desc limit 1`
    await explicar('a resposta pela conversa', consulta('m.interleads_conversa_id = 8000'), /listas_disparo_membros_conversa_idx/)
    await explicar(
      'a resposta pelo telefone',
      consulta(`m.telefone in ('84900008000', '8400008000') and l.modelo is not null`),
      /idx_membros_telefone/,
    )
    await explicar(
      'a falha de entrega pela mensagem',
      `select id from public.listas_disparo_membros where interleads_mensagem_id = 508000 and status = 'aguardando_resposta'`,
      /listas_disparo_membros_mensagem_idx/,
    )
  } finally {
    await bd.exec('rollback')
  }
}
