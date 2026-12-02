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
