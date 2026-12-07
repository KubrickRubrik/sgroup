-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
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
  ) then
    return null;
  end if;
  return v_profile;
end;
$$;
revoke all on function private.beta_admin_linked(text, bigint) from public, anon, authenticated;
