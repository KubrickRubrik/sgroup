-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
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
  from private.beta_feedback_fixes
  where fix_id = p_fix_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if not private.beta_has_family(p_key, v_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  insert into private.beta_feedback_fixes_links (fix_id, report_id)
  values (p_fix_id, p_report_id)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.insert_beta_fix_link(text, bigint, uuid) from public;
grant execute on function public.insert_beta_fix_link(text, bigint, uuid) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
