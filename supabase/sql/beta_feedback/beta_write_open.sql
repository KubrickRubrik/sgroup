-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
create or replace function private.beta_write_open()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_key text;
begin
  if current_setting('beta.admin_tx', true) is distinct from pg_current_xact_id()::text then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  v_key := current_setting('beta.admin_key', true);
  if v_key is null or v_key !~ '^[a-f0-9]{64}$' then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  return v_key;
end;
$$;
revoke all on function private.beta_write_open() from public, anon, authenticated;
