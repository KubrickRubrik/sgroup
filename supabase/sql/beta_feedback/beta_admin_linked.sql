-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
-- Строка family = user и любая строка с level 0 связь не дают.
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
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  select id_profile into v_profile
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if not exists (
    select 1
    from private.beta_feedback_rules
    where id_profile = v_profile
      and id_project = p_id_project
      and level is distinct from 0
      and lower(btrim(family)) in ('manage_project', 'read_project', 'write_message', 'write_fix')
  ) then
    return null;
  end if;
  return v_profile;
end;
$$;
revoke all on function private.beta_admin_linked(text, bigint) from public, anon, authenticated;
