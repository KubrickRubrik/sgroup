-- Триггеры таблиц фикса. Запускать, если менялись guard-функции или триггеры снимали.
-- Служебные функции private должны уже существовать.

drop trigger if exists beta_feedback_fixes_guard on private.beta_feedback_fixes;
create trigger beta_feedback_fixes_guard
  before insert or update or delete on private.beta_feedback_fixes
  for each row execute function private.guard_beta_feedback_fixes();

drop trigger if exists beta_feedback_fixes_truncate on private.beta_feedback_fixes;
create trigger beta_feedback_fixes_truncate
  before truncate on private.beta_feedback_fixes
  for each statement execute function private.guard_beta_statement();

drop trigger if exists beta_feedback_fixes_links_guard on private.beta_feedback_fixes_links;
create trigger beta_feedback_fixes_links_guard
  before insert or update or delete on private.beta_feedback_fixes_links
  for each row execute function private.guard_beta_feedback_fixes_links();

drop trigger if exists beta_feedback_fixes_links_truncate on private.beta_feedback_fixes_links;
create trigger beta_feedback_fixes_links_truncate
  before truncate on private.beta_feedback_fixes_links
  for each statement execute function private.guard_beta_statement();

drop trigger if exists beta_feedback_fixes_prod_guard on private.beta_feedback_fixes_prod;
create trigger beta_feedback_fixes_prod_guard
  before insert or update or delete on private.beta_feedback_fixes_prod
  for each row execute function private.guard_beta_feedback_fixes();

drop trigger if exists beta_feedback_fixes_prod_truncate on private.beta_feedback_fixes_prod;
create trigger beta_feedback_fixes_prod_truncate
  before truncate on private.beta_feedback_fixes_prod
  for each statement execute function private.guard_beta_statement();

drop trigger if exists beta_feedback_fixes_links_prod_guard on private.beta_feedback_fixes_links_prod;
create trigger beta_feedback_fixes_links_prod_guard
  before insert or update or delete on private.beta_feedback_fixes_links_prod
  for each row execute function private.guard_beta_feedback_fixes_links();

drop trigger if exists beta_feedback_fixes_links_prod_truncate on private.beta_feedback_fixes_links_prod;
create trigger beta_feedback_fixes_links_prod_truncate
  before truncate on private.beta_feedback_fixes_links_prod
  for each statement execute function private.guard_beta_statement();
