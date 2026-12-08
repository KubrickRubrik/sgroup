-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Это посторонний человек.
-- Список пускает только активный код из private.beta_feedback_code и хеш админа
-- с family write_fix на этом проекте. Обе проверки внутри функции.
-- Таблицу кодов функция не возвращает. Чужой id_project и чужие fix_id не возвращаются.
-- is_prod false: beta_feedback_fixes и beta_feedback_fixes_links.
-- is_prod true: beta_feedback_fixes_prod и beta_feedback_fixes_links_prod.
-- Пустой p_fix_ids или null — все строки проекта с непустым reply_to_id_message.
-- Строки функция не пишет.
drop function if exists public.list_beta_fixes_for_sync(text, text, bigint, bigint[]);
create or replace function public.list_beta_fixes_for_sync(
  p_key text,
  p_code text,
  p_id_project bigint,
  p_fix_ids bigint[] default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text := btrim(coalesce(p_code, ''));
  v_prod boolean;
  v_fixes text;
  v_links text;
  v_rows jsonb;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_id_project is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_code !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if p_fix_ids is not null and (
    cardinality(p_fix_ids) > 200
    or exists (
      select 1
      from unnest(p_fix_ids) as item(id)
      where item.id is null or item.id < 1
    )
  ) then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from private.beta_feedback_code
    where code = v_code::uuid
      and active = true
  ) then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select is_prod into v_prod
  from private.beta_feedback_project
  where id_project = p_id_project;
  if v_prod is null or not private.beta_has_family(p_key, p_id_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_prod then
    v_fixes := 'beta_feedback_fixes_prod';
    v_links := 'beta_feedback_fixes_links_prod';
  else
    v_fixes := 'beta_feedback_fixes';
    v_links := 'beta_feedback_fixes_links';
  end if;
  execute format(
    $q$
    select coalesce(jsonb_agg(item order by (item->>'fix_id')::bigint), '[]'::jsonb)
    from (
      select jsonb_build_object(
        'fix_id', f.fix_id,
        'text', f.text,
        'dialog', nullif(btrim(coalesce(f.dialog, '')), ''),
        'enabled', f.enabled,
        'release', f.release,
        'thanks', f.thanks,
        'platform', f.platform,
        'reply_to_id_message', f.reply_to_id_message::jsonb,
        'report_ids', coalesce((
          select jsonb_agg(l.report_id::text order by l.report_id::text)
          from private.%I l
          where l.fix_id = f.fix_id
        ), '[]'::jsonb)
      ) as item
      from private.%I f
      where f.id_project = $1
        and case
          when jsonb_typeof(f.reply_to_id_message::jsonb) = 'array'
            then jsonb_array_length(f.reply_to_id_message::jsonb) > 0
          else false
        end
        and f.platform in (1, 2, 3)
        and btrim(coalesce(f.text, '')) <> ''
        and (
          $2 is null
          or cardinality($2) = 0
          or f.fix_id = any($2)
        )
    ) listed
    $q$,
    v_links,
    v_fixes
  )
  into v_rows
  using p_id_project, p_fix_ids;
  return coalesce(v_rows, '[]'::jsonb);
end;
$$;
revoke all on function public.list_beta_fixes_for_sync(text, text, bigint, bigint[]) from public;
grant execute on function public.list_beta_fixes_for_sync(text, text, bigint, bigint[]) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
