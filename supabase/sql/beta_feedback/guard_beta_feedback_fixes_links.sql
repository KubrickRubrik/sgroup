-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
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
  if tg_table_name = 'beta_feedback_fixes_links_prod' then
    select id_project into v_project
    from private.beta_feedback_fixes_prod
    where fix_id = v_fix_id;
  else
    select id_project into v_project
    from private.beta_feedback_fixes
    where fix_id = v_fix_id;
  end if;
  if private.beta_admin_linked(v_key, v_project) is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and old.fix_id is distinct from new.fix_id then
    if tg_table_name = 'beta_feedback_fixes_links_prod' then
      select id_project into v_old_project
      from private.beta_feedback_fixes_prod
      where fix_id = old.fix_id;
    else
      select id_project into v_old_project
      from private.beta_feedback_fixes
      where fix_id = old.fix_id;
    end if;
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
revoke all on function private.guard_beta_feedback_fixes_links() from public, anon, authenticated;
