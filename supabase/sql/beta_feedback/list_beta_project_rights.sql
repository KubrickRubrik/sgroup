-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Список пускает только хеш админа внутри функции.
-- Нужен manage_project level 1 или 2 на этом проекте.
-- Такой хеш читает ники и права всех связанных профилей. key и token в ответ не входят.
-- p_id — beta_feedback_project.id. Связь — любая строка beta_feedback_rules на id_project.
-- family = user в массив прав не входит: пустой массив значит, что права сняты.
create or replace function public.list_beta_project_rights(p_key text, p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_project bigint;
  v_caller bigint;
  v_level bigint;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_id is null then
    raise exception 'admin key rejected' using errcode = '42501';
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
  select level into v_level
  from private.beta_feedback_rules
  where id_profile = v_caller
    and id_project = v_project
    and lower(btrim(family)) = 'manage_project';
  if v_level is null or v_level not in (1, 2) then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(item order by (item->>'id_profile')::bigint)
    from (
      select jsonb_build_object(
        'id_profile', a.id_profile,
        'nickname', coalesce(a.nickname, ''),
        'rights', coalesce((
          select jsonb_agg(jsonb_build_object(
            'family', lower(btrim(r.family)),
            'level', r.level
          ) order by lower(btrim(r.family)))
          from private.beta_feedback_rules r
          where r.id_profile = a.id_profile
            and r.id_project = v_project
            and lower(btrim(r.family)) in ('manage_project', 'read_project', 'write_message', 'write_fix')
            and r.level in (1, 2, 3)
        ), '[]'::jsonb)
      ) as item
      from private.beta_feedback_admin a
      where exists (
        select 1
        from private.beta_feedback_rules linked
        where linked.id_profile = a.id_profile
          and linked.id_project = v_project
      )
    ) listed
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.list_beta_project_rights(text, bigint) from public;
grant execute on function public.list_beta_project_rights(text, bigint) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
