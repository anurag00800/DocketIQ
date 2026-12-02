-- 0004_grants.sql — let the website READ the tables (newer Supabase projects grant nothing by default).
-- Row Level Security (0002) still decides which rows each person sees.
-- No insert/update/delete grants: every change goes through sync_day(), which checks the role.
grant usage on schema public to anon, authenticated;

-- Reference data: anyone.
grant select on public.courts, public.rooms, public.advocates to anon, authenticated;

-- Today's plan and its tables: signed-in users (the one-click judge login counts).
grant select on public.profiles, public.day_states, public.cases, public.hearings,
  public.outcomes, public.duration_records, public.change_log, public.overrides to authenticated;

-- role_invites: deliberately no grants (never readable from the website).
