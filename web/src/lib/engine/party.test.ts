import { describe, expect, it } from "vitest";
import { ARRIVAL_URGENT_AT, countDoubleBookings, createDemoDay, findFreeGap, fullDay, partyAbsent, partyArrived } from "./index";
import type { DayState } from "./index";

const hearing = (d: DayState, id: string) => d.scheduled.find((h) => h.caseId === id);
const byStart = (d: DayState) => d.scheduled.slice().sort((a, b) => a.start - b.start || a.room - b.room);

describe("party absent (passover)", () => {
  const before = createDemoDay("BBSR");
  const target = byStart(before)[2];
  const now = target.start;
  const after = partyAbsent(before, target.caseId, now);

  it("frees the slot and marks the case absent", () => {
    expect(hearing(after, target.caseId)).toBeUndefined();
    expect(after.cases.find((c) => c.id === target.caseId)!.status).toBe("absent");
  });
  it("moves nobody else", () => {
    for (const h of before.scheduled.filter((x) => x.caseId !== target.caseId)) expect(hearing(after, h.caseId)).toEqual(h);
    expect(after.overflow).toEqual(before.overflow);
  });
  it("logs it", () => {
    expect(after.log[0].kind).toBe("party");
    expect(after.log[0].what).toContain("party absent");
  });
  it("refuses a case that already has an outcome or isn't listed today", () => {
    expect(() => partyAbsent(after, target.caseId, now)).toThrow();
  });
});

describe("party arrived", () => {
  it("1) fits into a free gap without moving anyone (the freed slot is a gap)", () => {
    const before = createDemoDay("BBSR");
    const target = byStart(before)[2];
    const absent = partyAbsent(before, target.caseId, target.start);
    const back = partyArrived(absent, target.caseId, target.start + 5);
    const h = hearing(back, target.caseId)!;
    expect(h).toBeDefined();
    expect(h.start).toBeGreaterThanOrEqual(target.start + 5);
    for (const x of absent.scheduled) expect(hearing(back, x.caseId)).toEqual(x);
    expect(countDoubleBookings(back.scheduled)).toBe(0);
    expect(back.cases.find((c) => c.id === target.caseId)!.status).toBe("listed");
    expect(back.log[0].what).toContain("free gap");
  });

  it("2) no gap and score 55+ → put back by urgency (still clash-free)", () => {
    const before = fullDay(); // a packed 45-case day
    const urgent = byStart(before).find((h) => before.cases.find((c) => c.id === h.caseId)!.triage.score >= ARRIVAL_URGENT_AT)!;
    const absent = partyAbsent(before, urgent.caseId, urgent.start);
    const late = 15 * 60 + 30; // arrives at 3:30 PM
    expect(findFreeGap(absent, urgent.caseId, late)).toBeNull(); // the packed day has no gap at 3:30 PM
    const back = partyArrived(absent, urgent.caseId, late);
    expect(back.log[0].what).toContain("put back by urgency");
    expect(countDoubleBookings(back.scheduled)).toBe(0);
  });

  it("3) no gap and score under 55 → next working day, priority kept", () => {
    const before = fullDay();
    const low = byStart(before).find((h) => before.cases.find((c) => c.id === h.caseId)!.triage.score < ARRIVAL_URGENT_AT && h.start >= 690)!;
    const absent = partyAbsent(before, low.caseId, low.start);
    const late = 16 * 60 + 20; // 4:20 PM: nothing fits before 4:30
    const back = partyArrived(absent, low.caseId, late);
    expect(hearing(back, low.caseId)).toBeUndefined();
    expect(back.overflow[0]).toEqual({ caseId: low.caseId, workdaysAhead: 1 });
    expect(back.log[0].what).toContain("next working day");
    for (const x of absent.scheduled) expect(hearing(back, x.caseId)).toEqual(x);
  });

  it("refuses a party that was never marked absent", () => {
    const d = createDemoDay("BBSR");
    expect(() => partyArrived(d, d.scheduled[0].caseId, 700)).toThrow();
  });
});

describe("arrival time checks", () => {
  const before = createDemoDay("BBSR");
  const target = byStart(before)[2];
  const absent = partyAbsent(before, target.caseId, target.start);
  it("refuses an arrival time before the case was called", () => {
    expect(() => partyArrived(absent, target.caseId, target.start - 5)).toThrow(/before the case was called/);
  });
  it("refuses an arrival after court closes (4:30 PM)", () => {
    expect(() => partyArrived(absent, target.caseId, 990)).toThrow(/closed/);
  });
  it("is a pure preview: the original day is unchanged", () => {
    const copy = JSON.stringify(absent);
    partyArrived(absent, target.caseId, target.start + 10);
    expect(JSON.stringify(absent)).toBe(copy);
  });
});

describe("late-arrival urgency threshold is 55", () => {
  it("a case scoring 45–54 with no free slot goes to the next working day, not back by urgency", () => {
    const before = fullDay();
    const mid = byStart(before).find((h) => {
      const s = before.cases.find((c) => c.id === h.caseId)!.triage.score;
      return s >= 45 && s < ARRIVAL_URGENT_AT;
    });
    if (!mid) return; // no such case in this simulated day
    const absent = partyAbsent(before, mid.caseId, mid.start);
    const late = 16 * 60 + 20;
    expect(findFreeGap(absent, mid.caseId, late)).toBeNull();
    const back = partyArrived(absent, mid.caseId, late);
    expect(back.overflow[0]).toEqual({ caseId: mid.caseId, workdaysAhead: 1 });
  });
});
