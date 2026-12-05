"use client";
// demo.tsx — connects the screens to the engine and the filing cabinet.
//
// It keeps the current day in memory, saves it after every change, and offers one
// function per button (register, simulate, overrun, absent, outcome, overrides, import,
// hearing-time setting, reset, switch court). Every function calls the ENGINE to do the real
// work; this file only stores and shares the result.
//
// Two modes:
//  • Demo mode : saved in this browser only (localStorage). Works offline. Everything allowed.
//  • Live mode : shared through Supabase. Every open board updates live. What you may change
//                depends on your role (desk / registrar / viewer). If the database can't be
//                reached, we fall back to Demo mode automatically.

import { createContext, use, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import { toast } from "sonner";
import {
  DAY_START,
  advocateAbsent as engineAbsent,
  createDemoDay,
  diffDays,
  moveHearing as engineMove,
  overrun as engineOverrun,
  partyAbsent as enginePartyAbsent,
  partyArrived as enginePartyArrived,
  pinCase as enginePin,
  recordOutcome as engineOutcome,
  registerCase as engineRegister,
  registerMany as engineRegisterMany,
  replanDay,
  simulateFullDay,
} from "@/lib/engine";
import type { CaseInput, ChangeKind, ChangeLogEntry, CourtId, DayState } from "@/lib/engine";
import {
  ConflictError,
  ForbiddenError,
  ROLE_LABEL,
  canDo,
  ensureSession,
  liveConfigured,
  loadDays,
  readRole,
  saveDay,
  subscribeDays,
  supabase,
} from "./live";
import type { Access, LiveSession } from "./live";
import { STORE_KEY, initialSnapshot, localStore } from "./store";
import type { DataStore, DemoSnapshot } from "./store";

export type Mode = "demo" | "live";
/** connecting → live, or → offline (fell back to Demo mode). */
export type LiveStatus = "off" | "connecting" | "live" | "offline";

interface DemoApi {
  store: DataStore;
  court: CourtId;
  day: DayState;
  /** Demo clock (minutes after midnight). */
  clock: number;
  /** Case ids that just moved: the board flashes them. */
  flash: string[];
  /** A case to highlight on the board (e.g. just registered). */
  highlight: string | null;
  setHighlight: (id: string | null) => void;
  setCourt: (c: CourtId) => void;
  register: (input: CaseInput) => ChangeLogEntry | undefined;
  simulate: (n?: number) => { added: number };
  overrun: (caseId: string, minutes?: number) => ChangeLogEntry | undefined;
  absent: (name: string) => ChangeLogEntry | undefined;
  outcome: (caseId: string, outcome: "held" | "adjourned", reason?: string, actualMinutes?: number) => void;
  /** Judge/registrar overrides. They throw an Error with a plain-English message if refused. */
  pin: (caseId: string, reason: string, who: string) => ChangeLogEntry | undefined;
  move: (caseId: string, room: number, start: number, reason: string, who: string) => ChangeLogEntry | undefined;
  /** Passover: the party wasn't there when called (slot freed), and later arrived (re-slotted). */
  partyAbsent: (caseId: string) => ChangeLogEntry | undefined;
  partyArrived: (caseId: string, at: number) => ChangeLogEntry | undefined;
  importCases: (inputs: CaseInput[]) => ChangeLogEntry | undefined;
  /** Switch between the planning table and learned (P50/P90) hearing times, and re-plan. */
  setLearned: (on: boolean) => ChangeLogEntry | undefined;
  reset: () => void;
  // ---- Live mode ----
  mode: Mode;
  setMode: (m: Mode) => void;
  status: LiveStatus;
  /** Who you are right now: "demo" in Demo mode, else your role. */
  access: Access;
  email: string | null;
  /** May the current user make this kind of change? */
  can: (kind: ChangeKind) => boolean;
  signOut: () => Promise<void>;
}

const DemoContext = createContext<DemoApi | null>(null);

/** Use inside any screen to read the day and call actions. */
export function useDemo(): DemoApi {
  const api = useContext(DemoContext);
  if (!api) throw new Error("useDemo must be used inside <DemoProvider>");
  return api;
}

const MODE_KEY = "docketiq:mode";
function readModePref(): Mode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === "demo" || v === "live") return v === "live" && !liveConfigured ? "demo" : v;
  } catch {
    /* storage blocked */
  }
  return liveConfigured ? "live" : "demo";
}

export function DemoProvider({ children, store = localStore }: { children: React.ReactNode; store?: DataStore }) {
  // The demo lives in this browser's storage, so it renders only in the browser.
  use(browser("The demo's cases are stored in this browser (localStorage)."));

  const [snap, setSnap] = useState<DemoSnapshot>(() => store.load() ?? initialSnapshot());
  const [flash, setFlash] = useState<string[]>([]);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [mode, setModeState] = useState<Mode>(readModePref);
  const [status, setStatus] = useState<LiveStatus>(mode === "live" ? "connecting" : "off");
  const [session, setSession] = useState<LiveSession | null>(null);
  const [connectRun, setConnectRun] = useState(0);

  // Copies of the latest values for button handlers (updated outside of rendering).
  const snapRef = useRef(snap);
  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);
  const versions = useRef<Partial<Record<CourtId, number>>>({});
  const pushQueue = useRef<Promise<void>>(Promise.resolve());
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const access: Access = mode === "demo" ? "demo" : (session?.role ?? "viewer");
  const accessRef = useRef(access);
  useEffect(() => {
    accessRef.current = access;
  }, [access]);
  const liveOn = mode === "live" && status === "live";
  const liveRef = useRef(liveOn);
  useEffect(() => {
    liveRef.current = liveOn;
  }, [liveOn]);

  // Save after every change (also in Live mode: it is the offline backup).
  useEffect(() => store.save(snap), [snap, store]);

  // If another tab changes the demo (e.g. the litigant view), reload it here too.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORE_KEY) return;
      const fresh = store.load();
      if (fresh) setSnap(fresh);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);

  const startFlash = useCallback((ids: string[]) => {
    setFlash(ids);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash([]), 3400);
  }, []);

  /** Put a day that came from the database on screen (flashing what moved). */
  const applyRemote = useCallback(
    (court: CourtId, state: DayState, version: number) => {
      if ((versions.current[court] ?? 0) >= version) return; // already have it (e.g. our own save)
      versions.current[court] = version;
      const s = snapRef.current;
      if (court === s.court) startFlash(diffDays(s.days[court], state).map((c) => c.caseId));
      const updated: DemoSnapshot = { ...s, days: { ...s.days, [court]: state } };
      snapRef.current = updated;
      setSnap(updated);
    },
    [startFlash],
  );

  const fallBack = useCallback((why: string) => {
    setStatus("offline");
    setModeState("demo");
    toast.warning(`Live database unreachable (${why}). Switched to Demo mode: everything keeps working on this device.`);
  }, []);

  // ---------- Live mode: connect, load, subscribe ----------
  useEffect(() => {
    if (mode !== "live") return;
    const sb = supabase();
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    (async () => {
      try {
        if (!sb) throw new Error("not configured");
        // The device already knows it has no internet: switch at once instead of waiting.
        if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("no internet");
        const sess = await ensureSession(sb);
        if (cancelled) return;
        setSession(sess);
        const remote = await loadDays(sb);
        if (cancelled) return;
        versions.current = {};
        for (const r of remote) applyRemote(r.court, r.state, r.version);
        // A court missing in the database: a registrar seeds it from this device.
        for (const c of ["BBSR", "CTC"] as CourtId[]) {
          if (!remote.some((r) => r.court === c) && sess.role === "registrar") {
            versions.current[c] = await saveDay(sb, c, snapRef.current.days[c], 0, "reset");
          }
        }
        unsubscribe = subscribeDays(sb, (d) => applyRemote(d.court, d.state, d.version), () => {});
        setStatus("live");
      } catch (e) {
        if (!cancelled) fallBack((e as Error).message || "network");
      }
    })();
    const auth = sb?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") void readRole(sb).then(setSession).catch(() => {});
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      auth?.data.subscription.unsubscribe();
    };
  }, [mode, connectRun, applyRemote, fallBack]);

  /** Send a saved day to the database, one save at a time, in order. */
  const push = useCallback(
    (court: CourtId, state: DayState, kind: ChangeKind) => {
      const sb = supabase();
      if (!sb) return;
      pushQueue.current = pushQueue.current.then(async () => {
        try {
          versions.current[court] = await saveDay(sb, court, state, versions.current[court] ?? 0, kind);
        } catch (e) {
          if (e instanceof ConflictError || e instanceof ForbiddenError) {
            toast.error(e instanceof ConflictError ? "Someone else changed the list first: loading their version." : `Not allowed: ${e.message}`);
            try {
              const remote = await loadDays(sb);
              versions.current = {};
              for (const r of remote) applyRemote(r.court, r.state, r.version);
            } catch {
              fallBack("reload failed");
            }
          } else {
            fallBack((e as Error).message || "network");
          }
        }
      });
    },
    [applyRemote, fallBack],
  );

  const stamp = useCallback(
    (before: DayState, after: DayState): DayState => {
      if (after.log.length > before.log.length && after.log[0]) {
        const who = after.log[0].who ?? (accessRef.current === "demo" ? "Registry (demo)" : `${ROLE_LABEL[accessRef.current]}${session?.email ? ` · ${session.email}` : ""}`);
        after.log[0] = { ...after.log[0], timestamp: new Date().toISOString(), who };
      }
      return after;
    },
    [session],
  );

  /** Run one engine step on the current court's day, save it, and share it in Live mode. */
  const commit = useCallback(
    (kind: ChangeKind, compute: (d: DayState, clock: number) => DayState, nextClock?: (d: DayState) => number) => {
      if (!canDo(accessRef.current, kind)) {
        toast.error(`${ROLE_LABEL[accessRef.current]} can't do this. Sign in as ${kind === "register" ? "desk or registrar" : "registrar"}.`);
        return undefined;
      }
      const s = snapRef.current;
      const before = s.days[s.court];
      const next = stamp(before, compute(before, s.clock[s.court]));
      const updated: DemoSnapshot = {
        ...s,
        days: { ...s.days, [s.court]: next },
        clock: { ...s.clock, [s.court]: nextClock ? nextClock(before) : s.clock[s.court] },
      };
      snapRef.current = updated;
      setSnap(updated);
      if (liveRef.current) push(s.court, next, kind);
      const entry = next.log.length > before.log.length ? next.log[0] : undefined;
      if (entry) startFlash(entry.changes.map((c) => c.caseId));
      return entry;
    },
    [push, stamp, startFlash],
  );

  const setMode = useCallback((m: Mode) => {
    if (m === "live" && !liveConfigured) {
      toast.error("Live mode is not set up on this build (no Supabase keys).");
      return;
    }
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
    setModeState(m);
    if (m === "live") {
      setStatus("connecting");
      setConnectRun((n) => n + 1);
    } else setStatus("off");
  }, []);

  const court = snap.court;
  const day = snap.days[court];
  const clock = snap.clock[court];

  const api = useMemo<DemoApi>(
    () => ({
      store,
      court,
      day,
      clock,
      flash,
      highlight,
      setHighlight,
      setCourt: (c) => {
        const s = snapRef.current;
        const updated = { ...s, court: c };
        snapRef.current = updated;
        setSnap(updated);
        setFlash([]);
      },
      register: (input) => commit("register", (d, t) => engineRegister(d, input, t)),
      simulate: (n = 45) => {
        const d = snapRef.current.days[snapRef.current.court];
        const added = Math.max(0, n - d.cases.length);
        if (added > 0) {
          const e = commit("simulate", (dd, t) => simulateFullDay(dd, n, t));
          if (!e) return { added: 0 };
        }
        return { added };
      },
      overrun: (caseId, minutes = 40) => {
        const s = snapRef.current;
        const h = s.days[s.court].scheduled.find((x) => x.caseId === caseId);
        if (!h) return undefined;
        const at = Math.max(s.clock[s.court], h.start);
        return commit("overrun", (d) => engineOverrun(d, caseId, minutes, at), () => at);
      },
      absent: (name) => commit("absent", (d, t) => engineAbsent(d, name, t)),
      outcome: (caseId, outcome, reason, actualMinutes) => {
        commit("outcome", (d, t) => engineOutcome(d, caseId, outcome, reason, t, actualMinutes));
      },
      pin: (caseId, reason, who) => commit("override", (d, t) => enginePin(d, caseId, reason, who, t)),
      move: (caseId, room, start, reason, who) => commit("override", (d, t) => engineMove(d, caseId, room, start, reason, who, t)),
      partyAbsent: (caseId) => {
        const s = snapRef.current;
        const h = s.days[s.court].scheduled.find((x) => x.caseId === caseId);
        if (!h) return undefined;
        // The case is "called" at its slot (or now, if the demo clock is already later).
        const at = Math.max(s.clock[s.court], h.start);
        return commit("party", (d) => enginePartyAbsent(d, caseId, at), () => at);
      },
      partyArrived: (caseId, at) => commit("party", (d) => enginePartyArrived(d, caseId, at), () => at),
      importCases: (inputs) => commit("register", (d, t) => engineRegisterMany(d, inputs, t)),
      setLearned: (on) => {
        const d0 = snapRef.current.days[snapRef.current.court];
        if (d0.useLearnedDurations === on) return undefined;
        return commit("setting", (d, t) => {
          const started = d.scheduled.filter((h) => h.start < t);
          const next = replanDay({ ...d, useLearnedDurations: on }, { from: t, fixed: started });
          next.log = [
            {
              seq: (d.log[0]?.seq ?? 0) + 1,
              kind: "setting",
              at: t,
              what: on ? "Now planning with learned hearing times (P50 normal, P90 long)" : "Now planning with the fixed planning table",
              why: "Hearing-time setting",
              changes: diffDays(d, next),
            },
            ...d.log,
          ];
          return next;
        });
      },
      reset: () => {
        if (!canDo(accessRef.current, "reset")) {
          toast.error(`${ROLE_LABEL[accessRef.current]} can't reset the shared list.`);
          return;
        }
        const s = snapRef.current;
        const fresh = createDemoDay(s.court);
        const updated: DemoSnapshot = {
          ...s,
          days: { ...s.days, [s.court]: fresh },
          clock: { ...s.clock, [s.court]: DAY_START },
        };
        snapRef.current = updated;
        setSnap(updated);
        setFlash([]);
        setHighlight(null);
        if (liveRef.current) push(s.court, fresh, "reset");
      },
      mode,
      setMode,
      status,
      access,
      email: session?.email ?? null,
      can: (kind) => canDo(access, kind),
      signOut: async () => {
        const sb = supabase();
        if (!sb) return;
        await sb.auth.signOut();
        setSession(null);
        setStatus("connecting");
        setConnectRun((n) => n + 1);
      },
    }),
    [store, court, day, clock, flash, highlight, commit, push, mode, setMode, status, access, session],
  );

  return <DemoContext value={api}>{children}</DemoContext>;
}
