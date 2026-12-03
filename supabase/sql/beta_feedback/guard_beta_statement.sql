-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
create or replace function private.guard_beta_statement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.beta_write_open();
  return null;
end;
$$;
revoke all on function private.guard_beta_statement() from public, anon, authenticated;
