-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Функция сама создаёт админа и только две роли
-- на проект 1: read_project и write_message. Произвольную family клиент подставить не может.
-- Прямой INSERT/UPDATE/DELETE в beta_feedback_rules у anon и authenticated снимается:
-- иначе обладатель publishable-ключа выдал бы себе любую роль.
create or replace function public.create_beta_profile(
  p_nickname text,
  p_key text,
  p_discord text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_discord text := nullif(btrim(coalesce(p_discord, '')), '');
  v_profile bigint;
begin
  if v_nick = '' or p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if v_discord is not null and v_discord !~ '^\d{5,}$' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if exists (
    select 1
    from public.beta_feedback_admin
    where "key" = p_key
  ) then
    raise exception 'duplicate key' using errcode = '23505';
  end if;
  if v_discord is null then
    insert into public.beta_feedback_admin (nickname, key)
    values (v_nick, p_key)
    returning id_profile into v_profile;
  else
    insert into public.beta_feedback_admin (nickname, key, id_discord_profile)
    values (v_nick, p_key, v_discord)
    returning id_profile into v_profile;
  end if;
  if v_profile is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  insert into public.beta_feedback_rules (id_profile, family, id_project)
  values
    (v_profile, 'read_project', 1),
    (v_profile, 'write_message', 1);
end;
$$;
revoke all on function public.create_beta_profile(text, text, text) from public;
grant execute on function public.create_beta_profile(text, text, text) to anon, authenticated, service_role;
revoke insert, update, delete on table public.beta_feedback_rules from public, anon, authenticated;
notify pgrst, 'reload schema';
