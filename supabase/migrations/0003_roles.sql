-- 0003_roles.sql — who is desk and who is registrar.
-- Replace the two emails, then run. Anyone else who signs in is a read-only viewer.
-- Works for people who sign in later (role_invites) AND for people already signed in (update profiles).
insert into public.role_invites (email, role) values
  ('DESK_EMAIL_HERE', 'desk'),
  ('REGISTRAR_EMAIL_HERE', 'registrar')
on conflict (email) do update set role = excluded.role;

update public.profiles p set role = i.role
from public.role_invites i
where lower(p.email) = lower(i.email);
