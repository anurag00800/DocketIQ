"use client";
// demo.tsx — connects the screens to the engine and the filing cabinet.
//
// It keeps the current day in memory, saves it after every change, and offers one
// function per button (register, simulate, overrun, absent, outcome, overrides, import,
// hearing-time setting, reset, switch court).
// Every function calls the ENGINE to do the real work; this file only stores the result.

import { createContext, use, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import {
  DAY_START,
  advocateAbsent as engineAbsent,
  createDemoDay,
  moveHearing as engineMove,
  overrun as engineOverrun,
  pinCase as enginePin,
  recordOutcome as engineOutcome,
  registerCase as engineRegister,
  registerMany as engineRegisterMany,
  replanDay,
  simulateFullDay,
} from "@/lib/engine";
import type { CaseInput, ChangeLogEntry, CourtId, DayState } from "@/lib/engine";
import { STORE_KEY, initialSnapshot, localStore } from "./store";
import type { DataStore, DemoSnapshot } from "./store";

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
  importCases: (inputs: CaseInput[]) => ChangeLogEntry | undefined;
  /** Switch between the planning table and learned (P50/P90) hearing times, and re-plan. */
  setLearned: (on: boolean) => ChangeLogEntry | undefined;
  reset: () => void;
}

const DemoContext = createContext<DemoApi | null>(null);

/** Use inside any screen to read the day and call actions. */
export function useDemo(): DemoApi {
  const api = useContext(DemoContext);
  if (!api) throw new Error("useDemo must be used inside <DemoProvider>");
  return api;
}

const WHO = "Registry desk (demo)";

/** Add a real clock time and a role to the newest log entry, if the engine just added one. */
function stamp(before: DayState, after: DayState): DayState {
  if (after.log.length > before.log.length && after.log[0]) {
    after.log[0] = { ...after.log[0], timestamp: new Date().toISOString(), who: WHO };
  }
  return after;
}

export function DemoProvider({ children, store = localStore }: { children: React.ReactNode; store?: DataStore }) {
  // The demo lives in this browser's storage, so it renders only in the browser.
  use(browser("The demo's cases are stored in this browser (localStorage)."));

  const [snap, setSnap] = useState<DemoSnapshot>(() => store.load() ?? initialSnapshot());
  const [flash, setFlash] = useState<string[]>([]);
  const [highlight, setHighlight] = useState<string | null>(null);
  // A copy of the latest state for button handlers (updated outside of rendering).
  const snapRef = useRef(snap);
  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Save after every change.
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

  const court = snap.court;
  const day = snap.days[court];
  const clock = snap.clock[court];

  const startFlash = useCallback((ids: string[]) => {
    setFlash(ids);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash([]), 3400);
  }, []);

  /** Run one engine step on the current court's day and save the result. */
  const commit = useCallback(
    (next: DayState, nextClock?: number) => {
      const s = snapRef.current;
      const before = s.days[s.court];
      const stamped = stamp(before, next);
      const updated: DemoSnapshot = {
        ...s,
        days: { ...s.days, [s.court]: stamped },
        clock: { ...s.clock, [s.court]: nextClock ?? s.clock[s.court] },
      };
      snapRef.current = updated;
      setSnap(updated);
      const entry = stamped.log.length > before.log.length ? stamped.log[0] : undefined;
      if (entry) startFlash(entry.changes.map((c) => c.caseId));
      return entry;
    },
    [startFlash],
  );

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
      register: (input) => {
        const s = snapRef.current;
        return commit(engineRegister(s.days[s.court], input, s.clock[s.court]));
      },
      simulate: (n = 45) => {
        const s = snapRef.current;
        const d = s.days[s.court];
        const added = Math.max(0, n - d.cases.length);
        if (added > 0) commit(simulateFullDay(d, n, s.clock[s.court]));
        return { added };
      },
      overrun: (caseId, minutes = 40) => {
        const s = snapRef.current;
        const d = s.days[s.court];
        const h = d.scheduled.find((x) => x.caseId === caseId);
        if (!h) return undefined;
        const at = Math.max(s.clock[s.court], h.start);
        return commit(engineOverrun(d, caseId, minutes, at), at);
      },
      absent: (name) => {
        const s = snapRef.current;
        return commit(engineAbsent(s.days[s.court], name, s.clock[s.court]));
      },
      outcome: (caseId, outcome, reason, actualMinutes) => {
        const s = snapRef.current;
        commit(engineOutcome(s.days[s.court], caseId, outcome, reason, s.clock[s.court], actualMinutes));
      },
      pin: (caseId, reason, who) => {
        const s = snapRef.current;
        return commit(enginePin(s.days[s.court], caseId, reason, who, s.clock[s.court]));
      },
      move: (caseId, room, start, reason, who) => {
        const s = snapRef.current;
        return commit(engineMove(s.days[s.court], caseId, room, start, reason, who, s.clock[s.court]));
      },
      importCases: (inputs) => {
        const s = snapRef.current;
        return commit(engineRegisterMany(s.days[s.court], inputs, s.clock[s.court]));
      },
      setLearned: (on) => {
        const s = snapRef.current;
        const d = s.days[s.court];
        if (d.useLearnedDurations === on) return undefined;
        const flipped = { ...d, useLearnedDurations: on };
        const started = d.scheduled.filter((h) => h.start < s.clock[s.court]);
        const next = replanDay(flipped, { from: s.clock[s.court], fixed: started });
        next.log = [
          {
            seq: (d.log[0]?.seq ?? 0) + 1,
            kind: "reset",
            at: s.clock[s.court],
            what: on
              ? "Now planning with learned hearing times (P50 normal, P90 long)"
              : "Now planning with the fixed planning table",
            why: "Hearing-time setting",
            changes: [],
          },
          ...d.log,
        ];
        return commit(next);
      },
      reset: () => {
        const s = snapRef.current;
        const updated: DemoSnapshot = {
          ...s,
          days: { ...s.days, [s.court]: createDemoDay(s.court) },
          clock: { ...s.clock, [s.court]: DAY_START },
        };
        snapRef.current = updated;
        setSnap(updated);
        setFlash([]);
        setHighlight(null);
      },
    }),
    [store, court, day, clock, flash, highlight, commit],
  );

  return <DemoContext value={api}>{children}</DemoContext>;
}
