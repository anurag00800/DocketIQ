// aid.ts — was legal aid actually delivered? Track each case through 4 steps:
//   registered → advocate assigned → first hearing → outcome (held / adjourned)
// and measure how long people wait for an advocate, overall and by group.

import type { CaseRecord, DayState } from "./types";

export interface AidGroupStats {
  group: string;
  cases: number;
  /** Average days from registration to having an advocate (null if none assigned yet). */
  avgDaysToAdvocate: number | null;
  held: number;
  adjourned: number;
}

export interface AidStats {
  registered: number;
  advocateAssigned: number;
  firstHearingToday: number;
  outcomes: number;
  held: number;
  adjourned: number;
  /** Adjourned hearings by reason, most common first. */
  adjournReasons: { reason: string; count: number }[];
  overall: AidGroupStats;
  byGroup: AidGroupStats[];
}

const GROUPS: [string, (c: CaseRecord) => boolean][] = [
  ["SC/ST", (c) => c.flags.scst],
  ["BPL", (c) => c.flags.bpl],
  ["Women", (c) => c.flags.woman],
  ["Children", (c) => c.flags.child || c.type === "juv"],
  ["Everyone else", (c) => !c.flags.scst && !c.flags.bpl && !c.flags.woman && !c.flags.child && c.type !== "juv"],
];

/**
 * Days from registration until an advocate is assigned.
 * Listed today → assigned today. Rolled over → assigned on the hearing day (N working days ahead).
 */
export function daysToAdvocate(day: DayState, c: CaseRecord): number | null {
  const ago = c.registeredDaysAgo ?? 0;
  if (day.scheduled.some((h) => h.caseId === c.id)) return ago;
  const o = day.overflow.find((x) => x.caseId === c.id);
  return o ? ago + o.workdaysAhead : null;
}

function statsFor(day: DayState, group: string, cases: CaseRecord[]): AidGroupStats {
  const waits = cases.map((c) => daysToAdvocate(day, c)).filter((x): x is number => x !== null);
  return {
    group,
    cases: cases.length,
    avgDaysToAdvocate: waits.length ? Math.round((waits.reduce((s, x) => s + x, 0) / waits.length) * 10) / 10 : null,
    held: cases.filter((c) => c.status === "held").length,
    adjourned: cases.filter((c) => c.status === "adjourned").length,
  };
}

export function aidStats(day: DayState): AidStats {
  const today = new Set(day.scheduled.map((h) => h.caseId));
  const reasons = new Map<string, number>();
  for (const c of day.cases) if (c.status === "adjourned") reasons.set(c.outcomeReason ?? "Not given", (reasons.get(c.outcomeReason ?? "Not given") ?? 0) + 1);
  return {
    registered: day.cases.length,
    advocateAssigned: day.cases.filter((c) => today.has(c.id)).length,
    firstHearingToday: day.cases.filter((c) => today.has(c.id)).length,
    outcomes: day.cases.filter((c) => c.status === "held" || c.status === "adjourned").length,
    held: day.cases.filter((c) => c.status === "held").length,
    adjourned: day.cases.filter((c) => c.status === "adjourned").length,
    adjournReasons: [...reasons.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    overall: statsFor(day, "All cases", day.cases),
    byGroup: GROUPS.map(([g, f]) => statsFor(day, g, day.cases.filter(f))),
  };
}
