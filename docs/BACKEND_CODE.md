# DocketIQ: Backend Code

All the backend code in one file, with a plain-English note before each part.

**What "backend" means here:** the hidden part that stores data and enforces the rules. DocketIQ has
no separate server program. The backend is:
- **Supabase (PostgreSQL database, Mumbai):** tables, security rules and two database functions (parts 1–4);
- **the website's data layer**, which talks to the database (part 5);
- **one small server route on Vercel** that sends email notices through SMTP (parts 6–8).

**No secrets are in this file.** Database keys and the email password live only in `web/.env.local`
(not on GitHub) and in Vercel's settings. The scheduling and scoring logic (the "engine") runs in
the browser and is in `web/src/lib/engine/`, not here.

---

## 1. Database tables
**File:** `supabase/migrations/0001_schema.sql`

Creates the tables: courts, rooms, advocates, the day plan (`day_states`), cases, hearings, outcomes, duration records, the change log and user profiles.

```sql
-- 0001_schema.sql — DocketIQ tables.
-- Paste into Supabase → SQL Editor → New query → Run.
--
-- How the data is organised (plain English):
--   • courts / rooms / advocates  : fixed reference facts.
--   • day_states                  : ONE row per court holding today's whole plan (the engine's
--                                   output as JSON) + a version number. This is what every open
--                                   board listens to for live updates.
--   • cases / hearings / outcomes / duration_records / change_log
--                                 : the same plan, also stored as normal tables, so it can be
--                                   queried, reported and audited. They are refreshed in the same
--                                   transaction as day_states by the sync_day() function (0002).
--   • overrides                   : a view of change_log rows where a judge/registrar overrode the plan.
--   • profiles / role_invites     : who is desk, registrar or viewer.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('desk', 'registrar', 'viewer');
exception when duplicate_object then null; end $$;

-- ---------- reference ----------
create table if not exists public.courts (
  id    text primary key,              -- 'BBSR' | 'CTC'
  name  text not null,
  odia  text not null,
  code  text not null                  -- used in case numbers, e.g. KHD
);

create table if not exists public.rooms (
  id        bigserial primary key,
  court_id  text not null references public.courts(id) on delete cascade,
  idx       int  not null,             -- 0, 1, 2 (matches the engine's room index)
  name      text not null,
  building  text not null,
  unique (court_id, idx)
);

create table if not exists public.advocates (
  id        bigserial primary key,
  court_id  text not null references public.courts(id) on delete cascade,
  name      text not null,
  skills    text[] not null,
  unique (court_id, name)
);

-- ---------- people ----------
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text,
  role        public.app_role not null default 'viewer',
  created_at  timestamptz not null default now()
);

-- Emails that should get a role the first time they log in.
create table if not exists public.role_invites (
  email  text primary key,
  role   public.app_role not null
);

-- ---------- today's plan ----------
create table if not exists public.day_states (
  court_id    text primary key references public.courts(id) on delete cascade,
  state       jsonb not null,           -- the engine's DayState
  version     int  not null default 1,  -- +1 on every change (stops two people overwriting each other)
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id)
);

create table if not exists public.cases (
  id             text primary key,      -- e.g. DLSA/KHD/26/1418
  court_id       text not null references public.courts(id) on delete cascade,
  name           text not null,
  phone_last4    text,                  -- only the last 4 digits are ever stored here
  type           text not null,
  triage_score   int  not null,
  triage_level   text not null,
  status         text not null,         -- listed | held | adjourned
  details        jsonb not null,        -- the full case record (reasons, flags, custody, ...)
  updated_at     timestamptz not null default now()
);

create table if not exists public.hearings (
  case_id      text primary key references public.cases(id) on delete cascade,
  court_id     text not null references public.courts(id) on delete cascade,
  room_idx     int  not null,
  start_min    int  not null,           -- minutes after midnight (630 = 10:30 AM)
  end_min      int  not null,
  advocate     text not null,
  skill_match  boolean not null
);

create table if not exists public.outcomes (
  case_id         text primary key references public.cases(id) on delete cascade,
  court_id        text not null references public.courts(id) on delete cascade,
  outcome         text not null check (outcome in ('held', 'adjourned')),
  reason          text,
  actual_minutes  int,
  recorded_at     timestamptz not null default now()
);

create table if not exists public.duration_records (
  id          bigserial primary key,
  court_id    text not null references public.courts(id) on delete cascade,
  type        text not null,
  long        boolean not null,
  minutes     int  not null check (minutes > 0),
  source      text not null check (source in ('history', 'recorded')),
  created_at  timestamptz not null default now()
);

create table if not exists public.change_log (
  id          bigserial primary key,
  court_id    text not null references public.courts(id) on delete cascade,
  seq         int  not null,
  kind        text not null,
  at_min      int  not null,
  what        text not null,
  why         text not null,
  who         text,
  changes     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id),
  unique (court_id, seq)
);

create or replace view public.overrides with (security_invoker = true) as
  select id, court_id, seq, at_min, what, why, who, created_at, created_by
  from public.change_log where kind = 'override';

create index if not exists cases_court_idx on public.cases(court_id);
create index if not exists hearings_court_idx on public.hearings(court_id);
create index if not exists change_log_court_idx on public.change_log(court_id, seq);
```

## 2. Security rules and the save function
**File:** `supabase/migrations/0002_security_and_sync.sql`

Turns on Row Level Security, lets logged-in users read, and makes `sync_day()` the only way to save: it checks the role and the version number. Also `litigant_lookup()`, which shows a family only their own case.

```sql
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
```

## 3. Roles
**File:** `supabase/migrations/0003_roles.sql`

Gives desk or registrar roles only to emails listed in `role_invites` (the emails themselves are kept in the database, not here).

```sql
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
```

## 4. Permissions
**File:** `supabase/migrations/0004_grants.sql`

Which database functions the website is allowed to call.

```sql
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
```

## 5. Talking to the database from the website
**File:** `web/src/lib/data/live.ts`

Connects to Supabase, signs in, reads the user's role, loads and saves each court's day, and listens for live updates.

```ts
// live.ts — the "Live mode" plug for the filing cabinet: a shared Supabase database.
//
// Plain English:
//  • Every court's plan is one row in the `day_states` table, with a version number.
//  • Saving = calling the database function sync_day(), which checks your ROLE and that nobody
//    else saved in between (version check), then stores the plan and refreshes the report tables.
//  • Every open board subscribes to `day_states` (Realtime), so when anyone saves, all boards update.
//  • If the database can't be reached within a few seconds, the website falls back to Demo mode
//    (this browser only, works offline), so venue Wi-Fi can never break the demo.

import { createClient } from "@supabase/supabase-js";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { ChangeKind, CourtId, DayState } from "@/lib/engine";

export type Role = "desk" | "registrar" | "viewer";
/** "demo" = Demo mode: everything allowed, nothing shared. */
export type Access = Role | "demo";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when the website was built with Supabase keys. */
export const liveConfigured = Boolean(URL_ && KEY);

let client: SupabaseClient | null = null;
/** The one Supabase client for this browser tab (null if not configured). */
export function supabase(): SupabaseClient | null {
  if (!liveConfigured) return null;
  if (!client) {
    client = createClient(URL_!, KEY!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}

/** Which roles may make which kind of change (the database enforces the same rule). */
export function canDo(access: Access, kind: ChangeKind): boolean {
  if (access === "demo" || access === "registrar") return true;
  if (access === "desk") return kind === "register";
  return false; // viewer: read-only
}

export const ROLE_LABEL: Record<Access, string> = {
  demo: "Demo mode",
  desk: "Legal-aid desk",
  registrar: "Registrar",
  viewer: "Viewer (read-only)",
};

/** Reject if `p` takes longer than `ms`. */
export function withTimeout<T>(p: PromiseLike<T>, ms: number, what = "request"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${what} timed out`)), ms);
    Promise.resolve(p).then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

export interface LiveSession {
  role: Role;
  email: string | null;
  anonymous: boolean;
}

/** Make sure someone is signed in (a one-click read-only viewer if nobody is), and read their role. */
export async function ensureSession(sb: SupabaseClient): Promise<LiveSession> {
  let { data } = await withTimeout(sb.auth.getSession(), 5000, "sign-in check");
  if (!data.session) {
    const res = await withTimeout(sb.auth.signInAnonymously(), 6000, "viewer sign-in");
    if (res.error) throw res.error;
    data = { session: res.data.session };
  }
  return readRole(sb);
}

export async function readRole(sb: SupabaseClient): Promise<LiveSession> {
  const { data: u } = await sb.auth.getUser();
  const user = u.user;
  if (!user) return { role: "viewer", email: null, anonymous: true };
  const { data } = await withTimeout(sb.from("profiles").select("role").eq("user_id", user.id).maybeSingle(), 5000, "role");
  return { role: (data?.role as Role) ?? "viewer", email: user.email ?? null, anonymous: Boolean(user.is_anonymous) };
}

export interface RemoteDay {
  court: CourtId;
  state: DayState;
  version: number;
}

/** Load both courts' plans. Throws if the database can't be reached in time. */
export async function loadDays(sb: SupabaseClient): Promise<RemoteDay[]> {
  const { data, error } = await withTimeout(sb.from("day_states").select("court_id, state, version"), 6000, "load");
  if (error) throw error;
  return (data ?? []).map((r) => ({ court: r.court_id as CourtId, state: r.state as DayState, version: r.version as number }));
}

export class ConflictError extends Error {}
export class ForbiddenError extends Error {}

/** Save a plan. Returns the new version. */
export async function saveDay(sb: SupabaseClient, court: CourtId, state: DayState, expectedVersion: number, kind: ChangeKind): Promise<number> {
  const { data, error } = await withTimeout(
    sb.rpc("sync_day", { p_court: court, p_state: state, p_expected_version: expectedVersion, p_kind: kind }),
    8000,
    "save",
  );
  if (error) {
    if (error.code === "40001" || /conflict/i.test(error.message)) throw new ConflictError("Someone else changed the list first.");
    if (error.code === "42501" || /forbidden|not signed in/i.test(error.message)) throw new ForbiddenError(error.message.replace(/^forbidden:\s*/, ""));
    throw error;
  }
  return data as number;
}

/** Listen for saves by anyone. Returns a function that stops listening. */
export function subscribeDays(sb: SupabaseClient, onDay: (d: RemoteDay) => void, onStatus: (ok: boolean) => void): () => void {
  const channel: RealtimeChannel = sb
    .channel("day_states")
    .on("postgres_changes", { event: "*", schema: "public", table: "day_states" }, (payload) => {
      const r = payload.new as { court_id?: string; state?: DayState; version?: number };
      if (r?.court_id && r.state && typeof r.version === "number") onDay({ court: r.court_id as CourtId, state: r.state, version: r.version });
    })
    .subscribe((status) => onStatus(status === "SUBSCRIBED"));
  return () => {
    void sb.removeChannel(channel);
  };
}

export interface LitigantResult {
  case: DayState["cases"][number];
  court: CourtId;
  hearing: { room_idx: number; start_min: number; end_min: number; advocate: string; skill_match: boolean } | null;
  workdaysAhead: number | null;
}

/** Litigant lookup: case id + last 4 phone digits. Works without logging in. */
export async function lookupLitigant(caseId: string, last4: string): Promise<LitigantResult | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await withTimeout(sb.rpc("litigant_lookup", { p_case_id: caseId, p_last4: last4 }), 6000, "lookup");
  if (error) throw error;
  return (data as LitigantResult | null) ?? null;
}
```

## 6. Email notices: the server route
**File:** `web/src/app/api/notify/route.ts`

Runs on Vercel's server. Checks the login and role (desk or registrar only), limits sending, then sends the email through SMTP.

```ts
// /api/notify: sends the hearing notice by EMAIL through SMTP (runs on the server, never in the browser).
//
// Plain English:
//  1. The browser sends: the recipient's email, the case number and the notice text (Odia + English),
//     plus the signed-in user's Supabase login token.
//  2. We check the token with Supabase and read the user's role. Only the legal-aid DESK or the
//     REGISTRAR may send. Judges (viewers), anonymous visitors and Demo mode can't, so nobody can
//     use our email account to spam people.
//  3. A small limit stops even a staff account from sending too many emails in a short time.
//  4. The SMTP login (host, user, password) lives only in server environment variables
//     (web/.env.local and Vercel settings). It is never sent to the browser and never committed.

import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { buildNotice, isValidEmail } from "@/lib/email";

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPA_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** At most this many emails per user in the time window below. */
const LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;
const sent = new Map<string, number[]>();

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? 465);
  return { host, port, secure: port === 465, auth: { user, pass }, from: process.env.MAIL_FROM || `DocketIQ <${user}>` };
}

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const smtp = smtpConfig();
  if (!smtp) return fail(503, "Email is not set up on this server yet (SMTP settings missing).");
  if (!SUPA_URL || !SUPA_KEY) return fail(503, "Live mode is not set up, so senders can't be checked.");

  // 1. Who is asking?
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return fail(401, "Sign in as the legal-aid desk or registrar to send emails.");
  const sb = createClient(SUPA_URL, SUPA_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: u, error: authError } = await sb.auth.getUser(token);
  if (authError || !u.user || u.user.is_anonymous) return fail(401, "Sign in as the legal-aid desk or registrar to send emails.");
  const { data: profile } = await sb.from("profiles").select("role").eq("user_id", u.user.id).maybeSingle();
  if (profile?.role !== "desk" && profile?.role !== "registrar") return fail(403, "Only the legal-aid desk or registrar can send emails.");

  // 2. Not too many, too fast.
  const now = Date.now();
  const recent = (sent.get(u.user.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return fail(429, "Too many emails in a short time. Please wait a few minutes.");

  // 3. Check what to send.
  let body: { to?: unknown; caseId?: unknown; od?: unknown; en?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail(400, "Bad request.");
  }
  const to = typeof body.to === "string" ? body.to.trim() : "";
  if (!isValidEmail(to)) return fail(400, "Please enter one valid email address.");
  if (typeof body.caseId !== "string" || typeof body.od !== "string" || typeof body.en !== "string") return fail(400, "Bad request.");
  const notice = buildNotice({ caseId: body.caseId, od: body.od, en: body.en });

  // 4. Send it.
  try {
    const transport = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.auth });
    await transport.sendMail({ from: smtp.from, to, subject: notice.subject, text: notice.text, html: notice.html });
  } catch (e) {
    console.error("notify: SMTP send failed", (e as Error).message);
    return fail(502, "The email server refused the message. Check the SMTP settings.");
  }
  recent.push(now);
  sent.set(u.user.id, recent);
  return Response.json({ ok: true });
}
```

## 7. Email notices: building the message
**File:** `web/src/lib/email.ts`

Checks the email address, cleans the text and builds the Odia + English email.

```ts
// email.ts: the hearing notice sent by email (the free alternative to SMS).
//
// Plain English:
//  • SMTP is the system email uses to send mail. It sends EMAIL, never SMS.
//  • Real SMS in India needs DLT registration and costs money per message, so DocketIQ sends the
//    same notice by email instead, in Odia and English.
//  • This file only BUILDS the email. The server route /api/notify sends it, and only for a
//    signed-in legal-aid desk or registrar.

/** Longest notice text we accept, per language (an SMS-sized message is far shorter). */
export const MAX_NOTICE_CHARS = 600;

/** A simple, strict email check: one address, no spaces, no line breaks, a dot in the domain. */
export function isValidEmail(v: string): boolean {
  if (v.length > 254) return false;
  return /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[A-Za-z]{2,}$/.test(v);
}

/** Remove line breaks and control characters, then cut to a safe length. */
export function cleanLine(v: string, max: number): string {
  return v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
}

export interface NoticeInput {
  caseId: string;
  od: string;
  en: string;
}

export interface Notice {
  subject: string;
  text: string;
  html: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** Build the email: Odia first, then English, then an honest "demo" footer. */
export function buildNotice(input: NoticeInput): Notice {
  const caseId = cleanLine(input.caseId, 40);
  const od = cleanLine(input.od, MAX_NOTICE_CHARS);
  const en = cleanLine(input.en, MAX_NOTICE_CHARS);
  const footer = "DocketIQ demo (SOA TechXpress 2026, TX-LAW-01). The case in this message is simulated, not a court record.";
  const subject = `Hearing notice · ${caseId} · DocketIQ`;
  const text = `${od}\n\n${en}\n\n--\n${footer}\n`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#14213D">
<div style="background:#0F1B33;color:#fff;padding:14px 18px;border-radius:12px 12px 0 0;font-weight:bold">DocketIQ · Hearing notice</div>
<div style="border:1px solid #DFE3EA;border-top:0;padding:18px;border-radius:0 0 12px 12px">
<p style="font-family:'Noto Sans Oriya',Arial,sans-serif;font-size:16px;line-height:1.6;margin:0 0 14px">${esc(od)}</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 14px">${esc(en)}</p>
<p style="font-size:12px;color:#5E6B82;margin:0">${esc(footer)}</p>
</div></div>`;
  return { subject, text, html };
}
```

## 8. Email notices: the browser side
**File:** `web/src/lib/data/notify.ts`

What the Send button calls. It passes the login token to the server route.

```ts
// notify.ts: the browser side of "Email the notice". It calls our own server route /api/notify,
// passing the signed-in user's login token so the server can check their role.
import { supabase } from "./live";

export interface NotifyResult {
  ok: boolean;
  error?: string;
}

export async function emailNotice(to: string, caseId: string, od: string, en: string): Promise<NotifyResult> {
  const sb = supabase();
  const token = sb ? (await sb.auth.getSession()).data.session?.access_token : undefined;
  if (!token) return { ok: false, error: "Sign in as the legal-aid desk or registrar (Live mode) to send real emails." };
  try {
    const res = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, caseId, od, en }),
    });
    const data = (await res.json().catch(() => ({}))) as NotifyResult;
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error ?? `Email failed (${res.status}).` };
  } catch {
    return { ok: false, error: "No internet connection: the email could not be sent." };
  }
}
```
