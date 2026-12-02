// simulate.ts — make realistic demo cases with a FIXED random seed.
//
// "Random" numbers here come from a formula (Park–Miller): the same starting number
// (the seed) always gives the same sequence. So the simulated day, and therefore every
// number on our slides, is identical on every run, on every laptop.

import { CASE_TYPES, COURTS, DAY_START, caseType } from "./reference";
import { advocateAbsent, busiestAdvocate, makeCaseRecord, overrun, replanDay } from "./replan";
import { seedHistory } from "./duration";
import type { CaseInput, CaseTypeId, CourtId, DayState, Flags } from "./types";

/** The seeds the old prototype used (kept so we can prove the port is exact). */
export const PROTOTYPE_SEEDS: Record<CourtId, number> = { BBSR: 7, CTC: 11 };

/** The seeds DocketIQ uses for its demo and pitch numbers (team decision, 3 Dec 2026). */
export const DEMO_SEEDS: Record<CourtId, number> = { BBSR: 2026, CTC: 2027 };

const MOD = 2147483647;
/** One step of the Park–Miller generator: returns [number between 0 and 1, next state]. */
export function nextRandom(state: number): [number, number] {
  const s = (state * 16807) % MOD;
  return [s / MOD, s];
}

/** Small helper that remembers its state as it hands out numbers. */
class Rng {
  constructor(public state: number) {}
  next(): number {
    const [r, s] = nextRandom(this.state);
    this.state = s;
    return r;
  }
}

// Realistic Odia first names and surnames (same lists as the prototype).
const FIRST = ["Sushila", "Ramesh", "Gitanjali", "Bikash", "Pramila", "Sanjay", "Laxmi", "Debendra", "Rina", "Ajit",
  "Kabita", "Manoj", "Sabita", "Pradeep", "Jyoti", "Suresh", "Mamata", "Narayan", "Puja", "Hemant", "Anita",
  "Rabindra", "Sasmita", "Tapan", "Bijayalaxmi", "Dillip", "Kuni", "Akshaya", "Minati", "Gopal"];
const LAST = ["Nayak", "Behera", "Sahoo", "Das", "Mohanty", "Pradhan", "Swain", "Jena", "Rout", "Barik", "Majhi",
  "Sethi", "Mallick", "Biswal", "Hembram"];

export interface CaseOverrides {
  name?: string;
  type?: CaseTypeId;
  custodyDays?: number;
  maxSentenceYears?: number;
  ageMonths?: number;
  longHearing?: boolean;
  flags?: Flags;
  firstTimeOffender?: boolean;
  filed?: number;
  text?: string;
}

/**
 * Make one simulated case. The random numbers are drawn in EXACTLY the prototype's
 * order, so the same seed gives the same cases as the prototype.
 */
export function makeSimulatedCase(
  rng: Rng,
  extra: Rng,
  index: number,
  court: CourtId,
  firstTimeRate: number,
  o: CaseOverrides = {},
): CaseInput {
  const type = o.type ?? CASE_TYPES[Math.floor(rng.next() * CASE_TYPES.length)].id;
  const criminal = caseType(type).skill === "criminal";
  const name = o.name ?? `${FIRST[Math.floor(rng.next() * FIRST.length)]} ${LAST[Math.floor(rng.next() * LAST.length)]}`;
  // Custody: most criminal cases have a short custody, a few a very long one (r × r).
  const custodyDays = o.custodyDays ?? (criminal ? Math.floor(rng.next() * rng.next() * 700) : 0);
  const maxSentenceYears = o.maxSentenceYears ?? (criminal ? [3, 5, 7, 10][Math.floor(rng.next() * 4)] : 0);
  const ageMonths = o.ageMonths ?? Math.floor(rng.next() * rng.next() * 48);
  const longHearing = o.longHearing ?? rng.next() < 0.22;
  const flags: Flags = o.flags ?? {
    scst: rng.next() < 0.24,
    bpl: rng.next() < 0.35,
    woman: rng.next() < 0.3,
    child: type === "juv",
    senior: rng.next() < 0.08,
    disability: rng.next() < 0.04,
  };
  // Newer field, from its own random stream so the cases above don't change.
  const firstTimeOffender =
    o.firstTimeOffender ?? (criminal && custodyDays > 0 && firstTimeRate > 0 ? extra.next() < firstTimeRate : false);
  return {
    id: `DLSA/${COURTS[court].code}/26/${1400 + index}`,
    name,
    court,
    type,
    custodyDays,
    maxSentenceYears,
    firstTimeOffender,
    punishableByDeathOrLife: false, // simulated sentences are 3–10 years, so never life/death
    ageMonths,
    longHearing,
    flags,
    filed: o.filed ?? index,
    text: o.text ?? "",
  };
}

export interface DemoOptions {
  /** Plan with learned P50/P90 hearing times (default false: the planning table, so the pitch numbers stay put). */
  learnedDurations?: boolean;
  /** Keep 30 minutes between buildings (default true). */
  travelGap?: boolean;
  /** Random seed. Default: DEMO_SEEDS for this court (BBSR 2026, CTC 2027). */
  seed?: number;
  /** How many random cases in the morning list (before the featured case). Default 18. */
  morningCases?: number;
  /** Share of criminal custody cases that are first-time offenders. Default 0.35. */
  firstTimeRate?: number;
}

/** The morning demo list: 18 random cases + the featured undertrial, Sushila Nayak. */
export function createDemoDay(court: CourtId = "BBSR", opts: DemoOptions = {}): DayState {
  const seed = opts.seed ?? DEMO_SEEDS[court];
  const rng = new Rng(seed);
  const extra = new Rng(seed + 7919);
  const firstTimeRate = opts.firstTimeRate ?? 0.35;
  const n = opts.morningCases ?? 18;
  const inputs: CaseInput[] = [];
  for (let i = 0; i < n; i++) inputs.push(makeSimulatedCase(rng, extra, i, court, firstTimeRate));
  // The featured case from the pitch: 640 days in custody, max sentence 3 years → eligible now.
  inputs.push(
    makeSimulatedCase(rng, extra, n, court, firstTimeRate, {
      name: "Sushila Nayak",
      type: "undertrial",
      custodyDays: 640,
      maxSentenceYears: 3,
      ageMonths: 21,
      firstTimeOffender: false,
      flags: { scst: true, bpl: true, woman: false, child: false, senior: false, disability: false },
    }),
  );
  const day: DayState = {
    court,
    cases: inputs.map(makeCaseRecord),
    absent: [],
    scheduled: [],
    overflow: [],
    advocates: [],
    log: [],
    rng: rng.state,
    rngExtra: extra.state,
    firstTimeRate,
    nextIndex: n + 1,
    history: seedHistory(seed),
    useLearnedDurations: opts.learnedDurations ?? false,
    travelGap: opts.travelGap ?? true,
  };
  stampRegistration(day);
  return replanDay(day);
}

/**
 * Give simulated cases a registration date 1–21 days ago (for aid-delivery tracking).
 * Derived from the case number, so it never disturbs the random streams above.
 */
function stampRegistration(day: DayState) {
  for (const c of day.cases) {
    const k = Number(c.id.split("/").pop()) || 0;
    if (c.registeredDaysAgo === undefined) c.registeredDaysAgo = 1 + ((k * 7919 + 13) % 21);
    // A simulated (fake but fixed) Indian mobile number, so the litigant lookup can be demoed.
    if (!c.phone) c.phone = simulatedPhone(c.id);
  }
}

/** A made-up 10-digit mobile number derived from the case id (same id → same number). */
export function simulatedPhone(id: string): string {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return "9" + String(h % 1_000_000_000).padStart(9, "0");
}

/** "Simulate full day": keep adding simulated cases until there are `n`, then re-plan. */
export function simulateFullDay(day: DayState, n = 45, now = DAY_START): DayState {
  const rng = new Rng(day.rng);
  const extra = new Rng(day.rngExtra);
  const d = structuredClone(day);
  while (d.cases.length < n) {
    d.cases.push(makeCaseRecord(makeSimulatedCase(rng, extra, d.nextIndex, d.court, d.firstTimeRate)));
    d.nextIndex++;
  }
  d.rng = rng.state;
  d.rngExtra = extra.state;
  stampRegistration(d);
  const after = replanDay(d);
  after.log.unshift({
    seq: (after.log[0]?.seq ?? 0) + 1,
    kind: "simulate",
    at: now,
    what: `Simulated a full day: ${after.cases.length} cases planned across ${COURTS[d.court].rooms.length} courtrooms`,
    why: "Demo",
    changes: [],
  });
  return after;
}

/** A full 45-case day for a court and seed. */
export function fullDay(opts: DemoOptions & { court?: CourtId; n?: number } = {}): DayState {
  return simulateFullDay(createDemoDay(opts.court ?? "BBSR", opts), opts.n ?? 45);
}

/**
 * The exact story behind the pitch numbers: a full day, then the first hearing
 * overruns by 40 minutes, then the busiest advocate is marked absent.
 */
export function pitchScenario(opts: DemoOptions & { court?: CourtId } = {}): DayState {
  let day = fullDay(opts);
  const first = day.scheduled
    .filter((h) => day.cases.find((c) => c.id === h.caseId)?.status === "listed")
    .slice()
    .sort((a, b) => a.start - b.start)[0];
  if (first) day = overrun(day, first.caseId, 40);
  const busiest = busiestAdvocate(day);
  if (busiest) day = advocateAbsent(day, busiest);
  return day;
}
