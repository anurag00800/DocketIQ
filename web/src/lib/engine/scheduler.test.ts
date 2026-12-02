import { describe, expect, it } from "vitest";
import {
  ADVOCATES,
  BUFFER,
  DAY_END,
  DAY_START,
  LUNCH_END,
  LUNCH_START,
  MAX_ADVOCATE_MINUTES,
  caseType,
  countDoubleBookings,
  createDemoDay,
  freeAt,
  fullDay,
  makeCaseRecord,
  plan,
} from "./index";
import type { CaseInput, DayState, Hearing } from "./index";

const noFlags = { scst: false, bpl: false, woman: false, child: false, senior: false, disability: false };
const input = (i: number, over: Partial<CaseInput> = {}): CaseInput => ({
  id: `T/${i}`, name: `Test ${i}`, court: "BBSR", type: "land", custodyDays: 0, maxSentenceYears: 0,
  firstTimeOffender: false, punishableByDeathOrLife: false, ageMonths: 0, longHearing: false,
  flags: noFlags, filed: i, text: "", ...over,
});

// Many different simulated days, to test the guarantees on lots of data.
const days: DayState[] = [];
for (const court of ["BBSR", "CTC"] as const)
  for (const seed of [7, 11, 2026, 42, 99, 123, 555, 1000])
    for (const n of [19, 45, 70]) days.push(fullDay({ court, seed, n }));

const overlaps = (a: Hearing, b: Hearing, pad = 0) => a.start < b.end + pad && b.start < a.end + pad;

describe("scheduler guarantees (checked on 48 simulated days)", () => {
  it("never puts an advocate in two rooms at once (including the buffer)", () => {
    for (const d of days) {
      expect(countDoubleBookings(d.scheduled)).toBe(0);
      for (const a of d.scheduled)
        for (const b of d.scheduled)
          if (a !== b && a.advocate === b.advocate) expect(overlaps(a, b, BUFFER)).toBe(false);
    }
  });
  it("never puts two hearings in the same room at once (including the buffer)", () => {
    for (const d of days)
      for (const a of d.scheduled)
        for (const b of d.scheduled) if (a !== b && a.room === b.room) expect(overlaps(a, b, BUFFER)).toBe(false);
  });
  it("no hearing (or its buffer) runs over lunch, and all fit in 10:30–4:30", () => {
    for (const d of days)
      for (const h of d.scheduled) {
        expect(h.start < LUNCH_END && h.end + BUFFER > LUNCH_START).toBe(false);
        expect(h.start).toBeGreaterThanOrEqual(DAY_START);
        expect(h.end + BUFFER).toBeLessThanOrEqual(DAY_END);
      }
  });
  it("no advocate is booked over 330 minutes a day", () => {
    for (const d of days) {
      for (const a of ADVOCATES[d.court]) {
        const mins = d.scheduled.filter((h) => h.advocate === a.name).reduce((s, h) => s + h.end - h.start, 0);
        expect(mins).toBeLessThanOrEqual(MAX_ADVOCATE_MINUTES);
      }
    }
  });
  it("skill match is reported truthfully", () => {
    for (const d of days)
      for (const h of d.scheduled) {
        const c = d.cases.find((x) => x.id === h.caseId)!;
        const adv = ADVOCATES[d.court].find((a) => a.name === h.advocate)!;
        expect(h.skillMatch).toBe(adv.skills.includes(caseType(c.type).skill));
      }
  });
  it("every case is either listed today or rolled over, exactly once", () => {
    for (const d of days) {
      const ids = [...d.scheduled.map((h) => h.caseId), ...d.overflow.map((o) => o.caseId)];
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBe(d.cases.length);
    }
  });
  it("rolls over 8 per working day, most urgent first, at most 30 days ahead", () => {
    for (const d of days) {
      d.overflow.forEach((o, i) => expect(o.workdaysAhead).toBe(Math.min(30, 1 + Math.floor(i / 8))));
      const scores = d.overflow.map((o) => d.cases.find((c) => c.id === o.caseId)!.triage.score);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    }
  });
});

describe("scheduler decisions", () => {
  it("the most urgent case gets the earliest slot; ties go to the oldest filing", () => {
    const cases = [
      makeCaseRecord(input(1)),
      makeCaseRecord(input(2, { type: "juv", custodyDays: 300, flags: { ...noFlags, scst: true } })),
      makeCaseRecord(input(0)),
    ];
    const p = plan(cases, "BBSR");
    const first = p.scheduled.slice().sort((a, b) => a.start - b.start || a.room - b.room);
    expect(first[0].caseId).toBe("T/2"); // highest score
    // T/0 and T/1 have equal scores; T/0 was filed first so it chooses first.
    expect(p.log.findIndex((l) => l.startsWith("T/0"))).toBeLessThan(p.log.findIndex((l) => l.startsWith("T/1")));
  });
  it("a pinned case goes before everything", () => {
    const urgent = makeCaseRecord(input(1, { type: "juv", custodyDays: 300 }));
    const pinned = { ...makeCaseRecord(input(2)), pinned: true };
    const p = plan([urgent, pinned], "BBSR");
    expect(p.log[0].startsWith("T/2")).toBe(true);
  });
  it("prefers a skill-matched advocate", () => {
    const p = plan([makeCaseRecord(input(1, { type: "labour" }))], "BBSR");
    expect(p.scheduled[0].skillMatch).toBe(true);
    expect(["P. Mohanty", "M. Panda"]).toContain(p.scheduled[0].advocate);
  });
  it("a LOW urgency case with no matched advocate free waits; a higher one gets the nearest free advocate", () => {
    // Only S. Das is present, and he has no labour skill.
    const absent = ["P. Mohanty", "R. Behera", "A. Sahu", "M. Panda"];
    const low = makeCaseRecord(input(1, { type: "labour" }));
    const high = makeCaseRecord(input(2, { type: "labour", ageMonths: 120, flags: { ...noFlags, scst: true, bpl: true, woman: true } }));
    expect(low.triage.level).toBe("low");
    expect(high.triage.level).not.toBe("low");
    const p = plan([low, high], "BBSR", { absent });
    expect(p.overflow.map((o) => o.caseId)).toEqual(["T/1"]);
    expect(p.scheduled[0]).toMatchObject({ caseId: "T/2", advocate: "S. Das", skillMatch: false });
  });
  it("freeAt skips lunch and booked time, and returns null after 4:30", () => {
    expect(freeAt([], 800, 20)).toBe(LUNCH_END);
    expect(freeAt([[630, 700]], 630, 20)).toBe(700);
    expect(freeAt([], 980, 20)).toBeNull();
  });
  it("the morning demo list fits in one day", () => {
    const d = createDemoDay("BBSR");
    expect(d.cases.length).toBe(19);
    expect(d.overflow.length).toBe(0);
  });
});
