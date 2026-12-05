// replan.ts — change the day when something happens, and log every change.
//
// Golden rules for every re-plan:
//  • Hearings that already happened (held / adjourned) never move.
//  • Hearings that started before "now" never move.
//  • Everything else is planned again by the same scheduler, from "now" onwards.
//  • Every case whose slot changed is written in the change log: what, from → to, why.
//
// All functions here return a NEW day and leave the old one untouched, which makes
// "before vs after" comparisons and undo easy.

import { ADVOCATES, BUFFER, COURTS, DAY_END, DAY_START, LUNCH_END, LUNCH_START, MAX_ADVOCATE_MINUTES, TRAVEL_GAP, caseType, formatTime } from "./reference";
import { freeAt, plan } from "./scheduler";
import type { Interval } from "./scheduler";
import { triage } from "./triage";
import { buildDurationModel, plannedMinutes } from "./duration";
import type { DurationModel } from "./duration";
import type {
  CaseInput,
  CaseRecord,
  ChangeKind,
  ChangeLogEntry,
  DayState,
  Hearing,
  Slot,
  SlotChange,
} from "./types";

/** Turn intake data into a stored case (adds triage, status, etc.). */
export function makeCaseRecord(input: CaseInput): CaseRecord {
  return { ...input, status: "listed", pinned: false, extraMinutes: 0, triage: triage(input) };
}

const clone = <T>(x: T): T => structuredClone(x);

/** The duration model the day plans with (null = planning table). */
export function modelOf(day: DayState): DurationModel | null {
  return day.useLearnedDurations ? buildDurationModel(day.history) : null;
}

/** Minutes a case is planned for on this day (learned or table, plus overrun). */
export function minutesFor(day: DayState, c: CaseRecord): number {
  return plannedMinutes(c, modelOf(day));
}

/** Where each case sits right now (today's slot, a later day, or nowhere). */
export function slotsOf(day: DayState): Map<string, Slot> {
  const m = new Map<string, Slot>();
  for (const h of day.scheduled) m.set(h.caseId, { kind: "today", room: h.room, start: h.start, advocate: h.advocate });
  for (const o of day.overflow) m.set(o.caseId, { kind: "later", workdaysAhead: o.workdaysAhead });
  return m;
}

const sameSlot = (a: Slot | null, b: Slot | null): boolean => {
  if (!a || !b) return a === b;
  if (a.kind === "today" && b.kind === "today")
    return a.room === b.room && a.start === b.start && a.advocate === b.advocate;
  if (a.kind === "later" && b.kind === "later") return a.workdaysAhead === b.workdaysAhead;
  return false;
};

/** Every case whose slot is different between two versions of the day. */
export function diffDays(before: DayState, after: DayState): SlotChange[] {
  const b = slotsOf(before);
  const a = slotsOf(after);
  const changes: SlotChange[] = [];
  for (const c of after.cases) {
    const from = b.get(c.id) ?? null;
    const to = a.get(c.id) ?? null;
    if (!sameSlot(from, to)) changes.push({ caseId: c.id, from, to });
  }
  return changes;
}

/** Summary counts for a set of changes. */
export function summarise(changes: SlotChange[]) {
  let retimed = 0;
  let reassigned = 0;
  let rolledOver = 0;
  for (const ch of changes) {
    if (ch.from?.kind === "today" && ch.to?.kind === "today") {
      if (ch.from.start !== ch.to.start || ch.from.room !== ch.to.room) retimed++;
      if (ch.from.advocate !== ch.to.advocate) reassigned++;
    }
    if (ch.from?.kind === "today" && ch.to?.kind === "later") rolledOver++;
  }
  return { retimed, reassigned, rolledOver };
}

function pushLog(
  day: DayState,
  before: DayState,
  kind: ChangeKind,
  at: number,
  what: string,
  why: string,
): ChangeLogEntry {
  const entry: ChangeLogEntry = {
    seq: (day.log[0]?.seq ?? 0) + 1,
    kind,
    at,
    what,
    why,
    changes: diffDays(before, day),
  };
  day.log.unshift(entry); // newest first
  return entry;
}

/**
 * Plan the day again. Keeps: held/adjourned hearings, plus any `fixed` hearings given.
 * Plans every other listed case from `from` onwards.
 */
export function replanDay(day: DayState, opts: { from?: number; fixed?: Hearing[] } = {}): DayState {
  const d = clone(day);
  const model = modelOf(d);
  const done = new Set(d.cases.filter((c) => c.status !== "listed").map((c) => c.id));
  const keep: Hearing[] = [];
  const kept = new Set<string>();
  for (const h of d.scheduled) {
    if (done.has(h.caseId) && !kept.has(h.caseId)) {
      keep.push(h);
      kept.add(h.caseId);
    }
  }
  // A slot set by the judge/registrar ("Move") stays, unless its advocate is now absent.
  for (const c of d.cases) {
    if (c.status !== "listed" || !c.manualSlot || kept.has(c.id)) continue;
    if (d.absent.includes(c.manualSlot.advocate)) {
      c.manualSlot = null;
      continue;
    }
    const { room, start, advocate } = c.manualSlot;
    const adv = ADVOCATES[d.court].find((a) => a.name === advocate);
    keep.push({
      caseId: c.id,
      room,
      start,
      end: start + plannedMinutes(c, model),
      advocate,
      skillMatch: !!adv && adv.skills.includes(caseType(c.type).skill),
    });
    kept.add(c.id);
  }
  for (const h of opts.fixed ?? []) {
    if (!kept.has(h.caseId)) {
      keep.push(h);
      kept.add(h.caseId);
    }
  }
  const toPlan = d.cases.filter((c) => c.status === "listed" && !kept.has(c.id));
  const p = plan(toPlan, d.court, {
    from: opts.from,
    fixed: keep,
    absent: d.absent,
    durations: model,
    travelGap: d.travelGap ? TRAVEL_GAP : 0,
  });
  d.scheduled = p.scheduled;
  d.overflow = p.overflow;
  d.advocates = p.advocates;
  return d;
}

/** Listed hearings that had started before `now` (they stay where they are). */
const startedBefore = (day: DayState, now: number) =>
  day.scheduled.filter((h) => h.start < now && day.cases.find((c) => c.id === h.caseId)?.status === "listed");

/** Add a new case and re-plan everything that hasn't started yet. */
export function registerCase(day: DayState, input: CaseInput, now = DAY_START): DayState {
  const withCase = clone(day);
  withCase.cases.push(makeCaseRecord(input));
  withCase.nextIndex++;
  const after = replanDay(withCase, { from: now, fixed: startedBefore(withCase, now) });
  const h = after.scheduled.find((x) => x.caseId === input.id);
  const o = after.overflow.find((x) => x.caseId === input.id);
  const rec = after.cases.find((c) => c.id === input.id)!;
  const where = h
    ? `${formatTime(h.start)}, ${COURTS[day.court].rooms[h.room].name}, ${h.advocate}`
    : `rolled over ${o?.workdaysAhead ?? 1} working day(s)`;
  const s = summarise(diffDays(day, after).filter((c) => c.caseId !== input.id));
  pushLog(after, day, "register", now,
    `${input.id} registered (score ${rec.triage.score}) → ${where}; ${s.retimed} hearings re-timed`,
    "New registration");
  return after;
}

/**
 * A hearing ran longer than planned.
 * The hearing keeps its start time and gets longer; hearings that started before
 * `now` stay put; everything else is re-planned from `now`.
 * `now` defaults to the hearing's own start (the moment we learn it will run long).
 */
export function overrun(day: DayState, caseId: string, extraMinutes = 40, now?: number): DayState {
  const h = day.scheduled.find((x) => x.caseId === caseId);
  if (!h) throw new Error(`${caseId} has no hearing today`);
  const at = Math.max(now ?? h.start, h.start);
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId)!;
  c.extraMinutes += extraMinutes;
  const newEnd = h.start + minutesFor(d, c);
  const fixed = d.scheduled
    .filter((x) => x.caseId === caseId || (x.start < at && d.cases.find((k) => k.id === x.caseId)?.status === "listed"))
    .map((x) => (x.caseId === caseId ? { ...x, end: newEnd } : x));
  const after = replanDay(d, { from: at, fixed });
  const s = summarise(diffDays(day, after));
  pushLog(after, day, "overrun", at,
    `${caseId} (${caseType(c.type).name}) in ${COURTS[day.court].rooms[h.room].name} overran by ${extraMinutes} min → ` +
      `${s.retimed} hearings re-timed, ${after.overflow.length} rolled to later dates`,
    "Hearing overran");
  return after;
}

/** An advocate can't come today. Their hearings (not yet started) get new advocates/times. */
export function advocateAbsent(day: DayState, name: string, now = DAY_START): DayState {
  if (day.absent.includes(name)) return day;
  const d = clone(day);
  d.absent.push(name);
  const after = replanDay(d, { from: now, fixed: startedBefore(d, now) });
  const s = summarise(diffDays(day, after));
  pushLog(after, day, "absent", now,
    `Advocate ${name} marked absent → ${s.reassigned} cases re-assigned, ${s.retimed} re-timed, ` +
      `${after.overflow.length} rolled to later dates`,
    "Advocate absent");
  return after;
}

/** The present advocate with the most hearings today (used by the demo button). */
export function busiestAdvocate(day: DayState): string | null {
  const present = day.advocates.filter((a) => !day.absent.includes(a.name));
  const sorted = present.slice().sort((a, b) => b.hearings - a.hearings);
  return sorted[0]?.name ?? null;
}

/**
 * Record what happened at a hearing. The hearing stays fixed from now on.
 * For a HELD hearing, the real minutes are saved and added to the history, so the
 * duration model learns from it.
 */
export function recordOutcome(
  day: DayState,
  caseId: string,
  outcome: "held" | "adjourned",
  reason = "",
  now = DAY_START,
  actualMinutes?: number,
): DayState {
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId);
  if (!c) throw new Error(`Unknown case ${caseId}`);
  c.status = outcome;
  if (outcome === "adjourned") c.outcomeReason = reason || undefined;
  let extra = "";
  if (outcome === "held" && actualMinutes !== undefined && actualMinutes > 0) {
    const planned = minutesFor(day, c);
    c.actualMinutes = Math.round(actualMinutes);
    c.plannedAtOutcome = planned;
    d.history.push({ type: c.type, long: c.longHearing, minutes: c.actualMinutes, source: "recorded" });
    extra = `: took ${c.actualMinutes} min (planned ${planned})`;
  }
  pushLog(d, day, "outcome", now, `${caseId} marked ${outcome}${reason ? ` (${reason})` : ""}${extra}`, "Outcome recorded");
  return d;
}

// ---------- judge / registrar overrides ----------

/** "Pin to top": the case is planned before every other case. A reason is required. */
export function pinCase(day: DayState, caseId: string, reason: string, who = "Presiding judge", now = DAY_START): DayState {
  if (!reason.trim()) throw new Error("A reason is required for every override.");
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId);
  if (!c) throw new Error(`Unknown case ${caseId}`);
  if (c.status !== "listed") throw new Error("This hearing already has an outcome.");
  c.pinned = true;
  c.manualSlot = null;
  const after = replanDay(d, { from: now, fixed: startedBefore(d, now).filter((h) => h.caseId !== caseId) });
  const s = summarise(diffDays(day, after).filter((x) => x.caseId !== caseId));
  const e = pushLog(after, day, "override", now, `${caseId} (${c.name}) pinned to the top by ${who}; ${s.retimed} hearings re-timed`, reason.trim());
  e.who = who;
  return after;
}

/**
 * "Move": put a hearing in a chosen room at a chosen time. A reason is required.
 * The move is refused (with a plain-English message) if it would cross lunch, run past
 * 4:30 PM, overlap another hearing in that room, or leave no advocate free.
 * The current advocate is kept if free; otherwise the best free advocate (skill first).
 */
export function moveHearing(
  day: DayState,
  caseId: string,
  room: number,
  start: number,
  reason: string,
  who = "Registrar",
  now = DAY_START,
): DayState {
  if (!reason.trim()) throw new Error("A reason is required for every override.");
  const c0 = day.cases.find((x) => x.id === caseId);
  if (!c0) throw new Error(`Unknown case ${caseId}`);
  if (c0.status !== "listed") throw new Error("This hearing already has an outcome and cannot be moved.");
  const dur = minutesFor(day, c0);
  const need = dur + BUFFER;
  const earliest = Math.max(now, DAY_START);
  if (start < earliest) throw new Error(`Choose a time at or after ${formatTime(earliest)}.`);
  if (start + need > DAY_END) throw new Error("That would run past 4:30 PM.");
  if (start < LUNCH_END && start + need > LUNCH_START) throw new Error("That would run into the lunch break (1:30–2:00 PM).");

  // Everything else keeps its slot while we check the target.
  const others = day.scheduled.filter((h) => h.caseId !== caseId);
  const roomBusy: Interval[] = others.filter((h) => h.room === room).map((h) => [h.start, h.end + BUFFER]);
  if (freeAt(roomBusy, start, need) !== start) {
    throw new Error(`${COURTS[day.court].rooms[room].name} is busy at ${formatTime(start)}.`);
  }

  const skill = caseType(c0.type).skill;
  const building = COURTS[day.court].rooms[room].building;
  const gap = day.travelGap ? TRAVEL_GAP : 0;
  const advFree = (name: string) => {
    const busy: Interval[] = others
      .filter((h) => h.advocate === name)
      .map((h) =>
        COURTS[day.court].rooms[h.room].building === building || gap === 0
          ? ([h.start, h.end + BUFFER] as Interval)
          : ([h.start - gap, h.end + gap] as Interval),
      );
    return freeAt(busy, start, need) === start;
  };
  const current = day.scheduled.find((h) => h.caseId === caseId)?.advocate;
  const present = ADVOCATES[day.court].filter((a) => !day.absent.includes(a.name));
  const candidates = [
    ...present.filter((a) => a.name === current && a.skills.includes(skill)),
    ...present.filter((a) => a.skills.includes(skill)),
    ...present,
  ];
  const adv = candidates.find((a) => advFree(a.name));
  if (!adv) throw new Error(`No advocate is free at ${formatTime(start)}.`);

  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId)!;
  c.manualSlot = { room, start, advocate: adv.name };
  const after = replanDay(d, { from: now, fixed: startedBefore(d, now).filter((h) => h.caseId !== caseId) });
  const s = summarise(diffDays(day, after).filter((x) => x.caseId !== caseId));
  const e = pushLog(
    after,
    day,
    "override",
    now,
    `${caseId} (${c.name}) moved to ${COURTS[day.court].rooms[room].name}, ${formatTime(start)} with ${adv.name} by ${who}; ${s.retimed} other hearings re-timed`,
    reason.trim(),
  );
  e.who = who;
  return after;
}

/** Add several cases at once (CSV import) and re-plan once. */
export function registerMany(day: DayState, inputs: CaseInput[], now = DAY_START, source = "CSV import"): DayState {
  if (!inputs.length) return day;
  const withCases = clone(day);
  for (const input of inputs) {
    withCases.cases.push(makeCaseRecord(input));
    withCases.nextIndex++;
  }
  const after = replanDay(withCases, { from: now, fixed: startedBefore(withCases, now) });
  const listed = inputs.filter((i) => after.scheduled.some((h) => h.caseId === i.id)).length;
  pushLog(after, day, "register", now, `${inputs.length} cases imported: ${listed} listed today, ${inputs.length - listed} rolled to later dates`, source);
  return after;
}

// ---------- party absent / arrived (the court's "passover") ----------
//
// Real courts: if a party isn't there when the case is called, the judge says "pass over" and moves on.
// DocketIQ:
//  • Party absent → the slot is freed. Nobody else moves (everyone else was given a time).
//  • Party arrived → 1) the earliest free gap today with a free room and advocate (skill-matched first),
//    without moving anyone; 2) no gap and the score is 55+ (custody etc.) → put back by urgency,
//    later hearings shift a little (logged); 3) otherwise → next working day, priority kept.

/** A late-arriving party with this score or more (e.g. someone in custody) goes back by urgency if there is no free slot. */
export const ARRIVAL_URGENT_AT = 55;

/** Re-count each advocate's booked minutes after a slot is added or removed directly. */
function recount(d: DayState): void {
  d.advocates = plan([], d.court, { fixed: d.scheduled, absent: d.absent, travelGap: d.travelGap ? TRAVEL_GAP : 0 }).advocates;
}

/** The earliest free slot for this case from `now`, without moving any other hearing. */
export function findFreeGap(day: DayState, caseId: string, now = DAY_START): Hearing | null {
  const c = day.cases.find((x) => x.id === caseId);
  if (!c) return null;
  const dur = minutesFor(day, c);
  const need = dur + BUFFER;
  const skill = caseType(c.type).skill;
  const others = day.scheduled.filter((h) => h.caseId !== caseId);
  const gap = day.travelGap ? TRAVEL_GAP : 0;
  const present = ADVOCATES[day.court].filter((a) => !day.absent.includes(a.name));
  const booked = (name: string) => others.filter((h) => h.advocate === name).reduce((m, h) => m + (h.end - h.start), 0);
  const earliest = Math.ceil(Math.max(now, DAY_START) / 5) * 5;
  // Skill-matched advocates first (even if a little later); only then anyone free.
  for (const skilledOnly of [true, false]) {
    for (let t = earliest; t + need <= DAY_END; t += 5) {
      if (t < LUNCH_END && t + need > LUNCH_START) continue;
      for (let room = 0; room < COURTS[day.court].rooms.length; room++) {
        const roomBusy: Interval[] = others.filter((h) => h.room === room).map((h) => [h.start, h.end + BUFFER]);
        if (freeAt(roomBusy, t, need) !== t) continue;
        const building = COURTS[day.court].rooms[room].building;
        for (const a of present) {
          if (skilledOnly && !a.skills.includes(skill)) continue;
          if (booked(a.name) + dur > MAX_ADVOCATE_MINUTES) continue;
          const busy: Interval[] = others
            .filter((h) => h.advocate === a.name)
            .map((h) =>
              COURTS[day.court].rooms[h.room].building === building || gap === 0
                ? ([h.start, h.end + BUFFER] as Interval)
                : ([h.start - gap, h.end + gap] as Interval),
            );
          if (freeAt(busy, t, need) === t) {
            return { caseId, room, start: t, end: t + dur, advocate: a.name, skillMatch: a.skills.includes(skill) };
          }
        }
      }
    }
  }
  return null;
}

/** The party wasn't present when the case was called: free the slot. Nobody else moves. */
export function partyAbsent(day: DayState, caseId: string, now = DAY_START): DayState {
  const c0 = day.cases.find((x) => x.id === caseId);
  if (!c0) throw new Error(`Unknown case ${caseId}`);
  if (c0.status !== "listed") throw new Error("This hearing already has an outcome.");
  if (!day.scheduled.some((h) => h.caseId === caseId)) throw new Error("This case is not listed for today.");
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId)!;
  c.status = "absent";
  c.absentAt = now;
  c.manualSlot = null;
  d.scheduled = d.scheduled.filter((h) => h.caseId !== caseId);
  recount(d);
  pushLog(d, day, "party", now,
    `${caseId} (${c.name}): party absent when called at ${formatTime(now)} → slot freed, no other hearing moved`,
    "Party absent (passed over)");
  return d;
}

/** The absent party has arrived. Free gap first; else score 55+ by urgency; else next working day. */
export function partyArrived(day: DayState, caseId: string, now = DAY_START): DayState {
  const c0 = day.cases.find((x) => x.id === caseId);
  if (!c0) throw new Error(`Unknown case ${caseId}`);
  if (c0.status !== "absent") throw new Error("This party was not marked absent.");
  if (c0.absentAt !== undefined && now < c0.absentAt) {
    throw new Error(`The arrival time can't be before the case was called (${formatTime(c0.absentAt)}).`);
  }
  if (now >= DAY_END) throw new Error("Court has closed for the day (4:30 PM). Adjourn the case instead.");
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId)!;
  c.status = "listed";
  c.absentAt = undefined;

  // 1. A free gap today: nobody else moves.
  const h = findFreeGap(d, caseId, now);
  if (h) {
    c.manualSlot = { room: h.room, start: h.start, advocate: h.advocate };
    d.scheduled = [...d.scheduled, h];
    d.overflow = d.overflow.filter((o) => o.caseId !== caseId);
    recount(d);
    pushLog(d, day, "party", now,
      `${caseId} (${c.name}): party arrived → free gap at ${formatTime(h.start)}, ${COURTS[day.court].rooms[h.room].name}, ${h.advocate}${h.skillMatch ? "" : " (nearest free advocate)"}; no other hearing moved`,
      "Party arrived late");
    return d;
  }

  // 2. No gap, but urgent (e.g. someone in custody): put it back by urgency.
  if (c.triage.score >= ARRIVAL_URGENT_AT) {
    const after = replanDay(d, { from: now, fixed: startedBefore(d, now) });
    const placed = after.scheduled.find((x) => x.caseId === caseId);
    const s = summarise(diffDays(day, after).filter((x) => x.caseId !== caseId));
    pushLog(after, day, "party", now,
      `${caseId} (${c.name}): party arrived, no free gap; urgent (score ${c.triage.score}) so put back by urgency → ` +
        (placed ? `${formatTime(placed.start)}, ${COURTS[day.court].rooms[placed.room].name}` : "next working day") +
        `; ${s.retimed} other hearings re-timed`,
      "Party arrived late (urgent case keeps its turn)");
    return after;
  }

  // 3. No gap, not urgent: next working day, priority kept.
  d.overflow = [{ caseId, workdaysAhead: 1 }, ...d.overflow.filter((o) => o.caseId !== caseId)];
  pushLog(d, day, "party", now,
    `${caseId} (${c.name}): party arrived, no free gap today → next working day (score ${c.triage.score} kept)`,
    "Party arrived late");
  return d;
}
