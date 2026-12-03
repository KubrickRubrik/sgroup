-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Все строки четырёх таблиц. Право даёт хеш одной активной строки со связью.
-- Политики, гранты и триггеры таблиц не меняются.
create or replace function public.clear_beta_feedback(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_profile bigint;
  v_project bigint;
  v_seq regclass;
  v_name text;
  r record;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;
  select count(*) into v_count
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return false;
  end if;
  select id_profile into v_profile
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  select l.id_project into v_project
  from public.beta_feedback_links l
  where l.id_profile = v_profile
  limit 1;
  if v_project is null then
    return false;
  end if;
  perform private.beta_begin_write(p_key, v_project);
  truncate table
    public.beta_feedback_fixes_links,
    public.beta_feedback_fixes,
    public.beta_feedback_links,
    public.beta_feedback_admin
  restart identity;
  for r in
    select
      format('%s.%s', n.nspname, c.relname) as tbl,
      a.attname as col,
      case
        when d.adbin is null then null
        else pg_catalog.pg_get_expr(d.adbin, d.adrelid)
      end as def
    from pg_catalog.pg_attribute a
    join pg_catalog.pg_class c on c.oid = a.attrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    left join pg_catalog.pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public'
      and c.relname in (
        'beta_feedback_admin',
        'beta_feedback_links',
        'beta_feedback_fixes',
        'beta_feedback_fixes_links'
      )
      and a.attnum > 0
      and not a.attisdropped
  loop
    v_seq := null;
    v_name := null;
    v_seq := pg_catalog.pg_get_serial_sequence(r.tbl, r.col)::regclass;
    if v_seq is null and r.def is not null then
      v_name := (regexp_match(r.def, $re$nextval\('([^']+)'$re$))[1];
      if v_name is not null then
        v_seq := v_name::regclass;
      end if;
    end if;
    if v_seq is not null then
      perform pg_catalog.setval(v_seq, 1, false);
    end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.clear_beta_feedback(text) from public;
grant execute on function public.clear_beta_feedback(text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
