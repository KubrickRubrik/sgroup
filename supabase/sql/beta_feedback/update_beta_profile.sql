-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Обновляется только строка, чей key совпал с хешем.
-- id_profile клиент не передаёт: чужой профиль этим вызовом не правится.
-- Меняются nickname и id_discord_profile. key и active не трогаются.
create or replace function public.update_beta_profile(
  p_key text,
  p_nickname text,
  p_discord text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_discord text := btrim(coalesce(p_discord, ''));
  v_count integer;
  v_id bigint;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or v_nick = '' or v_discord !~ '^\d{5,}$' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select count(*) into v_count
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select id into v_id
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if exists (
    select 1
    from private.beta_feedback_admin
    where id <> v_id
      and id_discord_profile::text = v_discord
  ) then
    raise exception 'duplicate discord' using errcode = '23505';
  end if;
  update private.beta_feedback_admin
  set nickname = v_nick,
      id_discord_profile = v_discord
  where id = v_id;
exception
  when unique_violation then
    raise exception 'duplicate discord' using errcode = '23505';
end;
$$;
revoke all on function public.update_beta_profile(text, text, text) from public;
grant execute on function public.update_beta_profile(text, text, text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
