-- Запускать этот файл целиком в SQL Editor.
-- Служебная функция схемы private. Клиент её не вызывает.
-- Истина, если хеш принадлежит одному активному админу и у его профиля на проекте есть эта family.
-- level 0 права не даёт.
create or replace function private.beta_has_family(p_key text, p_id_project bigint, p_family text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile bigint;
  v_family text := lower(btrim(coalesce(p_family, '')));
begin
  if v_family = '' then
    return false;
  end if;
  v_profile := private.beta_admin_linked(p_key, p_id_project);
  if v_profile is null then
    return false;
  end if;
  return exists (
    select 1
    from private.beta_feedback_rules
    where id_profile = v_profile
      and id_project = p_id_project
      and lower(btrim(family)) = v_family
      and level is distinct from 0
  );
end;
$$;
revoke all on function private.beta_has_family(text, bigint, text) from public, anon, authenticated;
