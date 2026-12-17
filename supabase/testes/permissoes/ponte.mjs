import { readFile, readdir } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const RAIZ_PONTE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const MIGR = (nome) => readFileSync(path.join(RAIZ_PONTE, 'supabase/migrations', nome), 'utf8').replace(/\r/g, '')
/** Um trecho de uma atualização de história, entre duas marcas (para não ter duas cópias). */
function trecho(nome, de, ate) {
  const t = MIGR(nome)
  const i = t.indexOf(de)
  const f = t.indexOf(ate, i)
  if (i < 0 || f < 0) throw new Error(`a ponte não achou o trecho em ${nome}: ${de.slice(0, 50)}`)
  return t.slice(i, f)
}
/**
 * SESSAO-81 · A MÁQUINA DA CONVERSÃO, SÓ NO TESTE. A limpeza apagou do banco as
 * colunas antigas e a regra de reserva. A bateria antiga (os blocos de antes da
 * troca) monta gente por elas; então, SÓ no banco do teste, a ponte devolve as
 * quatro colunas e a regra de reserva, com outro nome (teste_*), tirada das
 * próprias atualizações de história (a da conversão, a do motor e o retrato do
 * catálogo de 11/12). Nada disso existe em produção nem no banco das provas das
 * permissões (lá a limpeza é provada).
 */
const NOMES_TESTE = [['fn_converter_pela_reserva', 'teste_converter_pela_reserva'], ['fn_permissoes_de_hoje', 'teste_permissoes_de_hoje'],
  ['fn_regras_de_hoje', 'teste_regras_de_hoje'], ['fn_reserva_chave', 'teste_reserva_chave'], ['fn_permissoes_da_regra', 'teste_permissoes_da_regra']]
const renomear = (t) => NOMES_TESTE.reduce((s, [de, para]) => s.split(`plt_privado.${de}(`).join(`plt_privado.${para}(`), t)
export const COLUNAS_ANTIGAS_DO_TESTE = `
  alter table public.plt_usuarios add column if not exists papel text not null default 'operador';
  alter table public.plt_usuarios add column if not exists modulos text[] not null default '{}';
  alter table public.plt_usuarios add column if not exists super_admin boolean not null default false;
  alter table public.plt_usuarios add column if not exists pode_auxiliar boolean not null default false;
`
// "quem tinha o quê antes da troca", do campo `hoje` do catálogo de HOJE (uma permissão nova
// com o "hoje" de admin, como a da peça pronta, entra no que o admin antigo já tinha)
const { CATALOGO } = await import(pathToFileURL(path.join(RAIZ_PONTE, 'src/permissoes/catalogo.ts')).href)
const aspas = (t) => `'${String(t).replace(/'/g, "''")}'`
const REGRAS_DE_HOJE = [...new Set(CATALOGO.flatMap((p) => p.hoje))].sort()
const PERMISSOES_DA_REGRA = `create or replace function plt_privado.fn_permissoes_da_regra(p_regra text) returns text[]
language sql immutable set search_path = '' as $regra$
  select case p_regra
${REGRAS_DE_HOJE.map((r) => `           when ${aspas(r)} then array[${CATALOGO.filter((p) => p.hoje.includes(r)).map((p) => aspas(p.codigo)).join(', ')}]::text[]`).join('\n')}
           else '{}'::text[] end
$regra$;
`
const MAQUINA_DO_TESTE = renomear(
  PERMISSOES_DA_REGRA +
  trecho('20261211100000_plt_permissoes_motor.sql', 'create or replace function plt_privado.fn_reserva_chave', 'drop trigger if exists plt_usuarios_permissoes') +
  trecho('20261211190000_plt_permissoes_conversao.sql', 'create or replace function plt_privado.fn_regras_de_hoje', 'revoke all on function'))

/**
 * SESSAO-74 · A PONTE da bateria antiga. Os blocos de antes montam gente pelas
 * colunas antigas (papel, modulos, setores). Só no teste, cada mudança nelas
 * reconverte a pessoa pela regra de reserva, no modo EXATO: assim as milhares de
 * provas antigas de "pode" e "não pode" passam a provar o motor novo.
 * Em produção esta ponte NÃO existe.
 */
export const PONTE = `
  ${COLUNAS_ANTIGAS_DO_TESTE}
  ${MAQUINA_DO_TESTE}
  -- SESSAO-81: o gatilho do cadastro recusa quem nasce sem cargo; a gente da bateria
  -- antiga nasce pelas colunas — antes dele, só no teste, o cargo da regra de reserva
  create or replace function plt_privado.teste_cargo_de_reserva() returns trigger language plpgsql security definer set search_path = '' as $$
  begin
    if new.cargo_id is null and not new.conta_tablet then
      new.cargo_id := plt_privado.fn_cargo_da_chave(plt_privado.teste_reserva_chave(
        new.papel, new.super_admin, new.modulos, new.conta_tablet, false, false, false));
    end if;
    return new;
  end $$;
  drop trigger if exists plt_usuarios_a_ponte on public.plt_usuarios;
  create trigger plt_usuarios_a_ponte before insert on public.plt_usuarios
    for each row execute function plt_privado.teste_cargo_de_reserva();
  create or replace function plt_privado.teste_ponte() returns trigger language plpgsql security definer set search_path = '' as $$
  declare v_id uuid;
  begin
    if tg_table_name = 'plt_usuarios' then
      perform plt_privado.teste_converter_pela_reserva(new.id, true);
    elsif tg_table_name = 'plt_setores' then
      for v_id in select us.usuario_id from public.plt_usuario_setores us where us.setor_id = new.id loop
        perform plt_privado.teste_converter_pela_reserva(v_id, true);
      end loop;
    else
      if tg_op <> 'INSERT' then perform plt_privado.teste_converter_pela_reserva(old.usuario_id, true); end if;
      if tg_op <> 'DELETE' then perform plt_privado.teste_converter_pela_reserva(new.usuario_id, true); end if;
    end if;
    return null;
  end $$;
  -- o que a porta antiga "virar entregador" fazia no cadastro
  create or replace function plt_privado.teste_entregador(p_usuario uuid) returns text[] language plpgsql security definer set search_path = '' as $$
  begin
    insert into public.plt_usuario_setores (usuario_id, setor_id)
      select p_usuario, s.id from public.plt_setores s where s.codigo = 'rotas' on conflict do nothing;
    update public.plt_usuarios set modulos = array['entregas'] where id = p_usuario;
    return array['entregas'];
  end $$;
  drop trigger if exists zz_ponte on public.plt_usuarios;
  create trigger zz_ponte after insert or update of papel, super_admin, modulos, pode_auxiliar, conta_tablet on public.plt_usuarios
    for each row execute function plt_privado.teste_ponte();
  drop trigger if exists zz_ponte on public.plt_usuario_setores;
  create trigger zz_ponte after insert or update or delete on public.plt_usuario_setores
    for each row execute function plt_privado.teste_ponte();
  drop trigger if exists zz_ponte on public.plt_setores;
  create trigger zz_ponte after update of papel_no_fluxo on public.plt_setores
    for each row execute function plt_privado.teste_ponte();
  -- a trilha da permissão tem prova própria; aqui ela só encheria a contagem dos blocos antigos
  alter table public.plt_usuarios disable trigger plt_usuarios_permissoes_trilha;
`

/**
 * Vários blocos antigos reaplicam a migration DELES no meio da bateria, e isso
 * traz de volta portas com a regra velha. Como na produção (a que recria por
 * último vence — E-81), antes do comando seguinte cada porta que voltou à versão
 * de onde a troca partiu recebe a troca de novo. A que o bloco deixou numa versão
 * ainda mais antiga, de propósito, fica como o bloco deixou.
 */
export async function reaplicaDepoisDeMigrationAntiga(bd, pasta) {
  const arquivos = (await readdir(pasta)).filter((f) => f.endsWith('.sql')).sort()
  const textos = await Promise.all(arquivos.map(async (a) => [a, (await readFile(path.join(pasta, a), 'utf8')).replace(/\r/g, '')]))
  const portas = textos.find(([a]) => a.includes('plt_permissoes_portas'))[1]
  const politicas = textos.find(([a]) => a.includes('plt_permissoes_politicas'))[1]
  const motor = textos.find(([a]) => a.includes('plt_permissoes_motor'))[1]
  // SESSAO-81: o gatilho do cadastro sem as colunas antigas (o motor de 11/12 traz o velho de volta)
  const limpeza = textos.find(([a]) => a.includes('plt_81_limpeza_ninguem_le'))[1]
  const antes = [...portas.matchAll(/^    \('(.+?)', '([0-9a-f]{32})', '([0-9a-f]{32})'\)/gm)].map((m) => ({ assinatura: m[1], antes: m[2] }))
  const corpos = portas.split(/\n(?=CREATE OR REPLACE FUNCTION |\n-- Viraram)/).filter((c) => c.startsWith('CREATE OR REPLACE'))
  if (corpos.length !== antes.length) throw new Error('a ponte não leu as portas: ' + corpos.length + ' de ' + antes.length)
  const exec = bd.exec.bind(bd)
  const query = bd.query.bind(bd)
  let sujo = false
  async function limpar() {
    if (!sujo) return
    sujo = false
    const { rows: [c] } = await query("select current_setting('request.jwt.claim.sub', true) as sub, current_setting('role', true) as papel")
    await exec("reset role; select set_config('request.jwt.claim.sub', '', false)")
    const { rows } = await query(
      "select a as assinatura, md5(replace(p.prosrc, chr(13), '')) as hoje from unnest($1::text[]) a left join pg_proc p on p.oid = to_regprocedure(a)",
      [antes.map((f) => f.assinatura)])
    const hoje = new Map(rows.map((r) => [r.assinatura, r.hoje]))
    await exec(motor)
    await exec(limpeza)
    for (const [i, f] of antes.entries()) if (hoje.get(f.assinatura) === f.antes) await exec(corpos[i])
    await exec(politicas)
    // a abertura ANTIGA (do bloco) lia as colunas que a troca fechou: abre enquanto ela estiver no ar
    const { rows: [ab] } = await query("select p.prosrc ~ 'fn_meu_perfil' as nova from pg_proc p where p.proname = 'plt_fn_abertura'")
    if (ab && !ab.nova) await exec('grant select (papel, super_admin, modulos, pode_auxiliar) on public.plt_usuarios to authenticated')
    await query("select set_config('request.jwt.claim.sub', $1, false)", [c.sub ?? ''])
    if (c.papel && c.papel !== 'none') await exec('set role ' + c.papel)
  }
  const antigas = textos.filter(([a, t]) => a < '20261211100000_plt_permissoes_motor' && t.length > 200).map(([, t]) => t.slice(0, 3000))
  bd.exec = async (sql, ...r) => {
    // SESSAO-81: um bloco antigo que reaplica "todas as atualizações depois da minha" chega à
    // limpeza; no banco do teste as quatro colunas são da ponte (a bateria antiga monta gente
    // por elas): a limpeza já rodou nas duas rodadas e aqui não roda de novo
    if (sql.includes('SESSAO-81 · 6 · A LIMPEZA DAS COLUNAS ANTIGAS, PARTE 2')) return []
    if (sql.length > 1000) {
      const s = sql.replace(/\r/g, '')
      if (antigas.some((t) => s.includes(t))) {
        const v = await exec(sql, ...r)
        sujo = true
        return v
      }
    }
    await limpar()
    return exec(sql, ...r)
  }
  bd.query = async (sql, ...r) => {
    await limpar()
    return query(sql, ...r)
  }
}
