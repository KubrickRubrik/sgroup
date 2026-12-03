-- Схема private. Запускать один раз, до служебных функций.
create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to postgres;
