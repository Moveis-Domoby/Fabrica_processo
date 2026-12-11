import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

/**
 * SESSAO-74 · A PONTE da bateria antiga. Os blocos de antes montam gente pelas
 * colunas antigas (papel, modulos, setores). Só no teste, cada mudança nelas
 * reconverte a pessoa pela regra de reserva, no modo EXATO: assim as milhares de
 * provas antigas de "pode" e "não pode" passam a provar o motor novo.
 * Em produção esta ponte NÃO existe.
 */
export const PONTE = `
  create or replace function plt_privado.teste_ponte() returns trigger language plpgsql security definer set search_path = '' as $$
  declare v_id uuid;
  begin
    if tg_table_name = 'plt_usuarios' then
      perform plt_privado.fn_converter_pela_reserva(new.id, true);
    elsif tg_table_name = 'plt_setores' then
      for v_id in select us.usuario_id from public.plt_usuario_setores us where us.setor_id = new.id loop
        perform plt_privado.fn_converter_pela_reserva(v_id, true);
      end loop;
    else
      if tg_op <> 'INSERT' then perform plt_privado.fn_converter_pela_reserva(old.usuario_id, true); end if;
      if tg_op <> 'DELETE' then perform plt_privado.fn_converter_pela_reserva(new.usuario_id, true); end if;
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
