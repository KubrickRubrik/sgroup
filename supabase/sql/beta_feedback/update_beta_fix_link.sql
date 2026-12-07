-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
-- Таблица берётся из is_prod проекта p_id_project. Связь другой пары не находится.
drop function if exists public.update_beta_fix_link(text, bigint, uuid);
create or replace function public.update_beta_fix_link(
  p_key text,
  p_id_project bigint,
  p_id bigint,
  p_report_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prod boolean;
  v_fix_id bigint;
  v_project bigint;
begin
  if p_id_project is null or p_id is null or p_report_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select is_prod into v_prod
  from private.beta_feedback_project
  where id_project = p_id_project;
  if v_prod is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_prod then
    select fix_id into v_fix_id
    from private.beta_feedback_fixes_links_prod
    where id = p_id;
  else
    select fix_id into v_fix_id
    from private.beta_feedback_fixes_links
    where id = p_id;
  end if;
  if v_fix_id is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_prod then
    select id_project into v_project
    from private.beta_feedback_fixes_prod
    where fix_id = v_fix_id;
  else
    select id_project into v_project
    from private.beta_feedback_fixes
    where fix_id = v_fix_id;
  end if;
  if v_project is null or v_project is distinct from p_id_project then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if not private.beta_has_family(p_key, p_id_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, p_id_project);
  if v_prod then
    update private.beta_feedback_fixes_links_prod
    set report_id = p_report_id
    where id = p_id;
  else
    update private.beta_feedback_fixes_links
    set report_id = p_report_id
    where id = p_id;
  end if;
end;
$$;
revoke all on function public.update_beta_fix_link(text, bigint, bigint, uuid) from public;
grant execute on function public.update_beta_fix_link(text, bigint, bigint, uuid) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
