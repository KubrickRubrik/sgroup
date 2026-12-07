-- Запускать этот файл целиком в SQL Editor.
-- Одна family на профиль и проект. Старые owner и write профиля 1 на проекте 1
-- заменяются на manage_project, read_project, write_message и write_fix.
create unique index if not exists beta_feedback_rules_profile_project_family_key
  on private.beta_feedback_rules (id_profile, id_project, family);

delete from private.beta_feedback_rules
where id_profile = 1
  and id_project = 1
  and lower(btrim(family)) in ('owner', 'write');

insert into private.beta_feedback_rules (id_profile, family, id_project)
values
  (1, 'manage_project', 1),
  (1, 'read_project', 1),
  (1, 'write_message', 1),
  (1, 'write_fix', 1)
on conflict (id_profile, id_project, family) do nothing;
