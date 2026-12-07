-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
-- Таблица берётся из is_prod проекта p_id_project. Строка другой пары не находится.
drop function if exists public.set_beta_fix_flag(text, bigint, text, boolean);
create or replace function public.set_beta_fix_flag(
  p_key text,
  p_id_project bigint,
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
  v_prod boolean;
  v_project bigint;
begin
  if p_id_project is null or p_fix_id is null or p_value is null or p_field is null or (p_field <> 'release' and p_field <> 'thanks') then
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
  if p_field = 'release' then
    if v_prod then
      update private.beta_feedback_fixes_prod
      set release = p_value
      where fix_id = p_fix_id
        and id_project = p_id_project;
    else
      update private.beta_feedback_fixes
      set release = p_value
      where fix_id = p_fix_id
        and id_project = p_id_project;
    end if;
  elsif v_prod then
    update private.beta_feedback_fixes_prod
    set thanks = p_value
    where fix_id = p_fix_id
      and id_project = p_id_project;
  else
    update private.beta_feedback_fixes
    set thanks = p_value
    where fix_id = p_fix_id
      and id_project = p_id_project;
  end if;
end;
$$;
revoke all on function public.set_beta_fix_flag(text, bigint, bigint, text, boolean) from public;
grant execute on function public.set_beta_fix_flag(text, bigint, bigint, text, boolean) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
