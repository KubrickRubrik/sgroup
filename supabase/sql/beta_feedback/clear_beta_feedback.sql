-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только активный проверочный код.
-- Код сверяется с beta_feedback_code, как в create_beta_profile. Хеш админа не нужен.
-- Обладатель ключа таблицу кодов не читает. Код сессию не открывает.
-- p_scope = projects: пять таблиц, вместе с beta_feedback_project.
-- p_scope = users: четыре таблицы. p_scope = fixes: только фиксы и их связи.
-- Политики, гранты и триггеры таблиц не меняются.
drop function if exists public.clear_beta_feedback(text);
drop function if exists public.clear_beta_feedback(text, text);
create or replace function public.clear_beta_feedback(p_code text, p_scope text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := btrim(coalesce(p_code, ''));
  v_scope text := lower(btrim(coalesce(p_scope, '')));
  v_seq regclass;
  v_name text;
  r record;
begin
  if v_code !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or (v_scope <> 'projects' and v_scope <> 'users' and v_scope <> 'fixes') then
    return false;
  end if;
  if not exists (
    select 1
    from private.beta_feedback_code
    where code = v_code::uuid
      and active = true
  ) then
    return false;
  end if;
  -- Триггер truncate на фиксах пускает операцию, только если в этой транзакции открыт затвор.
  -- Код уже проверен. На админа затвор не смотрит: ему нужны формат и номер транзакции.
  perform set_config('beta.admin_key', repeat('0', 64), true);
  perform set_config('beta.admin_tx', pg_current_xact_id()::text, true);
  if v_scope = 'projects' then
    truncate table
      private.beta_feedback_fixes_links,
      private.beta_feedback_fixes,
      private.beta_feedback_rules,
      private.beta_feedback_admin,
      private.beta_feedback_project
    restart identity;
  elsif v_scope = 'users' then
    truncate table
      private.beta_feedback_fixes_links,
      private.beta_feedback_fixes,
      private.beta_feedback_rules,
      private.beta_feedback_admin
    restart identity;
  else
    truncate table
      private.beta_feedback_fixes_links,
      private.beta_feedback_fixes
    restart identity;
  end if;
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
    where n.nspname = 'private'
      and (
        c.relname in ('beta_feedback_fixes', 'beta_feedback_fixes_links')
        or (
          v_scope in ('users', 'projects')
          and c.relname in ('beta_feedback_admin', 'beta_feedback_rules')
        )
        or (
          v_scope = 'projects'
          and c.relname = 'beta_feedback_project'
        )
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
revoke all on function public.clear_beta_feedback(text, text) from public;
grant execute on function public.clear_beta_feedback(text, text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
