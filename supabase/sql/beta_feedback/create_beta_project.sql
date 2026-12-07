-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Создать проект может хеш, у которого manage_project level 1 или 2 на любом проекте.
-- Создатель получает manage_project, read_project, write_message и write_fix с level 1.
-- Из-за read_project он потом читает токен этого проекта через load_beta_session.
-- Чужой токен функция не возвращает. Прямой INSERT в beta_feedback_rules у anon закрыт.
-- Название сравнивается после btrim, регистр различается.
-- Канал занят, если id есть в id_channel или id_channel_fix любого проекта.
-- Текст ошибки не называет чужой проект.
-- id и id_project назначает identity. Возврат — id строки, им меню выбирает проект.
-- Литерал без типа: колонка канала бывает text или bigint.
create or replace function public.create_beta_project(
  p_key text,
  p_title text,
  p_id_channel text,
  p_id_channel_fix text,
  p_token text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile bigint;
  v_count integer;
  v_id bigint;
  v_project bigint;
  v_title text := btrim(coalesce(p_title, ''));
  v_channel text := btrim(coalesce(p_id_channel, ''));
  v_channel_fix text := btrim(coalesce(p_id_channel_fix, ''));
  v_token text := btrim(coalesce(p_token, ''));
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select count(*) into v_count
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_count <> 1 then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select id_profile into v_profile
  from private.beta_feedback_admin
  where active = true
    and "key" = p_key;
  if v_profile is null
    or not exists (
      select 1
      from private.beta_feedback_rules
      where id_profile = v_profile
        and lower(btrim(family)) = 'manage_project'
        and level in (1, 2)
    )
  then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_title = ''
    or v_token = ''
    or position(E'\n' in v_token) > 0
    or position(E'\r' in v_token) > 0
    or v_channel !~ '^\d{5,}$'
    or v_channel_fix !~ '^\d{5,}$'
    or v_channel = v_channel_fix
  then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if exists (
    select 1
    from private.beta_feedback_project
    where btrim(coalesce(title, '')) = v_title
  ) then
    raise exception 'title taken' using errcode = '22023';
  end if;
  if exists (
    select 1
    from private.beta_feedback_project
    where btrim(coalesce(id_channel::text, '')) in (v_channel, v_channel_fix)
       or btrim(coalesce(id_channel_fix::text, '')) in (v_channel, v_channel_fix)
  ) then
    raise exception 'channel taken' using errcode = '22023';
  end if;
  execute format(
    'insert into private.beta_feedback_project (title, id_channel, token, id_channel_fix)
     values (%L, %L, %L, %L)
     returning id, id_project',
    v_title,
    v_channel,
    v_token,
    v_channel_fix
  ) into v_id, v_project;
  if v_id is null or v_project is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  insert into private.beta_feedback_rules (id_profile, family, level, id_project)
  values
    (v_profile, 'manage_project', 1, v_project),
    (v_profile, 'read_project', 1, v_project),
    (v_profile, 'write_message', 1, v_project),
    (v_profile, 'write_fix', 1, v_project);
  return v_id;
end;
$$;
revoke all on function public.create_beta_project(text, text, text, text, text) from public;
grant execute on function public.create_beta_project(text, text, text, text, text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
