-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
drop function if exists public.insert_beta_fix(text, bigint, bigint, jsonb, uuid[]);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[]);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean);
drop function if exists public.insert_beta_fix(text, text, bigint, jsonb, uuid[], text, boolean, boolean, boolean);
create or replace function public.insert_beta_fix(
  p_key text,
  p_text text,
  p_id_project bigint,
  p_reply_to_id_message jsonb,
  p_report_ids uuid[],
  p_platform bigint,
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
  v_prod boolean;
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
  if p_platform is null or p_platform not in (1, 2, 3) then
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
  if not private.beta_has_family(p_key, p_id_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select is_prod into v_prod
  from private.beta_feedback_project
  where id_project = p_id_project;
  if v_prod is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  v_profile := private.beta_begin_write(p_key, p_id_project);
  if v_prod then
    insert into private.beta_feedback_fixes_prod (text, id_profile, id_project, reply_to_id_message, dialog, enabled, release, thanks, platform)
    values (v_text, v_profile, p_id_project, p_reply_to_id_message, v_dialog, p_enabled, p_release, p_thanks, p_platform)
    returning fix_id into v_fix_id;
    if coalesce(cardinality(p_report_ids), 0) > 0 then
      insert into private.beta_feedback_fixes_links_prod (fix_id, report_id)
      select v_fix_id, report_id
      from (select distinct unnest(p_report_ids) as report_id) reports
      where report_id is not null;
    end if;
  else
    insert into private.beta_feedback_fixes (text, id_profile, id_project, reply_to_id_message, dialog, enabled, release, thanks, platform)
    values (v_text, v_profile, p_id_project, p_reply_to_id_message, v_dialog, p_enabled, p_release, p_thanks, p_platform)
    returning fix_id into v_fix_id;
    if coalesce(cardinality(p_report_ids), 0) > 0 then
      insert into private.beta_feedback_fixes_links (fix_id, report_id)
      select v_fix_id, report_id
      from (select distinct unnest(p_report_ids) as report_id) reports
      where report_id is not null;
    end if;
  end if;
  return v_fix_id;
end;
$$;
revoke all on function public.insert_beta_fix(text, text, bigint, jsonb, uuid[], bigint, text, boolean, boolean, boolean) from public;
grant execute on function public.insert_beta_fix(text, text, bigint, jsonb, uuid[], bigint, text, boolean, boolean, boolean) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
