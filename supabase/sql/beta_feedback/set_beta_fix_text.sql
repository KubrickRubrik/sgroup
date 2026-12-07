-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает хеш админа с family write_fix на проекте.
-- p_platform: 1 Android, 2 iOS, 3 обе.
-- Таблица берётся из is_prod проекта p_id_project. Строка другой пары не находится.
drop function if exists public.set_beta_fix_text(text, bigint, text, text);
drop function if exists public.set_beta_fix_text(text, bigint, text, text, bigint);
create or replace function public.set_beta_fix_text(
  p_key text,
  p_id_project bigint,
  p_fix_id bigint,
  p_text text,
  p_dialog text,
  p_platform bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prod boolean;
  v_project bigint;
  v_text text := btrim(coalesce(p_text, ''));
  v_dialog text := nullif(btrim(coalesce(p_dialog, '')), '');
begin
  if p_id_project is null or p_fix_id is null or v_text = '' or char_length(v_text) > 8000 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if v_dialog is not null and char_length(v_dialog) > 1024 then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if p_platform is null or p_platform not in (1, 2, 3) then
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
    set text = v_text,
        dialog = v_dialog,
        platform = p_platform
    where fix_id = p_fix_id
      and id_project = p_id_project;
  else
    update private.beta_feedback_fixes
    set text = v_text,
        dialog = v_dialog,
        platform = p_platform
    where fix_id = p_fix_id
      and id_project = p_id_project;
  end if;
end;
$$;
revoke all on function public.set_beta_fix_text(text, bigint, bigint, text, text, bigint) from public;
grant execute on function public.set_beta_fix_text(text, bigint, bigint, text, text, bigint) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
