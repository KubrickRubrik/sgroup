-- Схема private. Запускать до функций, которые читают эти таблицы.
-- Повторный запуск безопасен: уже перенесённые таблицы не двигает.
-- anon, authenticated и service_role схему не видят и прав на таблицы не имеют.
-- Функции в public по-прежнему вызываются с publishable-ключом и сами читают эти таблицы.
create schema if not exists private;

revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to postgres;

do $$
declare
  rel text;
begin
  foreach rel in array array[
    'beta_feedback_admin',
    'beta_feedback_code',
    'beta_feedback_rules',
    'beta_feedback_project',
    'beta_feedback_fixes',
    'beta_feedback_fixes_links',
    'beta_feedback_fixes_prod',
    'beta_feedback_fixes_links_prod'
  ]
  loop
    if exists (
      select 1
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname = rel
        and c.relkind = 'r'
    ) then
      execute format('alter table public.%I set schema private', rel);
    end if;
    if not exists (
      select 1
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'private'
        and c.relname = rel
        and c.relkind = 'r'
    ) then
      raise exception 'table % is missing', rel using errcode = '42P01';
    end if;
    execute format(
      'revoke all on table private.%I from public, anon, authenticated, service_role',
      rel
    );
  end loop;
end $$;

revoke all on all sequences in schema private from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
