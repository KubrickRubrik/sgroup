-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Вход: хеш совпал с одной активной строкой — админ, его роли и проекты с read_project.
-- У роли в ответе есть level. Колонка key в ответ не входит. Каналы Discord отдаются текстом.
-- У видимого проекта есть is_prod. slots говорит, заняты ли стороны true и false во всей таблице.
-- Название, каналы и токен проекта без read_project в ответ не входят.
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
  v_discord text;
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
  -- Колонки по имени: select * в %rowtype ломается, когда у таблицы меняется состав.
  select
    id,
    id_profile,
    nickname,
    active,
    id_discord_profile::text
  into
    v_id,
    v_id_profile,
    v_nickname,
    v_active,
    v_discord
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  return jsonb_build_object(
    'admin', jsonb_build_object(
      'id', v_id,
      'id_profile', v_id_profile,
      'nickname', v_nickname,
      'active', v_active,
      'id_discord_profile', coalesce(v_discord, '')
    ),
    'rules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'id_project', r.id_project,
        'id_profile', r.id_profile,
        'family', r.family,
        'level', r.level
      ))
      from private.beta_feedback_rules r
      where r.id_profile = v_id_profile
        and r.level is distinct from 0
    ), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'id_project', p.id_project,
        'title', p.title,
        'id_channel', p.id_channel::text,
        'id_channel_fix', coalesce(p.id_channel_fix::text, ''),
        'token', p.token,
        'is_prod', p.is_prod
      ))
      from private.beta_feedback_project p
      where p.id_project in (
        select r.id_project
        from private.beta_feedback_rules r
        where r.id_profile = v_id_profile
          and lower(btrim(r.family)) = 'read_project'
          and r.level is distinct from 0
      )
    ), '[]'::jsonb),
    'slots', jsonb_build_object(
      'prod', exists (
        select 1
        from private.beta_feedback_project
        where is_prod
      ),
      'test', exists (
        select 1
        from private.beta_feedback_project
        where not is_prod
      )
    )
  );
end;
$$;
revoke all on function public.load_beta_session(text) from public;
grant execute on function public.load_beta_session(text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
