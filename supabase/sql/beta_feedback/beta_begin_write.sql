-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
create or replace function private.beta_begin_write(p_key text, p_id_project bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile bigint;
begin
  v_profile := private.beta_admin_linked(p_key, p_id_project);
  if v_profile is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform set_config('beta.admin_key', p_key, true);
  perform set_config('beta.admin_tx', pg_current_xact_id()::text, true);
  return v_profile;
end;
$$;
revoke all on function private.beta_begin_write(text, bigint) from public, anon, authenticated;
