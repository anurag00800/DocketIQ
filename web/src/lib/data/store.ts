// store.ts — the "filing cabinet": where the demo's data is saved.
//
// Screens never touch localStorage directly. They go through the DataStore interface
// below. Today the only implementation is `localStore` (saves inside this browser, works
// offline). In Phase 4 a Supabase implementation can be plugged in with the same shape,
// without changing the engine or the screens.

import { DAY_START, createDemoDay } from "@/lib/engine";
import type { CourtId, DayState } from "@/lib/engine";

/** Everything the demo needs to remember. */
export interface DemoSnapshot {
  version: 3;
  /** The court currently shown. */
  court: CourtId;
  /** One day per court, so switching courts keeps each court's state. */
  days: Record<CourtId, DayState>;
  /** The demo clock per court, in minutes after midnight (630 = 10:30 AM). */
  clock: Record<CourtId, number>;
}

export interface DataStore {
  /** "demo" = this browser only (offline); "live" = shared database (Phase 4). */
  readonly mode: "demo" | "live";
  load(): DemoSnapshot | null;
  save(snapshot: DemoSnapshot): void;
  clear(): void;
}

/** The exact seeded starting state: morning list for both courts, clock at 10:30. */
export function initialSnapshot(court: CourtId = "BBSR"): DemoSnapshot {
  return {
    version: 3,
    court,
    days: { BBSR: createDemoDay("BBSR"), CTC: createDemoDay("CTC") },
    clock: { BBSR: DAY_START, CTC: DAY_START },
  };
}

// v3 (Phase 4): cases carry phone numbers; v2 (Phase 3): hearing-time history. Older saves are ignored.
const KEY = "docketiq:demo:v3";

/** Saves the demo in this browser's localStorage. */
export const localStore: DataStore = {
  mode: "demo",
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as DemoSnapshot;
      // Ignore saved data from an older, incompatible version.
      if (s?.version !== 3 || !s.days?.BBSR?.history || !s.days?.CTC?.history) return null;
      return s;
    } catch {
      return null; // private mode, blocked storage or broken JSON: start fresh
    }
  },
  save(snapshot) {
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot));
    } catch {
      // Storage full or blocked: the demo keeps working in memory.
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing to do */
    }
  },
};

/** The storage key, so other tabs can listen for changes. */
export const STORE_KEY = KEY;
