-- Значения по умолчанию колонок фикса. Не функция. Запускать, только если менялись default.
alter table public.beta_feedback_fixes alter column enabled set default false;
alter table public.beta_feedback_fixes alter column release set default false;
alter table public.beta_feedback_fixes alter column thanks set default true;
