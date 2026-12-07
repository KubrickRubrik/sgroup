-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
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
  from private.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if not private.beta_has_family(p_key, v_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  if p_field = 'release' then
    update private.beta_feedback_fixes
    set release = p_value
    where fix_id = p_fix_id;
  else
    update private.beta_feedback_fixes
    set thanks = p_value
    where fix_id = p_fix_id;
  end if;
end;
$$;
revoke all on function public.set_beta_fix_flag(text, bigint, text, boolean) from public;
grant execute on function public.set_beta_fix_flag(text, bigint, text, boolean) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
