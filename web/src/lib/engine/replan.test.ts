import { describe, expect, it } from "vitest";
import {
  BUFFER,
  advocateAbsent,
  busiestAdvocate,
  countDoubleBookings,
  fullDay,
  overrun,
  recordOutcome,
  registerCase,
} from "./index";
import type { DayState } from "./index";

const byStart = (d: DayState) => d.scheduled.slice().sort((a, b) => a.start - b.start || a.room - b.room);
const hearing = (d: DayState, id: string) => d.scheduled.find((h) => h.caseId === id);

describe("re-plan: hearing overran", () => {
  const before = fullDay();
  // Pick a hearing in the late morning so some hearings have already started.
  const target = byStart(before).find((h) => h.start >= 690)!;
  const now = target.start;
  const after = overrun(before, target.caseId, 40, now);

  it("the overrunning hearing keeps its start and gets 40 minutes longer", () => {
    const h = hearing(after, target.caseId)!;
    expect(h.start).toBe(target.start);
    expect(h.end - h.start).toBe(target.end - target.start + 40);
  });
  it("hearings that started before now don't move", () => {
    for (const h of before.scheduled.filter((x) => x.start < now)) expect(hearing(after, h.caseId)).toEqual(h);
  });
  it("nothing else is booked before now, and there are still no clashes", () => {
    const moved = after.scheduled.filter((h) => !before.scheduled.some((b) => b.start < now && b.caseId === h.caseId));
    for (const h of moved) if (h.caseId !== target.caseId) expect(h.start).toBeGreaterThanOrEqual(now);
    expect(countDoubleBookings(after.scheduled)).toBe(0);
    const room = after.scheduled.filter((h) => h.room === target.room && h.caseId !== target.caseId);
    const t = hearing(after, target.caseId)!;
    for (const h of room) expect(h.start < t.end + BUFFER && t.start < h.end + BUFFER).toBe(false);
  });
  it("logs the change with from → to for every moved case", () => {
    const entry = after.log[0];
    expect(entry.kind).toBe("overrun");
    expect(entry.why).toBe("Hearing overran");
    expect(entry.what).toContain("overran by 40 min");
    expect(entry.changes.length).toBeGreaterThan(0);
    for (const ch of entry.changes) expect(ch.from ?? ch.to).not.toBeNull();
  });
  it("leaves the original day untouched", () => {
    expect(hearing(before, target.caseId)).toEqual(target);
  });
});

describe("re-plan: advocate absent", () => {
  const before = fullDay();
  const name = busiestAdvocate(before)!;

  it("from 10:30: the absent advocate has no hearings left and nothing clashes", () => {
    const after = advocateAbsent(before, name);
    expect(after.scheduled.some((h) => h.advocate === name)).toBe(false);
    expect(countDoubleBookings(after.scheduled)).toBe(0);
    expect(after.log[0]).toMatchObject({ kind: "absent", why: "Advocate absent" });
    expect(after.log[0].what).toContain(name);
  });
  it("mid-day: hearings already started stay; later ones lose the absent advocate", () => {
    const now = 750; // 12:30 PM
    const after = advocateAbsent(before, name, now);
    for (const h of before.scheduled.filter((x) => x.start < now)) expect(hearing(after, h.caseId)).toEqual(h);
    expect(after.scheduled.some((h) => h.advocate === name && h.start >= now)).toBe(false);
  });
  it("finished hearings never move", () => {
    const first = byStart(before)[0];
    const held = recordOutcome(before, first.caseId, "held");
    const after = advocateAbsent(held, first.advocate);
    expect(hearing(after, first.caseId)).toEqual(first);
  });
});

describe("re-plan: register a new case", () => {
  it("adds the case, plans it, and logs it", () => {
    const before = fullDay();
    const after = registerCase(before, {
      id: "DLSA/KHD/26/9999", name: "Ramesh Majhi", court: "BBSR", type: "bail", custodyDays: 420,
      maxSentenceYears: 3, firstTimeOffender: false, punishableByDeathOrLife: false, ageMonths: 14,
      longHearing: false, filed: 9999, text: "in jail for 14 months",
      flags: { scst: true, bpl: true, woman: false, child: false, senior: false, disability: false },
    });
    expect(after.cases.length).toBe(before.cases.length + 1);
    expect(hearing(after, "DLSA/KHD/26/9999")).toBeDefined();
    expect(after.log[0].kind).toBe("register");
    expect(countDoubleBookings(after.scheduled)).toBe(0);
  });
});
