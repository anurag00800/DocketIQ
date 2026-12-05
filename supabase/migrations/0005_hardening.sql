-- 0005_hardening.sql — security fixes from the full security audit (docs/SECURITY_AUDIT.md).
--
-- Plain English, what this changes:
--  1. Judge-viewers (and the one-click judge login) no longer receive phone numbers or proof
--     references. Only the legal-aid desk and the registrar see the full case records.
--  2. Live updates still reach everyone, through a small "something changed" signal table.
--  3. The litigant lookup (case number + last 4 phone digits) locks a case for 15 minutes after
--     5 wrong tries, so nobody can guess all 10,000 combinations. It also no longer returns the
--     full phone number or proof references.
--  4. Email notices: a limit of 10 per user per 10 minutes, stored in the database (survives restarts).
--  5. sync_day refuses oversized or malformed plans.
--
-- Safe to run more than once. The website works before and after this file is applied: the new
-- website code falls back to the old behaviour until load_days() exists.

-- ---------- 1. Masked copy for viewers ----------
create or replace function public._mask_state(p_state jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when p_state ? 'cases' then
    jsonb_set(p_state, '{cases}', coalesce((
      select jsonb_agg(
        (c - 'phone' - 'proofs')
        || case when c ? 'phone' and coalesce(c->>'phone', '') <> ''
                then jsonb_build_object('phone', left(c->>'phone', 2) || 'XXXXXXXX') else '{}'::jsonb end
      )
      from jsonb_array_elements(p_state->'cases') c), '[]'::jsonb))
  else p_state end
$$;

-- Everything the website needs to show the list, by role: full for desk/registrar, masked for others.
create or replace function public.load_days()
returns table (court_id text, state jsonb, version int)
language sql stable security definer set search_path = public as $$
  select d.court_id,
         case when public.my_role() in ('desk', 'registrar') then d.state else public._mask_state(d.state) end,
         d.version
  from public.day_states d
  where auth.uid() is not null
$$;
revoke all on function public.load_days() from public, anon;
grant execute on function public.load_days() to authenticated;

-- Full rows only for staff. (Viewers use load_days(), which masks.)
drop policy if exists "read day" on public.day_states;
create policy "read day" on public.day_states for select to authenticated
  using (public.my_role() in ('desk', 'registrar'));
drop policy if exists "read cases" on public.cases;
create policy "read cases" on public.cases for select to authenticated
  using (public.my_role() in ('desk', 'registrar'));

-- ---------- 2. "Something changed" signal for live updates ----------
create table if not exists public.day_signals (
  court_id text primary key references public.courts(id),
  version int not null,
  updated_at timestamptz not null default now()
);
alter table public.day_signals enable row level security;
drop policy if exists "read signals" on public.day_signals;
create policy "read signals" on public.day_signals for select to authenticated using (true);
grant select on public.day_signals to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.day_signals;
exception when duplicate_object then null; when undefined_object then null;
end $$;
insert into public.day_signals (court_id, version)
  select court_id, version from public.day_states on conflict (court_id) do nothing;

-- ---------- 5. sync_day: same rules as before + size checks + signal ----------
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
  -- Size and shape checks: stop junk or oversized data from being saved.
  if octet_length(p_state::text) > 2000000 then raise exception 'plan too large'; end if;
  if jsonb_typeof(p_state->'cases') is distinct from 'array' or jsonb_array_length(p_state->'cases') > 600 then
    raise exception 'bad plan: cases';
  end if;
  if exists (select 1 from jsonb_array_elements(p_state->'cases') c
             where length(coalesce(c->>'name', '')) > 120 or length(coalesce(c->>'text', '')) > 4000
                or length(coalesce(c->>'phone', '')) > 15 or length(coalesce(c->>'id', '')) > 40) then
    raise exception 'bad plan: a field is too long';
  end if;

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

  insert into public.day_signals (court_id, version, updated_at) values (p_court, v_new, now())
    on conflict (court_id) do update set version = excluded.version, updated_at = excluded.updated_at;

  return v_new;
end $$;
revoke all on function public.sync_day(text, jsonb, int, text) from public, anon;
grant execute on function public.sync_day(text, jsonb, int, text) to authenticated;

-- ---------- 3. Litigant lookup: lock after 5 wrong tries, return less ----------
create table if not exists public.lookup_failures (
  case_id text not null,
  at timestamptz not null default now()
);
create index if not exists lookup_failures_case_at on public.lookup_failures (case_id, at);
alter table public.lookup_failures enable row level security; -- no policies: never readable from the website

drop function if exists public.litigant_lookup(text, text);
create function public.litigant_lookup(p_case_id text, p_last4 text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_result jsonb;
begin
  if length(coalesce(p_case_id, '')) > 40 then return null; end if;
  if (select count(*) from public.lookup_failures
      where case_id = p_case_id and at > now() - interval '15 minutes') >= 5 then
    raise exception 'too many attempts: try again in 15 minutes' using errcode = 'P0001';
  end if;

  select jsonb_build_object(
    'case', c.details - 'phone' - 'proofs',
    'court', c.court_id,
    'hearing', (select to_jsonb(h) - 'court_id' from public.hearings h where h.case_id = c.id),
    'workdaysAhead', (
      select (o->>'workdaysAhead')::int
      from public.day_states d, jsonb_array_elements(d.state->'overflow') o
      where d.court_id = c.court_id and o->>'caseId' = c.id
    )
  ) into v_result
  from public.cases c
  where c.id = p_case_id and c.phone_last4 is not null and length(p_last4) = 4 and c.phone_last4 = p_last4;

  if v_result is null then
    insert into public.lookup_failures (case_id) values (p_case_id);
    delete from public.lookup_failures where at < now() - interval '1 day';
  end if;
  return v_result;
end $$;
revoke all on function public.litigant_lookup(text, text) from public;
grant execute on function public.litigant_lookup(text, text) to anon, authenticated;

-- ---------- 4. Email rate limit that survives restarts ----------
create table if not exists public.notify_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid(),
  at timestamptz not null default now()
);
create index if not exists notify_log_user_at on public.notify_log (user_id, at);
alter table public.notify_log enable row level security;
drop policy if exists "own notify log read" on public.notify_log;
create policy "own notify log read" on public.notify_log for select to authenticated using (user_id = auth.uid());
drop policy if exists "own notify log write" on public.notify_log;
create policy "own notify log write" on public.notify_log for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() in ('desk', 'registrar'));
grant select, insert on public.notify_log to authenticated;
