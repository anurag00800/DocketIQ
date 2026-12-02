// metrics.ts — measure a cause list, so manual and DocketIQ can be compared fairly.
// Every number here is COMPUTED from the lists. Nothing is typed in by hand.

import { BUFFER, COURTS, DAY_END, DAY_START, LUNCH_END, LUNCH_START, NOON, TRAVEL_GAP } from "./reference";
import { manualList } from "./manual";
import { modelOf } from "./replan";
import type { CourtId } from "./types";
import type { CaseRecord, DayState, Hearing } from "./types";

export interface GroupWait {
  group: string;
  /** Hearings listed today for this group. */
  count: number;
  /** Average minutes from 10:30 AM to the hearing (null if no hearings). */
  avgWaitMin: number | null;
}

export interface ListMetrics {
  listedToday: number;
  urgentListed: number;
  /** Average working hours a HIGH-urgency case waits from 10:30 AM until it's heard. */
  urgentWaitHours: number;
  /** Pairs of hearings where the same advocate is booked in two places at once. */
  doubleBookings: number;
  /** Times an advocate has back-to-back hearings in different buildings with less than 30 minutes to walk. */
  travelConflicts: number;
  /** % of today's hearings where the advocate has the right skill. */
  skillMatchPct: number;
  /** Minutes courtrooms stand empty between 10:30 and 12:00 on the day (all rooms added). */
  idleMorningMinutes: number;
  /** Minutes hearings run past 4:30 PM on the day (all rooms added). */
  afternoonOverrunMinutes: number;
  /** Hearings that would still be running after 4:30 PM. */
  hearingsPastClose: number;
  rolledOver: number;
  urgentRolledOver: number;
  waitByGroup: GroupWait[];
}

export interface Comparison {
  cases: number;
  manual: ListMetrics;
  docketiq: ListMetrics;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

/** Count pairs of hearings with the same advocate that overlap in time. */
export function countDoubleBookings(hearings: Hearing[]): number {
  const byAdv = new Map<string, Hearing[]>();
  for (const h of hearings) byAdv.set(h.advocate, [...(byAdv.get(h.advocate) ?? []), h]);
  let n = 0;
  for (const list of byAdv.values()) {
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (list[i].start < list[j].end && list[j].start < list[i].end) n++;
  }
  return n;
}

/** Back-to-back hearings of one advocate in different buildings, less than 30 minutes apart. */
export function countTravelConflicts(hearings: Hearing[], court: CourtId): number {
  const building = (room: number) => COURTS[court].rooms[room]?.building;
  const byAdv = new Map<string, Hearing[]>();
  for (const h of hearings) byAdv.set(h.advocate, [...(byAdv.get(h.advocate) ?? []), h]);
  let n = 0;
  for (const list of byAdv.values()) {
    const sorted = list.slice().sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1];
      const b = sorted[i];
      if (building(a.room) !== building(b.room) && b.start - a.end < TRAVEL_GAP) n++;
    }
  }
  return n;
}

/**
 * "Run" a list through the day the way it would really happen:
 * hearings are taken in listed order, and a hearing can only start when BOTH its
 * room and its advocate are free (an advocate can't be in two rooms at once).
 * If that pushes a hearing into lunch, it waits until after lunch.
 * Returns the actual start/end of each hearing.
 */
export function runTheDay(list: Hearing[], buffer: number): Hearing[] {
  const roomFree = new Map<number, number>();
  const advFree = new Map<string, number>();
  const ordered = list.slice().sort((a, b) => a.start - b.start || a.room - b.room);
  return ordered.map((h) => {
    const dur = h.end - h.start;
    let s = Math.max(h.start, roomFree.get(h.room) ?? DAY_START, advFree.get(h.advocate) ?? DAY_START);
    if (s < LUNCH_END && s + dur > LUNCH_START) s = LUNCH_END;
    const e = s + dur;
    roomFree.set(h.room, e + buffer);
    advFree.set(h.advocate, e + buffer);
    return { ...h, start: s, end: e };
  });
}

/** Minutes between 10:30 and 12:00 when a room has nothing running, added over rooms. */
function idleMorning(actual: Hearing[], rooms: number, buffer: number): number {
  let idle = 0;
  for (let r = 0; r < rooms; r++) {
    const busy = actual.filter((h) => h.room === r).map((h) => [h.start, h.end + buffer] as const);
    for (let m = DAY_START; m < NOON; m++) if (!busy.some(([s, e]) => m >= s && m < e)) idle++;
  }
  return idle;
}

const GROUPS: [string, (c: CaseRecord) => boolean][] = [
  ["SC/ST", (c) => c.flags.scst],
  ["BPL", (c) => c.flags.bpl],
  ["Women", (c) => c.flags.woman],
  ["Children", (c) => c.flags.child || c.type === "juv"],
  ["Everyone else", (c) => !c.flags.scst && !c.flags.bpl && !c.flags.woman && !c.flags.child && c.type !== "juv"],
];

export function measure(
  cases: CaseRecord[],
  planned: Hearing[],
  overflowIds: string[],
  rooms: number,
  buffer: number,
  court: CourtId = "BBSR",
): ListMetrics {
  const byId = new Map(cases.map((c) => [c.id, c]));
  const level = (h: { caseId: string }) => byId.get(h.caseId)?.triage.level;
  const urgent = planned.filter((h) => level(h) === "high");
  const actual = runTheDay(planned, buffer);
  return {
    listedToday: planned.length,
    urgentListed: urgent.length,
    urgentWaitHours: avg(urgent.map((h) => h.start - DAY_START)) / 60,
    doubleBookings: countDoubleBookings(planned),
    travelConflicts: countTravelConflicts(planned, court),
    skillMatchPct: planned.length ? (planned.filter((h) => h.skillMatch).length / planned.length) * 100 : 0,
    idleMorningMinutes: idleMorning(actual, rooms, buffer),
    afternoonOverrunMinutes: actual.reduce((s, h) => s + Math.max(0, h.end - Math.max(h.start, DAY_END)), 0),
    hearingsPastClose: actual.filter((h) => h.end > DAY_END).length,
    rolledOver: overflowIds.length,
    urgentRolledOver: overflowIds.filter((id) => byId.get(id)?.triage.level === "high").length,
    waitByGroup: GROUPS.map(([group, inGroup]) => {
      const waits = planned.filter((h) => inGroup(byId.get(h.caseId)!)).map((h) => h.start - DAY_START);
      return { group, count: waits.length, avgWaitMin: waits.length ? Math.round(avg(waits)) : null };
    }),
  };
}

/** Manual list vs DocketIQ on exactly the same cases. */
export function compare(day: DayState): Comparison {
  const rooms = new Set(day.scheduled.map((h) => h.room)).size || 3;
  const manual = manualList(day.cases, day.court, modelOf(day));
  return {
    cases: day.cases.length,
    manual: measure(day.cases, manual.scheduled, manual.overflow, Math.max(rooms, 3), 0, day.court),
    docketiq: measure(day.cases, day.scheduled, day.overflow.map((o) => o.caseId), Math.max(rooms, 3), BUFFER, day.court),
  };
}
