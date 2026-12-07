-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Запись пускает только хеш админа внутри функции.
-- Нужен manage_project level 1 или 2. Такой хеш пишет права любого профиля из beta_feedback_admin.
-- Свой manage_project (наличие и level) не меняется. id_profile вызывающего берётся из хеша.
-- p_id — beta_feedback_project.id. p_profiles — снимок профилей из списка.
-- Профиль не из beta_feedback_admin отвергает всю транзакцию.
-- Профиль, которого нет в снимке, не трогается.
-- Отмеченная family сразу пишется с level 1, 2 или 3: новая строка или смена level у той же family.
-- Снятая family, которая уже была на проекте, остаётся с тем же именем и получает level 0.
-- level 0 значит, что эта роль не действует. Новую строку с level 0 функция не создаёт.
-- family = user не пишется.
create or replace function public.save_beta_project_rights(
  p_key text,
  p_id bigint,
  p_profiles jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_caller bigint;
  v_own_level bigint;
  v_item jsonb;
  v_profile bigint;
  v_rights jsonb;
  v_right jsonb;
  v_family text;
  v_seen bigint[] := '{}';
  v_families text[];
  v_has_manage boolean;
  v_manage_level bigint;
begin
  if p_key is null
    or p_key !~ '^[a-f0-9]{64}$'
    or p_id is null
    or jsonb_typeof(p_profiles) <> 'array'
  then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  select id_project into v_project
  from private.beta_feedback_project
  where id = p_id;
  if v_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  v_caller := private.beta_admin_linked(p_key, v_project);
  if v_caller is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select level into v_own_level
  from private.beta_feedback_rules
  where id_profile = v_caller
    and id_project = v_project
    and lower(btrim(family)) = 'manage_project';
  if v_own_level is null or v_own_level not in (1, 2) then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;

  for v_item in
    select e.value
    from jsonb_array_elements(p_profiles) as e(value)
  loop
    if jsonb_typeof(v_item) <> 'object'
      or coalesce(v_item->>'id_profile', '') !~ '^[0-9]+$'
      or jsonb_typeof(v_item->'rights') <> 'array'
    then
      raise exception 'bad payload' using errcode = '22023';
    end if;
    v_profile := (v_item->>'id_profile')::bigint;
    if v_profile < 1 or v_profile = any(v_seen) then
      raise exception 'bad payload' using errcode = '22023';
    end if;
    v_seen := array_append(v_seen, v_profile);
    if not exists (
      select 1
      from private.beta_feedback_admin
      where id_profile = v_profile
    ) then
      raise exception 'bad payload' using errcode = '22023';
    end if;
    v_families := '{}';
    v_has_manage := false;
    v_manage_level := null;
    for v_right in
      select g.value
      from jsonb_array_elements(v_item->'rights') as g(value)
    loop
      v_family := lower(btrim(coalesce(v_right->>'family', '')));
      if v_family not in ('manage_project', 'read_project', 'write_message', 'write_fix')
        or v_family = any(v_families)
        or coalesce(v_right->>'level', '') !~ '^[123]$'
      then
        raise exception 'bad payload' using errcode = '22023';
      end if;
      v_families := array_append(v_families, v_family);
      if v_family = 'manage_project' then
        v_has_manage := true;
        v_manage_level := (v_right->>'level')::bigint;
      end if;
    end loop;
    if v_profile = v_caller and (not v_has_manage or v_manage_level is distinct from v_own_level) then
      raise exception 'admin key rejected' using errcode = '42501';
    end if;
  end loop;

  perform private.beta_begin_write(p_key, v_project);

  for v_item in
    select e.value
    from jsonb_array_elements(p_profiles) as e(value)
  loop
    v_profile := (v_item->>'id_profile')::bigint;
    v_rights := v_item->'rights';
    if jsonb_array_length(v_rights) = 0
      and not exists (
        select 1
        from private.beta_feedback_rules
        where id_profile = v_profile
          and id_project = v_project
          and lower(btrim(family)) in ('manage_project', 'read_project', 'write_message', 'write_fix')
      )
    then
      continue;
    end if;
    for v_right in
      select g.value
      from jsonb_array_elements(v_rights) as g(value)
    loop
      v_family := lower(btrim(v_right->>'family'));
      update private.beta_feedback_rules
      set level = (v_right->>'level')::bigint
      where id_profile = v_profile
        and id_project = v_project
        and lower(btrim(family)) = v_family;
      if not found then
        insert into private.beta_feedback_rules (id_profile, family, level, id_project)
        values (v_profile, v_family, (v_right->>'level')::bigint, v_project);
      end if;
    end loop;
    update private.beta_feedback_rules
    set level = 0
    where id_profile = v_profile
      and id_project = v_project
      and lower(btrim(family)) in ('manage_project', 'read_project', 'write_message', 'write_fix')
      and not exists (
        select 1
        from jsonb_array_elements(v_rights) as g(value)
        where lower(btrim(g.value->>'family')) = lower(btrim(family))
      );
  end loop;
end;
$$;
revoke all on function public.save_beta_project_rights(text, bigint, jsonb) from public;
grant execute on function public.save_beta_project_rights(text, bigint, jsonb) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
