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

/** True once the database has the hardened load_days() (migration 0005); false = older database. */
let hardened: boolean | null = null;

const missingFunction = (e: { code?: string; message?: string }) =>
  e.code === "PGRST202" || /could not find the function|does not exist/i.test(e.message ?? "");

/**
 * Load both courts' plans. Throws if the database can't be reached in time.
 * With migration 0005: load_days() gives the desk/registrar the full plan and everyone else a copy
 * with phone numbers and proof references hidden. Older database: read the table directly.
 */
export async function loadDays(sb: SupabaseClient): Promise<RemoteDay[]> {
  if (hardened !== false) {
    const { data, error } = await withTimeout(sb.rpc("load_days"), 6000, "load");
    if (!error) {
      hardened = true;
      return ((data ?? []) as { court_id: string; state: DayState; version: number }[]).map((r) => ({
        court: r.court_id as CourtId, state: r.state, version: r.version,
      }));
    }
    if (!missingFunction(error)) throw error;
    hardened = false;
  }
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

/**
 * Listen for saves by anyone. Returns a function that stops listening.
 * Older database: the full plan arrives with each change. With migration 0005 only staff may read
 * full plans, so everyone listens to a small "court X changed" signal and then reloads via load_days().
 */
export function subscribeDays(sb: SupabaseClient, onDay: (d: RemoteDay) => void, onStatus: (ok: boolean) => void): () => void {
  const channel: RealtimeChannel = sb
    .channel("day_states")
    .on("postgres_changes", { event: "*", schema: "public", table: "day_states" }, (payload) => {
      if (hardened) return; // the signal below handles it
      const r = payload.new as { court_id?: string; state?: DayState; version?: number };
      if (r?.court_id && r.state && typeof r.version === "number") onDay({ court: r.court_id as CourtId, state: r.state, version: r.version });
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "day_signals" }, () => {
      loadDays(sb).then((days) => days.forEach(onDay)).catch(() => {});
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
