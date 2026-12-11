-- Запускать этот файл целиком в SQL Editor.
-- Вызов с publishable-ключом (роль anon). Это посторонний человек.
-- Чтение пускает хеш админа с family write_fix на проекте.
-- Таблица берётся из is_prod проекта p_id_project. Фикс другой пары не находится.
-- Строки функция не пишет. С хешем write_fix человек прочитает reply_to_id_message
-- этого фикса и увидит, к каким другим фиксам проекта уже привязан репорт.
drop function if exists public.preview_beta_fix_attach(text, bigint, bigint, uuid, text);
create or replace function public.preview_beta_fix_attach(
  p_key text,
  p_id_project bigint,
  p_fix_id bigint,
  p_report_id uuid,
  p_message_id text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_prod boolean;
  v_project bigint;
  v_reply jsonb;
  v_link_same boolean := false;
  v_link_other boolean := false;
  v_has_message boolean := false;
  v_link_count integer := 0;
  v_reply_count integer := 0;
  v_need_link boolean;
  v_need_message boolean;
  v_at_cap boolean := false;
  v_old_ids jsonb := '[]'::jsonb;
begin
  if p_id_project is null or p_fix_id is null or p_report_id is null then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if p_message_id is null or p_message_id !~ '^\d{5,}$' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if not private.beta_has_family(p_key, p_id_project, 'write_fix') then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  select is_prod into v_prod
  from private.beta_feedback_project
  where id_project = p_id_project;
  if v_prod is null then
    raise exception 'admin key rejected' using errcode = '42501';
  end if;
  if v_prod then
    select id_project, coalesce(reply_to_id_message::jsonb, '[]'::jsonb)
      into v_project, v_reply
    from private.beta_feedback_fixes_prod
    where fix_id = p_fix_id;
  else
    select id_project, coalesce(reply_to_id_message::jsonb, '[]'::jsonb)
      into v_project, v_reply
    from private.beta_feedback_fixes
    where fix_id = p_fix_id;
  end if;
  if v_project is null or v_project is distinct from p_id_project then
    return jsonb_build_object(
      'found', false,
      'other_fix', false,
      'has_link', false,
      'has_message', false,
      'at_cap', false,
      'reply_to_id_message', '[]'::jsonb,
      'old_fix_ids', '[]'::jsonb
    );
  end if;
  if jsonb_typeof(v_reply) <> 'array' then
    v_reply := '[]'::jsonb;
  end if;
  if v_prod then
    select exists (
      select 1
      from private.beta_feedback_fixes_links_prod
      where fix_id = p_fix_id
        and report_id = p_report_id
    ) into v_link_same;
    select exists (
      select 1
      from private.beta_feedback_fixes_links_prod l
      join private.beta_feedback_fixes_prod f on f.fix_id = l.fix_id
      where l.report_id = p_report_id
        and l.fix_id is distinct from p_fix_id
        and f.id_project = p_id_project
    ) into v_link_other;
    select count(*)::integer
      into v_link_count
    from private.beta_feedback_fixes_links_prod
    where fix_id = p_fix_id;
    select coalesce(jsonb_agg(distinct l.fix_id order by l.fix_id), '[]'::jsonb)
      into v_old_ids
    from private.beta_feedback_fixes_links_prod l
    join private.beta_feedback_fixes_prod f on f.fix_id = l.fix_id
    where l.report_id = p_report_id
      and l.fix_id is distinct from p_fix_id
      and f.id_project = p_id_project;
  else
    select exists (
      select 1
      from private.beta_feedback_fixes_links
      where fix_id = p_fix_id
        and report_id = p_report_id
    ) into v_link_same;
    select exists (
      select 1
      from private.beta_feedback_fixes_links l
      join private.beta_feedback_fixes f on f.fix_id = l.fix_id
      where l.report_id = p_report_id
        and l.fix_id is distinct from p_fix_id
        and f.id_project = p_id_project
    ) into v_link_other;
    select count(*)::integer
      into v_link_count
    from private.beta_feedback_fixes_links
    where fix_id = p_fix_id;
    select coalesce(jsonb_agg(distinct l.fix_id order by l.fix_id), '[]'::jsonb)
      into v_old_ids
    from private.beta_feedback_fixes_links l
    join private.beta_feedback_fixes f on f.fix_id = l.fix_id
    where l.report_id = p_report_id
      and l.fix_id is distinct from p_fix_id
      and f.id_project = p_id_project;
  end if;
  select exists (
    select 1
    from jsonb_array_elements_text(v_reply) as item(value)
    where item.value = p_message_id
  ) into v_has_message;
  v_reply_count := jsonb_array_length(v_reply);
  v_need_link := not v_link_same;
  v_need_message := not v_has_message;
  if (v_need_link or v_need_message)
    and (
      (v_need_link and v_link_count >= 40)
      or (v_need_message and v_reply_count >= 40)
    ) then
    v_at_cap := true;
  end if;
  return jsonb_build_object(
    'found', true,
    'other_fix', v_link_other,
    'has_link', v_link_same,
    'has_message', v_has_message,
    'at_cap', v_at_cap,
    'reply_to_id_message', v_reply,
    'old_fix_ids', v_old_ids
  );
end;
$$;
revoke all on function public.preview_beta_fix_attach(text, bigint, bigint, uuid, text) from public;
grant execute on function public.preview_beta_fix_attach(text, bigint, bigint, uuid, text) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
