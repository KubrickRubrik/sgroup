-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Вход: хеш совпал с одной активной строкой — админ, его связи и проекты.
-- Колонка key в ответ не входит. Каналы Discord отдаются текстом.
create or replace function public.load_beta_session(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_id bigint;
  v_id_profile bigint;
  v_nickname character varying;
  v_active boolean;
  v_family text;
  v_level bigint;
  v_discord text;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return null;
  end if;
  select count(*) into v_count
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    return null;
  end if;
  -- Колонки по имени: select * в %rowtype ломается, когда у таблицы меняется состав.
  select
    id,
    id_profile,
    nickname,
    active,
    family,
    level,
    id_discord_profile::text
  into
    v_id,
    v_id_profile,
    v_nickname,
    v_active,
    v_family,
    v_level,
    v_discord
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key;
  return jsonb_build_object(
    'admin', jsonb_build_object(
      'id', v_id,
      'id_profile', v_id_profile,
      'nickname', v_nickname,
      'family', coalesce(v_family, ''),
      'level', v_level,
      'active', v_active,
      'id_discord_profile', coalesce(v_discord, '')
    ),
    'links', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id,
        'id_project', l.id_project,
        'id_profile', l.id_profile
      ))
      from public.beta_feedback_links l
      where l.id_profile = v_id_profile
    ), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'id_project', p.id_project,
        'title', p.title,
        'id_channel', p.id_channel::text,
        'id_channel_fix', coalesce(p.id_channel_fix::text, ''),
        'token', p.token
      ))
      from public.beta_feedback_project p
      where p.id_project in (
        select l.id_project
        from public.beta_feedback_links l
        where l.id_profile = v_id_profile
      )
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.load_beta_session(text) from public;
grant execute on function public.load_beta_session(text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
