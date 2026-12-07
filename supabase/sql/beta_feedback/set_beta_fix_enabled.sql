-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
-- Таблица берётся из is_prod проекта p_id_project. Строка другой пары не находится.
drop function if exists public.set_beta_fix_enabled(text, bigint, boolean);
create or replace function public.set_beta_fix_enabled(
  p_key text,
  p_id_project bigint,
  p_fix_id bigint,
  p_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prod boolean;
  v_project bigint;
begin
  if p_id_project is null or p_fix_id is null or p_enabled is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select is_prod into v_prod
  from private.beta_feedback_project
  where id_project = p_id_project;
  if v_prod is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_prod then
    select id_project into v_project
    from private.beta_feedback_fixes_prod
    where fix_id = p_fix_id;
  else
    select id_project into v_project
    from private.beta_feedback_fixes
    where fix_id = p_fix_id;
  end if;
  if v_project is null or v_project is distinct from p_id_project then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if not private.beta_has_family(p_key, p_id_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, p_id_project);
  if v_prod then
    update private.beta_feedback_fixes_prod
    set enabled = p_enabled
    where fix_id = p_fix_id
      and id_project = p_id_project;
  else
    update private.beta_feedback_fixes
    set enabled = p_enabled
    where fix_id = p_fix_id
      and id_project = p_id_project;
  end if;
end;
$$;
revoke all on function public.set_beta_fix_enabled(text, bigint, bigint, boolean) from public;
grant execute on function public.set_beta_fix_enabled(text, bigint, bigint, boolean) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
