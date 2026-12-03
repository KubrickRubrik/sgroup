-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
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
revoke all on function private.guard_beta_feedback_fixes() from public, anon, authenticated;
