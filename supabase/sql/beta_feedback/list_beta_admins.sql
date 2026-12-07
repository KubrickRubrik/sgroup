-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Список профилей для переключателя. Хеши не отдаёт.
-- Вызов проходит только если p_key сам принадлежит активному админу.
create or replace function public.list_beta_admins(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return null;
  end if;
  select count(*) into v_count
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(item order by item->>'nickname', (item->>'id')::bigint)
    from (
      select jsonb_build_object(
        'id', a.id,
        'id_profile', a.id_profile,
        'nickname', a.nickname
      ) as item
      from private.beta_feedback_admin a
      where a.active = true
    ) listed
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.list_beta_admins(text) from public;
grant execute on function public.list_beta_admins(text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
