-- 0002_security_and_sync.sql — who may do what (Row Level Security), the sync function,
-- the litigant lookup, and live updates (Realtime).
--
-- RLS in plain English: the database itself checks every read and write against these rules,
-- even if someone bypasses our website. Roles:
--   viewer    : can read the cause list (judges, visitors). Cannot change anything.
--   desk      : legal-aid desk. Can register cases.
--   registrar : court registry. Can register, re-plan, record outcomes, override, reset.
-- Litigants are not logged in: they can only use litigant_lookup() with case id + last 4 phone digits.

-- ---------- helpers ----------
create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where user_id = auth.uid()), 'viewer'::public.app_role)
$$;

-- New user → profile. Gets the invited role if their email is in role_invites, else viewer.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, role)
  values (
    new.id,
    new.email,
    coalesce((select role from public.role_invites where lower(email) = lower(new.email)), 'viewer')
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.courts           enable row level security;
alter table public.rooms            enable row level security;
alter table public.advocates        enable row level security;
alter table public.profiles         enable row level security;
alter table public.role_invites     enable row level security;
alter table public.day_states       enable row level security;
alter table public.cases            enable row level security;
alter table public.hearings         enable row level security;
alter table public.outcomes         enable row level security;
alter table public.duration_records enable row level security;
alter table public.change_log       enable row level security;

-- Reference data: anyone may read.
drop policy if exists "read courts" on public.courts;
create policy "read courts" on public.courts for select to anon, authenticated using (true);
drop policy if exists "read rooms" on public.rooms;
create policy "read rooms" on public.rooms for select to anon, authenticated using (true);
drop policy if exists "read advocates" on public.advocates;
create policy "read advocates" on public.advocates for select to anon, authenticated using (true);

-- Profiles: you can read only your own row. Nobody can change roles from the website.
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (user_id = auth.uid());
-- role_invites: no policies → not readable or writable from the website at all.

-- The plan and its tables: any logged-in user (including the one-click judge/viewer login) may READ.
-- Nobody may write to them directly: all writes go through sync_day(), which checks the role.
drop policy if exists "read day" on public.day_states;
create policy "read day" on public.day_states for select to authenticated using (true);
drop policy if exists "read cases" on public.cases;
create policy "read cases" on public.cases for select to authenticated using (true);
drop policy if exists "read hearings" on public.hearings;
create policy "read hearings" on public.hearings for select to authenticated using (true);
drop policy if exists "read outcomes" on public.outcomes;
create policy "read outcomes" on public.outcomes for select to authenticated using (true);
drop policy if exists "read durations" on public.duration_records;
create policy "read durations" on public.duration_records for select to authenticated using (true);
drop policy if exists "read log" on public.change_log;
create policy "read log" on public.change_log for select to authenticated using (true);

-- ---------- _refresh_tables: copy a plan (JSON) into the normal tables ----------
-- Internal helper used by sync_day() and by the seed. Not callable from the website.
create or replace function public._refresh_tables(p_court text, p_state jsonb, p_reset_log boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_max_seq int;
begin
  -- Refresh the normal tables from the plan (same transaction: all or nothing).
  delete from public.hearings where court_id = p_court;
  delete from public.outcomes where court_id = p_court;
  delete from public.cases where court_id = p_court;
  insert into public.cases (id, court_id, name, phone_last4, type, triage_score, triage_level, status, details)
    select c->>'id', p_court, c->>'name', right(coalesce(c->>'phone', ''), 4), c->>'type',
           (c->'triage'->>'score')::int, c->'triage'->>'level', c->>'status', c
    from jsonb_array_elements(p_state->'cases') c;
  insert into public.hearings (case_id, court_id, room_idx, start_min, end_min, advocate, skill_match)
    select h->>'caseId', p_court, (h->>'room')::int, (h->>'start')::int, (h->>'end')::int, h->>'advocate', (h->>'skillMatch')::boolean
    from jsonb_array_elements(p_state->'scheduled') h;
  insert into public.outcomes (case_id, court_id, outcome, reason, actual_minutes)
    select c->>'id', p_court, c->>'status', c->>'outcomeReason', nullif(c->>'actualMinutes', '')::int
    from jsonb_array_elements(p_state->'cases') c where c->>'status' in ('held', 'adjourned');
  delete from public.duration_records where court_id = p_court;
  insert into public.duration_records (court_id, type, long, minutes, source)
    select p_court, d->>'type', (d->>'long')::boolean, (d->>'minutes')::int, d->>'source'
    from jsonb_array_elements(p_state->'history') d;

  -- Append new change-log entries (the log only grows, except on a registrar reset).
  if p_reset_log then delete from public.change_log where court_id = p_court; end if;
  select coalesce(max(seq), 0) into v_max_seq from public.change_log where court_id = p_court;
  insert into public.change_log (court_id, seq, kind, at_min, what, why, who, changes, created_by)
    select p_court, (e->>'seq')::int, e->>'kind', (e->>'at')::int, e->>'what', e->>'why', e->>'who',
           coalesce(e->'changes', '[]'::jsonb), auth.uid()
    from jsonb_array_elements(p_state->'log') e
    where (e->>'seq')::int > v_max_seq;

end $$;

revoke all on function public._refresh_tables(text, jsonb, boolean) from public, anon, authenticated;

-- ---------- sync_day: the only way to change the plan ----------
-- Saves the new plan for a court IF the caller's role allows this kind of change AND nobody
-- else changed it in the meantime (version check). Then refreshes the normal tables.
create or replace function public.sync_day(p_court text, p_state jsonb, p_expected_version int, p_kind text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  r public.app_role := public.my_role();
  v_current int;
  v_new int;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if r = 'viewer' then raise exception 'forbidden: viewers cannot change the list' using errcode = '42501'; end if;
  if r = 'desk' and p_kind <> 'register' then
    raise exception 'forbidden: the desk can only register cases' using errcode = '42501';
  end if;
  if p_state->>'court' is distinct from p_court then raise exception 'court mismatch'; end if;

  select version into v_current from public.day_states where court_id = p_court for update;
  if v_current is null then
    if p_expected_version <> 0 then raise exception 'conflict' using errcode = '40001'; end if;
    insert into public.day_states (court_id, state, version, updated_by) values (p_court, p_state, 1, auth.uid());
    v_new := 1;
  else
    if v_current <> p_expected_version then raise exception 'conflict' using errcode = '40001'; end if;
    v_new := v_current + 1;
    update public.day_states set state = p_state, version = v_new, updated_at = now(), updated_by = auth.uid()
      where court_id = p_court;
  end if;

  perform public._refresh_tables(p_court, p_state, p_kind = 'reset');

  return v_new;
end $$;

revoke all on function public.sync_day(text, jsonb, int, text) from public, anon;
grant execute on function public.sync_day(text, jsonb, int, text) to authenticated;

-- ---------- litigant lookup (no login) ----------
-- Returns ONE case only if the last 4 digits of the phone match. Never lists other cases.
create or replace function public.litigant_lookup(p_case_id text, p_last4 text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'case', c.details,
    'court', c.court_id,
    'hearing', (select to_jsonb(h) - 'court_id' from public.hearings h where h.case_id = c.id),
    'workdaysAhead', (
      select (o->>'workdaysAhead')::int
      from public.day_states d, jsonb_array_elements(d.state->'overflow') o
      where d.court_id = c.court_id and o->>'caseId' = c.id
    )
  )
  from public.cases c
  where c.id = p_case_id and c.phone_last4 is not null and length(p_last4) = 4 and c.phone_last4 = p_last4
$$;

revoke all on function public.litigant_lookup(text, text) from public;
grant execute on function public.litigant_lookup(text, text) to anon, authenticated;

-- ---------- Realtime: every open board hears about changes ----------
do $$ begin
  alter publication supabase_realtime add table public.day_states;
exception when duplicate_object then null; end $$;
