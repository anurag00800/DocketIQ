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

import { COURTS, DAY_START, caseType, formatTime } from "./reference";
import { plan } from "./scheduler";
import { plannedMinutes, triage } from "./triage";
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
  const done = new Set(d.cases.filter((c) => c.status !== "listed").map((c) => c.id));
  const keep: Hearing[] = [];
  const kept = new Set<string>();
  for (const h of d.scheduled) {
    if (done.has(h.caseId) && !kept.has(h.caseId)) {
      keep.push(h);
      kept.add(h.caseId);
    }
  }
  for (const h of opts.fixed ?? []) {
    if (!kept.has(h.caseId)) {
      keep.push(h);
      kept.add(h.caseId);
    }
  }
  const toPlan = d.cases.filter((c) => c.status === "listed" && !kept.has(c.id));
  const p = plan(toPlan, d.court, { from: opts.from, fixed: keep, absent: d.absent });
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
  const newEnd = h.start + plannedMinutes(c);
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

/** Record what happened at a hearing. The hearing stays fixed from now on. */
export function recordOutcome(
  day: DayState,
  caseId: string,
  outcome: "held" | "adjourned",
  reason = "",
  now = DAY_START,
): DayState {
  const d = clone(day);
  const c = d.cases.find((x) => x.id === caseId);
  if (!c) throw new Error(`Unknown case ${caseId}`);
  c.status = outcome;
  pushLog(d, day, "outcome", now,
    `${caseId} marked ${outcome}${reason ? ` (${reason})` : ""}`,
    "Outcome recorded");
  return d;
}
