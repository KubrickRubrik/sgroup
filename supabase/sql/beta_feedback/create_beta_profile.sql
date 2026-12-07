-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Функция сама создаёт админа.
-- Если проекта 1 ещё нет и таблица проектов пуста — заглушка и четыре роли на проект 1.
-- Если проект 1 уже есть — только read_project и write_message. Уровень берётся из колонки, по умолчанию 1.
-- Произвольную family клиент подставить не может.
-- Если beta_feedback_project пуста, функция заводит заглушку: название «Проект»,
-- в оба канала текст «id канала», токен «-». Настоящие канал и токен бота ставятся правкой проекта.
-- Таблицы beta_feedback лежат в private.
-- Прямой доступ к ним у anon, authenticated и service_role снят: иначе обладатель
-- publishable-ключа выдал бы себе роль или прочитал хеш, проверочный код и токен бота.
-- Проверочный код лежит в private.beta_feedback_code. Обладатель publishable-ключа эту таблицу не читает.
-- Создать профиль он может, только если знает активный code. Хеш пароля сессию не открывает.
-- Повтор ненулевого Discord id останавливает скрипт до замены функции. Строки не удаляются.

do $$
begin
  if exists (
    select 1
    from private.beta_feedback_admin
    where id_discord_profile is not null
    group by id_discord_profile::text
    having count(*) > 1
  ) then
    raise exception 'duplicate discord id already stored' using errcode = '23505';
  end if;
end $$;

create unique index if not exists beta_feedback_admin_discord_key
  on private.beta_feedback_admin (id_discord_profile);

drop function if exists public.create_beta_profile(text, text, text);

create or replace function public.create_beta_profile(
  p_nickname text,
  p_key text,
  p_discord text,
  p_code text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_discord text := btrim(coalesce(p_discord, ''));
  v_code text := btrim(coalesce(p_code, ''));
  v_profile bigint;
  v_seq text;
  v_had_project boolean;
begin
  if v_nick = '' or p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    raise exception 'code 11' using errcode = '22023';
  end if;
  if v_discord !~ '^\d{5,}$' then
    raise exception 'code 12' using errcode = '22023';
  end if;
  if v_code !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'code 13' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from private.beta_feedback_code
    where code = v_code::uuid
      and active = true
  ) then
    raise exception 'code 14' using errcode = '22023';
  end if;
  if exists (
    select 1
    from private.beta_feedback_admin
    where "key" = p_key
  ) then
    raise exception 'duplicate key' using errcode = '23505';
  end if;
  if exists (
    select 1
    from private.beta_feedback_admin
    where id_discord_profile::text = v_discord
  ) then
    raise exception 'duplicate key' using errcode = '23505';
  end if;
  select exists (
    select 1
    from private.beta_feedback_project
    where id_project = 1
  ) into v_had_project;
  if not exists (
    select 1
    from private.beta_feedback_project
  ) then
    begin
      -- id и id_project оба identity. Явные единицы нужны, чтобы роли легли
      -- на проект 1 и после truncate, когда счётчики уже сброшены.
      insert into private.beta_feedback_project (
        id, id_project, title, id_channel, token, id_channel_fix
      ) overriding system value
      values (1, 1, 'Проект', 'id канала', '-', 'id канала');
      v_seq := pg_get_serial_sequence('private.beta_feedback_project', 'id');
      if v_seq is not null then
        perform setval(v_seq, 1, true);
      end if;
      v_seq := pg_get_serial_sequence('private.beta_feedback_project', 'id_project');
      if v_seq is not null then
        perform setval(v_seq, 1, true);
      end if;
    exception
      when unique_violation then
        if not exists (
          select 1
          from private.beta_feedback_project
          where id_project = 1
        ) then
          raise exception 'code 15' using errcode = '22023';
        end if;
      when others then
        if sqlerrm !~ '^code [0-9]+$' then
          raise exception 'code 17' using errcode = 'P0001';
        end if;
        raise;
    end;
  end if;
  begin
    insert into private.beta_feedback_admin (nickname, key, id_discord_profile, active)
    values (v_nick, p_key, v_discord, true)
    returning id_profile into v_profile;
    if v_profile is null then
      raise exception 'code 16' using errcode = '22023';
    end if;
  exception
    when others then
      if sqlerrm !~ '^code [0-9]+$' then
        raise exception 'code 18' using errcode = 'P0001';
      end if;
      raise;
  end;
  begin
    if v_had_project then
      insert into private.beta_feedback_rules (id_profile, family, id_project)
      values
        (v_profile, 'read_project', 1),
        (v_profile, 'write_message', 1);
    else
      insert into private.beta_feedback_rules (id_profile, family, id_project)
      values
        (v_profile, 'manage_project', 1),
        (v_profile, 'read_project', 1),
        (v_profile, 'write_message', 1),
        (v_profile, 'write_fix', 1);
    end if;
  exception
    when others then
      raise exception 'code 19' using errcode = 'P0001';
  end;
end;
$$;

revoke all on function public.create_beta_profile(text, text, text, text) from public;
grant execute on function public.create_beta_profile(text, text, text, text) to anon, authenticated, service_role;
revoke all on table private.beta_feedback_admin from public, anon, authenticated, service_role;
revoke all on table private.beta_feedback_rules from public, anon, authenticated, service_role;
revoke all on table private.beta_feedback_code from public, anon, authenticated, service_role;
revoke all on table private.beta_feedback_project from public, anon, authenticated, service_role;
revoke all on table private.beta_feedback_fixes from public, anon, authenticated, service_role;
revoke all on table private.beta_feedback_fixes_links from public, anon, authenticated, service_role;
notify pgrst, 'reload schema';
