-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Правка строки проекта. Хеш, связь с проектом, family = owner и level = 1.
-- id и id_project не меняются.
-- Литерал без типа: колонка канала бывает text или bigint, сессия читает её как text.
create or replace function public.update_beta_project(
  p_key text,
  p_id bigint,
  p_title text,
  p_id_channel text,
  p_id_channel_fix text,
  p_token text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_profile bigint;
  v_family text;
  v_level bigint;
  v_title text := btrim(coalesce(p_title, ''));
  v_channel text := btrim(coalesce(p_id_channel, ''));
  v_channel_fix text := btrim(coalesce(p_id_channel_fix, ''));
  v_token text := btrim(coalesce(p_token, ''));
begin
  if p_id is null
    or v_title = ''
    or v_token = ''
    or position(E'\n' in v_token) > 0
    or position(E'\r' in v_token) > 0
    or v_channel !~ '^\d{5,}$'
    or v_channel_fix !~ '^\d{5,}$'
    or v_channel = v_channel_fix
  then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from public.beta_feedback_project
  where id = p_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  v_profile := private.beta_admin_linked(p_key, v_project);
  if v_profile is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select family, level into v_family, v_level
  from public.beta_feedback_admin
  where active = true
    and "key" = p_key
    and id_profile = v_profile;
  if lower(btrim(coalesce(v_family, ''))) is distinct from 'owner'
    or v_level is distinct from 1
  then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  perform private.beta_begin_write(p_key, v_project);
  execute format(
    'update public.beta_feedback_project
        set title = %L,
            id_channel = %L,
            id_channel_fix = %L,
            token = %L
      where id = %s',
    v_title,
    v_channel,
    v_channel_fix,
    v_token,
    p_id
  );
end;
$$;
revoke all on function public.update_beta_project(text, bigint, text, text, text, text) from public;
grant execute on function public.update_beta_project(text, bigint, text, text, text, text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
