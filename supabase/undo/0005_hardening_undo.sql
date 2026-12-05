-- 0005_hardening_undo.sql — puts the database back exactly as it was before 0005_hardening.sql.
-- Use only if something goes wrong after running 0005. Run it in Supabase → SQL Editor.
-- It does NOT touch cases, hearings or any day plans: only the security additions from 0005.

-- 1. Viewers can read the full plan again (old rule from 0002).
drop policy if exists "read day" on public.day_states;
create policy "read day" on public.day_states for select to authenticated using (true);
drop policy if exists "read cases" on public.cases;
create policy "read cases" on public.cases for select to authenticated using (true);
drop function if exists public.load_days();
drop function if exists public._mask_state(jsonb);

-- 2. Old sync_day (from 0002, without size checks and signal).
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

-- 3. Old litigant lookup (from 0002, no lockout).
drop function if exists public.litigant_lookup(text, text);
create function public.litigant_lookup(p_case_id text, p_last4 text)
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

-- 4. Remove the new helper tables.
do $$ begin
  alter publication supabase_realtime drop table public.day_signals;
exception when undefined_object then null; when undefined_table then null;
end $$;
drop table if exists public.day_signals;
drop table if exists public.lookup_failures;
drop table if exists public.notify_log;
