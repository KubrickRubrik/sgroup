-- BetaFix: вход и правки через функции public.
-- Права и политики таблиц скрипт не меняет.
-- Секретного ключа в функции нет: право даёт хеш из beta_feedback_admin.key.
-- Прямой INSERT/UPDATE/DELETE/TRUNCATE двух таблиц фикса триггер отклоняет,
-- пока та же транзакция не прошла проверку хеша и связи с проектом.

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to postgres;

create or replace function private.beta_admin_linked(p_key text, p_id_project bigint)
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile bigint;
  v_count integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_id_project is null then
    return null;
  end if;
  select count(*) into v_count
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  select id_profile into v_profile
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if not exists (
    select 1
    from public.beta_feedback_links
    where id_profile = v_profile
      and id_project = p_id_project
  ) then
    return null;
  end if;
  return v_profile;
end;
$$;

create or replace function private.beta_begin_write(p_key text, p_id_project bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile bigint;
begin
  v_profile := private.beta_admin_linked(p_key, p_id_project);
  if v_profile is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform set_config('beta.admin_key', p_key, true);
  perform set_config('beta.admin_tx', pg_current_xact_id()::text, true);
  return v_profile;
end;
$$;

create or replace function private.beta_write_open()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_key text;
begin
  if current_setting('beta.admin_tx', true) is distinct from pg_current_xact_id()::text then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  v_key := current_setting('beta.admin_key', true);
  if v_key is null or v_key !~ '^[a-f0-9]{64}$' then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  return v_key;
end;
$$;

create or replace function private.guard_beta_feedback_fixes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text;
  v_project bigint;
  v_profile bigint;
begin
  v_key := private.beta_write_open();
  v_project := case when tg_op = 'DELETE' then old.id_project else new.id_project end;
  v_profile := private.beta_admin_linked(v_key, v_project);
  if v_profile is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    new.id_profile := v_profile;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    new.id_profile := old.id_profile;
    if old.id_project is distinct from new.id_project
      and private.beta_admin_linked(v_key, old.id_project) is null then
      raise exception 'admin key rejected' using errcode = '42501';
    end if;
    return new;
  end if;
  return old;
end;
$$;

create or replace function private.guard_beta_feedback_fixes_links()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text;
  v_fix_id bigint;
  v_project bigint;
  v_old_project bigint;
begin
  v_key := private.beta_write_open();
  v_fix_id := case when tg_op = 'DELETE' then old.fix_id else new.fix_id end;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = v_fix_id;
  if private.beta_admin_linked(v_key, v_project) is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and old.fix_id is distinct from new.fix_id then
    select id_project into v_old_project
    from public.beta_feedback_fixes
    where fix_id = old.fix_id;
    if private.beta_admin_linked(v_key, v_old_project) is null then
      raise exception 'admin key rejected' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function private.guard_beta_statement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.beta_write_open();
  return null;
end;
$$;

revoke all on function private.beta_admin_linked(text, bigint) from public, anon, authenticated;
revoke all on function private.beta_begin_write(text, bigint) from public, anon, authenticated;
revoke all on function private.beta_write_open() from public, anon, authenticated;
revoke all on function private.guard_beta_feedback_fixes() from public, anon, authenticated;
revoke all on function private.guard_beta_feedback_fixes_links() from public, anon, authenticated;
revoke all on function private.guard_beta_statement() from public, anon, authenticated;

drop trigger if exists beta_feedback_fixes_guard on public.beta_feedback_fixes;
create trigger beta_feedback_fixes_guard
  before insert or update or delete on public.beta_feedback_fixes
  for each row execute function private.guard_beta_feedback_fixes();

drop trigger if exists beta_feedback_fixes_truncate on public.beta_feedback_fixes;
create trigger beta_feedback_fixes_truncate
  before truncate on public.beta_feedback_fixes
  for each statement execute function private.guard_beta_statement();

drop trigger if exists beta_feedback_fixes_links_guard on public.beta_feedback_fixes_links;
create trigger beta_feedback_fixes_links_guard
  before insert or update or delete on public.beta_feedback_fixes_links
  for each row execute function private.guard_beta_feedback_fixes_links();

drop trigger if exists beta_feedback_fixes_links_truncate on public.beta_feedback_fixes_links;
create trigger beta_feedback_fixes_links_truncate
  before truncate on public.beta_feedback_fixes_links
  for each statement execute function private.guard_beta_statement();

-- Вход: хеш совпал с одной активной строкой — админ, его связи и проекты.
-- Колонка key в ответ не входит. Каналы Discord отдаются текстом.
create or replace function public.load_beta_session(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.beta_feedback_admin%rowtype;
  v_count integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return null;
  end if;
  select count(*) into v_count
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  select * into v_admin
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  return jsonb_build_object(
    'admin', jsonb_build_object(
      'id', v_admin.id,
      'id_profile', v_admin.id_profile,
      'nickname', v_admin.nickname,
      'role', v_admin.role,
      'active', v_admin.active,
      'id_discord_profile', coalesce(v_admin.id_discord_profile::text, '')
    ),
    'links', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id,
        'id_project', l.id_project,
        'id_profile', l.id_profile
      ))
      from public.beta_feedback_links l
      where l.id_profile = v_admin.id_profile
    ), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'id_project', p.id_project,
        'title', p.title,
        'id_channel', p.id_channel::text,
        'id_channel_fix', coalesce(p.id_channel_fix::text, ''),
        'token', p.token
      ))
      from public.beta_feedback_project p
      where p.id_project in (
        select l.id_project
        from public.beta_feedback_links l
        where l.id_profile = v_admin.id_profile
      )
    ), '[]'::jsonb)
  );
end;
$$;

-- Список профилей для переключателя. Хеши не отдаёт.
-- Вызов проходит только если p_key сам принадлежит активному админу.
create or replace function public.list_beta_admins(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return null;
  end if;
  select count(*) into v_count
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(item order by item->>'nickname', (item->>'id')::bigint)
    from (
      select jsonb_build_object(
        'id', a.id,
        'id_profile', a.id_profile,
        'nickname', a.nickname
      ) as item
      from public.beta_feedback_admin a
      where a.active = true
    ) listed
  ), '[]'::jsonb);
end;
$$;

drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[]);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean);

create or replace function public.insert_beta_fix(
  p_key text,
  p_text text,
  p_id_project bigint,
  p_reply_to_id_message jsonb,
  p_report_ids uuid[],
  p_dialog text default null,
  p_enabled boolean default false,
  p_release boolean default false,
  p_thanks boolean default true
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile bigint;
  v_fix_id bigint;
  v_text text := btrim(coalesce(p_text, ''));
  v_dialog text := nullif(btrim(coalesce(p_dialog, '')), '');
begin
  if v_text = '' or char_length(v_text) > 8000 or p_id_project is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if v_dialog is not null and char_length(v_dialog) > 1024 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if p_enabled is null or p_release is null or p_thanks is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if p_reply_to_id_message is null or jsonb_typeof(p_reply_to_id_message) <> 'array' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if jsonb_array_length(p_reply_to_id_message) > 40
    or coalesce(cardinality(p_report_ids), 0) > 40 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(p_reply_to_id_message) as item(value)
    where item.value !~ '^\d{5,}$'
  ) then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  v_profile := private.beta_begin_write(p_key, p_id_project);
  insert into public.beta_feedback_fixes (text, id_profile, id_project, reply_to_id_message, dialog, enabled, release, thanks)
  values (v_text, v_profile, p_id_project, p_reply_to_id_message, v_dialog, p_enabled, p_release, p_thanks)
  returning fix_id into v_fix_id;
  if coalesce(cardinality(p_report_ids), 0) > 0 then
    insert into public.beta_feedback_fixes_links (fix_id, report_id)
    select v_fix_id, report_id
    from (select distinct unnest(p_report_ids) as report_id) reports
    where report_id is not null;
  end if;
  return v_fix_id;
end;
$$;

create or replace function public.set_beta_fix_enabled(
  p_key text,
  p_fix_id bigint,
  p_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
begin
  if p_fix_id is null or p_enabled is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  update public.beta_feedback_fixes
  set enabled = p_enabled
  where fix_id = p_fix_id;
end;
$$;

create or replace function public.set_beta_fix_flag(
  p_key text,
  p_fix_id bigint,
  p_field text,
  p_value boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
begin
  if p_fix_id is null or p_value is null or p_field is null or (p_field <> 'release' and p_field <> 'thanks') then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  if p_field = 'release' then
    update public.beta_feedback_fixes
    set release = p_value
    where fix_id = p_fix_id;
  else
    update public.beta_feedback_fixes
    set thanks = p_value
    where fix_id = p_fix_id;
  end if;
end;
$$;

create or replace function public.update_beta_fix(
  p_key text,
  p_fix_id bigint,
  p_text text,
  p_reply_to_id_message jsonb,
  p_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_text text := btrim(coalesce(p_text, ''));
begin
  if p_fix_id is null or v_text = '' or char_length(v_text) > 8000 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if p_reply_to_id_message is null or jsonb_typeof(p_reply_to_id_message) <> 'array' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(p_reply_to_id_message) as item(value)
    where item.value !~ '^\d{5,}$'
  ) then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  update public.beta_feedback_fixes
  set text = v_text,
      reply_to_id_message = p_reply_to_id_message,
      enabled = p_enabled
  where fix_id = p_fix_id;
end;
$$;

create or replace function public.delete_beta_fix(p_key text, p_fix_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
begin
  if p_fix_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  delete from public.beta_feedback_fixes_links where fix_id = p_fix_id;
  delete from public.beta_feedback_fixes where fix_id = p_fix_id;
end;
$$;

create or replace function public.insert_beta_fix_link(
  p_key text,
  p_fix_id bigint,
  p_report_id uuid
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_id bigint;
begin
  if p_fix_id is null or p_report_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  insert into public.beta_feedback_fixes_links (fix_id, report_id)
  values (p_fix_id, p_report_id)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.update_beta_fix_link(
  p_key text,
  p_id bigint,
  p_report_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fix_id bigint;
  v_project bigint;
begin
  if p_id is null or p_report_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select fix_id into v_fix_id
  from public.beta_feedback_fixes_links
  where id = p_id;
  if v_fix_id is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = v_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  update public.beta_feedback_fixes_links
  set report_id = p_report_id
  where id = p_id;
end;
$$;

create or replace function public.delete_beta_fix_link(p_key text, p_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fix_id bigint;
  v_project bigint;
begin
  if p_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select fix_id into v_fix_id
  from public.beta_feedback_fixes_links
  where id = p_id;
  if v_fix_id is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = v_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  delete from public.beta_feedback_fixes_links where id = p_id;
end;
$$;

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

create or replace function public.set_beta_fix_text(
  p_key text,
  p_fix_id bigint,
  p_text text,
  p_dialog text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_text text := btrim(coalesce(p_text, ''));
  v_dialog text := nullif(btrim(coalesce(p_dialog, '')), '');
begin
  if p_fix_id is null or v_text = '' or char_length(v_text) > 8000 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if v_dialog is not null and char_length(v_dialog) > 1024 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  update public.beta_feedback_fixes
  set text = v_text,
      dialog = v_dialog
  where fix_id = p_fix_id;
end;
$$;

drop function if exists public.insert_beta_fix(text, bigint, bigint, jsonb, uuid[]);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[]);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean);

revoke all on function public.load_beta_session(text) from public;
revoke all on function public.list_beta_admins(text) from public;
revoke all on function public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean, boolean, boolean) from public;
revoke all on function public.set_beta_fix_enabled(text, bigint, boolean) from public;
revoke all on function public.set_beta_fix_flag(text, bigint, text, boolean) from public;
revoke all on function public.update_beta_fix(text, bigint, text, jsonb, boolean) from public;
revoke all on function public.set_beta_fix_text(text, bigint, text, text) from public;
revoke all on function public.delete_beta_fix(text, bigint) from public;
revoke all on function public.insert_beta_fix_link(text, bigint, uuid) from public;
revoke all on function public.update_beta_fix_link(text, bigint, uuid) from public;
revoke all on function public.delete_beta_fix_link(text, bigint) from public;
revoke all on function public.clear_beta_feedback(text) from public;

grant execute on function public.load_beta_session(text) to anon, authenticated, service_role;
grant execute on function public.list_beta_admins(text) to anon, authenticated, service_role;
grant execute on function public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean, boolean, boolean) to anon, authenticated, service_role;
grant execute on function public.set_beta_fix_enabled(text, bigint, boolean) to anon, authenticated, service_role;
grant execute on function public.set_beta_fix_flag(text, bigint, text, boolean) to anon, authenticated, service_role;
grant execute on function public.update_beta_fix(text, bigint, text, jsonb, boolean) to anon, authenticated, service_role;
grant execute on function public.set_beta_fix_text(text, bigint, text, text) to anon, authenticated, service_role;
grant execute on function public.delete_beta_fix(text, bigint) to anon, authenticated, service_role;
grant execute on function public.insert_beta_fix_link(text, bigint, uuid) to anon, authenticated, service_role;
grant execute on function public.update_beta_fix_link(text, bigint, uuid) to anon, authenticated, service_role;
grant execute on function public.delete_beta_fix_link(text, bigint) to anon, authenticated, service_role;
grant execute on function public.clear_beta_feedback(text) to anon, authenticated, service_role;

alter table public.beta_feedback_fixes alter column enabled set default false;
alter table public.beta_feedback_fixes alter column release set default false;
alter table public.beta_feedback_fixes alter column thanks set default true;

notify pgrst, 'reload schema';
