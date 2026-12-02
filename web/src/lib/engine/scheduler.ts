// scheduler.ts — build today's cause list.
//
// The algorithm is "greedy": take cases one at a time, most important first, and give
// each one the best slot still free. It never goes back to move an earlier case. This
// is simple, fast, and every decision can be explained in one sentence.
//
// Steps:
//  1. Sort cases: pinned by the bench first, then urgency score (high to low),
//     then filing order (oldest first).
//  2. For each case, try EVERY courtroom with EVERY advocate who is present today.
//     For each pair, find the earliest time when BOTH are free for the hearing plus
//     the 5-minute buffer, without touching the lunch break and before 4:30 PM.
//     Skip advocates who would go over 330 minutes today.
//  3. Pick the best pair: an advocate with the right skill always beats one without.
//     Among equals, pick the earliest time, nudged towards less-busy advocates
//     (cost = start time + 0.08 × minutes the advocate is already booked).
//  4. If no skill-matched advocate is free, a high/medium case still gets the nearest
//     free advocate today; a LOW urgency case waits for a later day instead.
//  5. Cases that don't fit roll over to later working days: 8 per day, most urgent
//     first, never more than 30 working days ahead.
//
// Phase 3 additions:
//  • Hearing length comes from the duration model (learned P50 / P90) when one is given.
//  • TRAVEL GAP: if an advocate has a hearing in another building, there must be at least
//    30 minutes between the two hearings so they can walk across.

import {
  ADVOCATES,
  BUFFER,
  COURTS,
  DAY_END,
  DAY_START,
  LUNCH_END,
  LUNCH_START,
  MAX_ADVOCATE_MINUTES,
  OVERFLOW_MAX_DAYS,
  OVERFLOW_PER_DAY,
  TRAVEL_GAP,
  caseType,
  formatTime,
} from "./reference";
import { plannedMinutes } from "./duration";
import type { DurationModel } from "./duration";
import type { AdvocateLoad, CaseRecord, CourtId, Hearing, Overflow, PlanResult, Skill } from "./types";

/** A busy period: [start, end) in minutes. */
export type Interval = [number, number];

/**
 * Earliest start time at or after `start` for something lasting `dur` minutes that:
 *  - doesn't overlap any busy interval,
 *  - doesn't overlap lunch,
 *  - finishes by the end of the court day.
 * Returns null if there's no such time today.
 */
export function freeAt(busy: Interval[], start: number, dur: number): number | null {
  let t = start;
  for (let guard = 0; guard < 200; guard++) {
    // Would it run into lunch? Then start after lunch.
    if (t < LUNCH_END && t + dur > LUNCH_START) t = LUNCH_END;
    // Does it clash with something already booked? Then jump to the end of that booking.
    const hit = busy.find(([s, e]) => t < e && t + dur > s);
    if (!hit) return t + dur <= DAY_END ? t : null;
    t = hit[1];
  }
  return null;
}

export interface PlanOptions {
  /** Don't book anything before this minute (e.g. "now" during a re-plan). Default 10:30. */
  from?: number;
  /** Hearings that must stay exactly where they are (already happened / in progress). */
  fixed?: Hearing[];
  /** Advocates not available today. */
  absent?: string[];
  /** Learned hearing times. Without it, the planning table is used. */
  durations?: DurationModel | null;
  /** Minutes needed between buildings (default 30; 0 turns the rule off). */
  travelGap?: number;
}

interface RoomState {
  index: number;
  busy: Interval[];
}
interface AdvState extends AdvocateLoad {
  /** Booked periods, with the building each one is in. */
  busy: { s: number; e: number; building: string }[];
}

/**
 * The advocate's busy periods as seen from a room in `building`:
 * a hearing in ANOTHER building is widened by the travel gap on both sides.
 */
function advBusyFrom(adv: AdvState, building: string, gap: number): Interval[] {
  return adv.busy.map((b) =>
    b.building === building || gap <= 0 ? ([b.s, b.e] as Interval) : ([b.s - gap, b.e - BUFFER + gap] as Interval),
  );
}

export function plan(cases: CaseRecord[], court: CourtId, options: PlanOptions = {}): PlanResult {
  const from = options.from ?? DAY_START;
  const fixed = options.fixed ?? [];
  const absent = new Set(options.absent ?? []);
  const log: string[] = [];
  const rooms: (RoomState & { building: string })[] = COURTS[court].rooms.map((r, index) => ({
    index,
    building: r.building,
    busy: [],
  }));
  const durations = options.durations ?? null;
  const gap = options.travelGap ?? TRAVEL_GAP;
  const advs: AdvState[] = ADVOCATES[court]
    .filter((a) => !absent.has(a.name))
    .map((a) => ({ name: a.name, skills: a.skills, minutes: 0, hearings: 0, busy: [] }));

  // Fixed hearings block their room and advocate first.
  for (const h of fixed) {
    rooms[h.room].busy.push([h.start, h.end + BUFFER]);
    const a = advs.find((x) => x.name === h.advocate);
    if (a) {
      a.busy.push({ s: h.start, e: h.end + BUFFER, building: rooms[h.room].building });
      a.minutes += h.end - h.start;
      a.hearings++;
    }
  }

  // Step 1: the order in which cases choose their slot.
  const order = cases
    .slice()
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.triage.score - a.triage.score || a.filed - b.filed,
    );

  const scheduled: Hearing[] = [];
  const unplaced: CaseRecord[] = [];

  for (const c of order) {
    const skill: Skill = caseType(c.type).skill;
    const dur = plannedMinutes(c, durations);
    const need = dur + BUFFER;
    let best: { cost: number; t: number; room: (typeof rooms)[number]; adv: AdvState; match: boolean } | null = null;

    // Step 2: try every room × every advocate.
    for (const room of rooms) {
      for (const adv of advs) {
        const match = adv.skills.includes(skill);
        if (adv.minutes + dur > MAX_ADVOCATE_MINUTES) continue; // would exceed the daily cap
        const advBusy = advBusyFrom(adv, room.building, gap); // includes the travel gap

        // Find a time when the room AND the advocate are both free.
        // Look for the room's first free time, then check the advocate at that time;
        // if the advocate is busy, try again from the advocate's free time, and so on.
        let t: number | null = from;
        for (let g = 0; g < 60; g++) {
          const tr = freeAt(room.busy, t as number, need);
          if (tr === null) { t = null; break; }
          const ta = freeAt(advBusy, tr, need);
          if (ta === null) { t = null; break; }
          if (ta === tr) { t = tr; break; } // both free at the same moment
          t = ta;
        }
        if (t === null) continue;

        // Step 3: compare with the best so far. Skill match always wins.
        const cost = t + adv.minutes * 0.08;
        if (match) {
          if (!best || !best.match || cost < best.cost) best = { cost, t, room, adv, match };
        } else if (!best || (!best.match && cost < best.cost)) {
          best = { cost, t, room, adv, match };
        }
      }
    }

    // Step 4: book it, unless the only option is an unmatched advocate for a low-urgency case.
    if (best && (best.match || c.triage.level !== "low")) {
      best.room.busy.push([best.t, best.t + need]);
      best.adv.busy.push({ s: best.t, e: best.t + need, building: best.room.building });
      best.adv.minutes += dur;
      best.adv.hearings++;
      scheduled.push({
        caseId: c.id,
        room: best.room.index,
        start: best.t,
        end: best.t + dur,
        advocate: best.adv.name,
        skillMatch: best.match,
      });
      log.push(
        `${c.id} (score ${c.triage.score}) → ${COURTS[court].rooms[best.room.index].name}, ` +
          `${formatTime(best.t)}, ${best.adv.name}` +
          (best.match ? " (skill match)" : " (nearest free advocate: no skill-matched advocate was free)"),
      );
    } else {
      unplaced.push(c);
      log.push(
        `${c.id} (score ${c.triage.score}) does not fit today` +
          (best ? " (only an advocate without the right skill was free)" : ""),
      );
    }
  }

  // Step 5: roll over what didn't fit, most urgent first, 8 per working day.
  const overflow: Overflow[] = unplaced
    .slice()
    .sort((a, b) => b.triage.score - a.triage.score)
    .map((c, i) => ({
      caseId: c.id,
      workdaysAhead: Math.min(OVERFLOW_MAX_DAYS, 1 + Math.floor(i / OVERFLOW_PER_DAY)),
    }));
  for (const o of overflow) log.push(`${o.caseId} rolled over ${o.workdaysAhead} working day(s)`);

  return {
    scheduled: fixed.concat(scheduled),
    overflow,
    advocates: advs.map(({ name, skills, minutes, hearings }) => ({ name, skills, minutes, hearings })),
    log,
  };
}
