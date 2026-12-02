// duration.ts — learn how long hearings REALLY take, per case type.
//
// Plain English:
//  • Every time a hearing is marked "held", we write down how many minutes it took.
//  • For each case type we look at all those minutes and find:
//      P50 = the "typical" time: half of hearings were shorter, half longer (the median).
//      P90 = the "long" time: 9 out of 10 hearings finished within it.
//  • With only a few records the data isn't trustworthy yet, so we BLEND it with the old
//    planning table:   planned = w × data + (1 − w) × table,   where  w = n ÷ (n + 10).
//      n = 0 records  → w = 0    → 100% planning table
//      n = 10 records → w = 0.5  → half data, half table
//      n = 90 records → w = 0.9  → mostly data
//  • The scheduler books P50 (+ the 5-minute buffer) for a normal hearing and P90 for a
//    hearing marked "long".
//
// The ~300 past hearings in the demo are SIMULATED (fixed seed). Real court data would
// replace them; the method stays the same.

import { CASE_TYPES, caseType } from "./reference";
import type { CaseInput, CaseTypeId, DurationRecord } from "./types";

/** How many records count as "as strong as the planning table". */
export const PRIOR_STRENGTH = 10;

export interface TypeDuration {
  type: CaseTypeId;
  /** Planning-table minutes (normal / long). */
  planShort: number;
  planLong: number;
  /** Number of recorded hearings for this type. */
  n: number;
  /** Raw P50 / P90 from the records (null when there are none). */
  dataP50: number | null;
  dataP90: number | null;
  /** How much we trust the data: n ÷ (n + 10). */
  weight: number;
  /** Minutes the scheduler will actually book (blended, rounded up). */
  p50: number;
  p90: number;
}

export type DurationModel = Record<CaseTypeId, TypeDuration>;

/**
 * The q-th quantile (0–1) of a list of numbers, by straight-line interpolation.
 * Example: the P50 of [10, 20, 30, 40] is 25.
 */
export function quantile(values: number[], q: number): number {
  if (!values.length) throw new Error("quantile of an empty list");
  const xs = [...values].sort((a, b) => a - b);
  const pos = (xs.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return xs[lo] + (xs[hi] - xs[lo]) * (pos - lo);
}

/** Build the model from a list of past hearings. */
export function buildDurationModel(records: DurationRecord[]): DurationModel {
  const model = {} as DurationModel;
  for (const t of CASE_TYPES) {
    const mins = records.filter((r) => r.type === t.id).map((r) => r.minutes);
    const n = mins.length;
    const weight = n / (n + PRIOR_STRENGTH);
    const dataP50 = n ? quantile(mins, 0.5) : null;
    const dataP90 = n ? quantile(mins, 0.9) : null;
    const p50 = Math.ceil(weight * (dataP50 ?? 0) + (1 - weight) * t.shortMin);
    const p90 = Math.max(p50, Math.ceil(weight * (dataP90 ?? 0) + (1 - weight) * t.longMin));
    model[t.id] = { type: t.id, planShort: t.shortMin, planLong: t.longMin, n, dataP50, dataP90, weight, p50, p90 };
  }
  return model;
}

/**
 * Minutes to book for a hearing.
 * With a model: P50 (normal) or P90 (long). Without: the planning table.
 * Plus any overrun minutes added today.
 */
export function plannedMinutes(
  c: Pick<CaseInput, "type" | "longHearing"> & { extraMinutes?: number },
  model?: DurationModel | null,
): number {
  const base = model
    ? c.longHearing ? model[c.type].p90 : model[c.type].p50
    : c.longHearing ? caseType(c.type).longMin : caseType(c.type).shortMin;
  return base + (c.extraMinutes ?? 0);
}

// ---------- simulated history ----------

/**
 * How much longer real hearings run than the planning table assumes, per type.
 * (Simulated assumption, chosen to reflect the problem statement: cause lists ignore
 * how long hearings really take. Real court data would replace this.)
 */
const REALITY: Record<CaseTypeId, number> = {
  bail: 1.15, undertrial: 1.1, maint: 1.25, dv: 1.2, mact: 1.3, land: 1.35, ni: 0.95, labour: 1.15, juv: 1.1,
};

/** ~300 simulated past hearings with a realistic spread, the same every time (fixed seed). */
export function seedHistory(seed = 2026, n = 300): DurationRecord[] {
  let s = seed % 2147483647 || 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: DurationRecord[] = [];
  for (let i = 0; i < n; i++) {
    const t = CASE_TYPES[Math.floor(rnd() * CASE_TYPES.length)];
    const long = rnd() < 0.22;
    // A bell-shaped random number (Box–Muller), so most hearings are near typical
    // and a few run much longer: a "log-normal" spread, like real hearing times.
    const z = Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const base = (long ? t.longMin : t.shortMin) * REALITY[t.id];
    const minutes = Math.min(120, Math.max(5, Math.round(base * Math.exp(0.25 * z))));
    out.push({ type: t.id, long, minutes, source: "history" });
  }
  return out;
}
