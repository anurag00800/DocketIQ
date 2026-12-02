import { describe, expect, it } from "vitest";
import {
  BUFFER,
  COURTS,
  DAY_START,
  LUNCH_END,
  PRIOR_STRENGTH,
  TRAVEL_GAP,
  aidStats,
  buildDurationModel,
  causeListCsv,
  compare,
  countDoubleBookings,
  countTravelConflicts,
  createDemoDay,
  fullDay,
  moveHearing,
  parseCasesCsv,
  parseCsv,
  pinCase,
  pitchScenario,
  plannedMinutes,
  quantile,
  recordOutcome,
  registerMany,
  seedHistory,
} from "./index";
import type { DayState, DurationRecord } from "./index";

describe("duration model (P50 / P90 with blending)", () => {
  it("quantile interpolates: P50 of [10,20,30,40] = 25, P90 = 37", () => {
    expect(quantile([40, 10, 30, 20], 0.5)).toBe(25);
    expect(quantile([10, 20, 30, 40], 0.9)).toBeCloseTo(37);
  });
  it("no records → exactly the planning table", () => {
    const m = buildDurationModel([]);
    expect(m.bail).toMatchObject({ n: 0, weight: 0, p50: 15, p90: 30 });
    expect(m.land).toMatchObject({ p50: 30, p90: 60 });
  });
  it("blends data and table with weight n ÷ (n + 10)", () => {
    // 10 bail records of exactly 25 min → weight 0.5 → P50 = 0.5×25 + 0.5×15 = 20
    const recs: DurationRecord[] = Array.from({ length: PRIOR_STRENGTH }, () => ({ type: "bail", long: false, minutes: 25, source: "recorded" }));
    const m = buildDurationModel(recs);
    expect(m.bail.weight).toBe(0.5);
    expect(m.bail.p50).toBe(20);
    expect(m.bail.p90).toBe(Math.ceil(0.5 * 25 + 0.5 * 30)); // 28
  });
  it("trusts data more as records grow", () => {
    const many: DurationRecord[] = Array.from({ length: 90 }, () => ({ type: "ni", long: false, minutes: 40, source: "recorded" }));
    const m = buildDurationModel(many);
    expect(m.ni.weight).toBe(0.9);
    expect(m.ni.p50).toBe(Math.ceil(0.9 * 40 + 0.1 * 15)); // 38
  });
  it("P90 is never below P50", () => {
    const m = buildDurationModel(seedHistory(2026));
    for (const t of Object.values(m)) expect(t.p90).toBeGreaterThanOrEqual(t.p50);
  });
  it("seeded history: ~300 records, fixed seed, realistic spread", () => {
    const h = seedHistory(2026);
    expect(h.length).toBe(300);
    expect(seedHistory(2026)).toEqual(h);
    for (const r of h) {
      expect(r.minutes).toBeGreaterThanOrEqual(5);
      expect(r.minutes).toBeLessThanOrEqual(120);
    }
  });
  it("scheduler books P50 for normal hearings and P90 for long ones", () => {
    const m = buildDurationModel(seedHistory(2026));
    expect(plannedMinutes({ type: "land", longHearing: false }, m)).toBe(m.land.p50);
    expect(plannedMinutes({ type: "land", longHearing: true }, m)).toBe(m.land.p90);
    const day = fullDay({ learnedDurations: true });
    for (const h of day.scheduled) {
      const c = day.cases.find((x) => x.id === h.caseId)!;
      expect(h.end - h.start).toBe(plannedMinutes(c, buildDurationModel(day.history)));
    }
  });
  it("marking a hearing held records its real minutes and the model learns", () => {
    const day = createDemoDay("BBSR", { learnedDurations: true });
    const h = day.scheduled[0];
    const after = recordOutcome(day, h.caseId, "held", "", DAY_START, 33);
    expect(after.history.length).toBe(day.history.length + 1);
    expect(after.history.at(-1)).toMatchObject({ minutes: 33, source: "recorded" });
    expect(after.cases.find((c) => c.id === h.caseId)?.actualMinutes).toBe(33);
    expect(after.log[0].what).toContain("took 33 min");
  });
});

describe("travel gap between buildings", () => {
  const days: DayState[] = [];
  for (const court of ["BBSR", "CTC"] as const)
    for (const seed of [2026, 7, 42, 99])
      for (const learnedDurations of [false, true]) days.push(fullDay({ court, seed, learnedDurations, n: 60 }));

  it("an advocate always has 30+ minutes between hearings in different buildings", () => {
    for (const d of days) {
      expect(countTravelConflicts(d.scheduled, d.court)).toBe(0);
      const building = (r: number) => COURTS[d.court].rooms[r].building;
      for (const a of d.scheduled)
        for (const b of d.scheduled) {
          if (a === b || a.advocate !== b.advocate || building(a.room) === building(b.room) || b.start < a.start) continue;
          expect(b.start - a.end).toBeGreaterThanOrEqual(TRAVEL_GAP);
        }
    }
  });
  it("the pitch day: manual list has 19 travel conflicts, DocketIQ 0, with the slide numbers unchanged", () => {
    const r = compare(pitchScenario());
    expect(r.manual.travelConflicts).toBe(19);
    expect(r.docketiq.travelConflicts).toBe(0);
    expect(r.docketiq.urgentWaitHours.toFixed(2)).toBe("0.50");
  });
});

describe("judge / registrar overrides", () => {
  const day = fullDay();
  it("a reason is required", () => {
    expect(() => pinCase(day, day.scheduled[0].caseId, "  ")).toThrow(/reason/i);
    expect(() => moveHearing(day, day.scheduled[0].caseId, 0, 900, "")).toThrow(/reason/i);
  });
  it("pin to top: the case is planned first and the override is logged with who/why", () => {
    const later = day.scheduled.slice().sort((a, b) => b.start - a.start)[0];
    const after = pinCase(day, later.caseId, "Accused produced from jail today", "Presiding judge");
    const h = after.scheduled.find((x) => x.caseId === later.caseId)!;
    expect(h.start).toBe(DAY_START);
    expect(after.log[0]).toMatchObject({ kind: "override", why: "Accused produced from jail today", who: "Presiding judge" });
    expect(countDoubleBookings(after.scheduled)).toBe(0);
  });
  it("move: puts the hearing where asked, re-plans around it, and keeps it on later re-plans", () => {
    const target = day.scheduled.find((h) => h.room === 0)!;
    const start = LUNCH_END; // 2:00 PM
    // Find a free 2 PM slot in some room by trying each room.
    let after: DayState | null = null;
    let room = -1;
    for (let r = 0; r < 3 && !after; r++) {
      try { after = moveHearing(day, target.caseId, r, start, "Witness available only after lunch"); room = r; } catch { /* busy, try next */ }
    }
    if (!after) {
      // Every room busy at 2 PM: the engine must say so clearly.
      expect(() => moveHearing(day, target.caseId, 0, start, "x")).toThrow(/busy|advocate/i);
      return;
    }
    const h = after.scheduled.find((x) => x.caseId === target.caseId)!;
    expect(h).toMatchObject({ room, start });
    expect(after.log[0].kind).toBe("override");
    expect(countDoubleBookings(after.scheduled)).toBe(0);
    for (const o of after.scheduled) if (o !== h && o.room === room) expect(o.start < h.end + BUFFER && h.start < o.end + BUFFER).toBe(false);
  });
  it("move is refused over lunch or past 4:30 with a plain-English reason", () => {
    const id = day.scheduled[0].caseId;
    expect(() => moveHearing(day, id, 0, 805, "test")).toThrow(/lunch/);
    expect(() => moveHearing(day, id, 0, 985, "test")).toThrow(/4:30/);
  });
});

describe("CSV export and import", () => {
  it("exports one row per hearing plus rolled-over cases", () => {
    const day = fullDay();
    const rows = parseCsv(causeListCsv(day));
    expect(rows[0]).toContain("case_id");
    expect(rows.length).toBe(1 + day.scheduled.length + day.overflow.length);
  });
  it("imports valid rows, detects type from the description, and explains bad rows", () => {
    const csv = [
      "name,type,description,custody_days,max_sentence_years,scst,bpl",
      "Ramesh Majhi,bail,in jail for 14 months,420,3,yes,yes",
      'Laxmi Sahoo,,"husband stopped giving kharcha, maintenance",,,no,yes',
      "Bad Row,robbery,,abc,,maybe,no",
      ",land,,,,no,no",
    ].join("\n");
    const r = parseCasesCsv(csv, "BBSR", 50);
    expect(r.inputs.map((i) => i.name)).toEqual(["Ramesh Majhi", "Laxmi Sahoo"]);
    expect(r.inputs[1].type).toBe("maint");
    expect(r.inputs[0]).toMatchObject({ custodyDays: 420, maxSentenceYears: 3, id: "DLSA/KHD/26/1450" });
    expect(r.errors.map((e) => e.row)).toEqual([4, 5]);
    expect(r.errors[0].message).toMatch(/unknown type "robbery"/);
    expect(r.errors[0].message).toMatch(/custody_days/);
    expect(r.errors[1].message).toMatch(/"name" is empty/);
  });
  it("bulk registration re-plans once and logs it", () => {
    const day = createDemoDay("BBSR");
    const r = parseCasesCsv("name,type\nA One,bail\nB Two,land\n", "BBSR", day.nextIndex);
    const after = registerMany(day, r.inputs);
    expect(after.cases.length).toBe(day.cases.length + 2);
    expect(after.log[0].what).toMatch(/2 cases imported/);
    expect(countDoubleBookings(after.scheduled)).toBe(0);
  });
});

describe("aid-delivery tracking", () => {
  it("counts the funnel and days to advocate, overall and by group", () => {
    let day = fullDay();
    const first = day.scheduled[0];
    day = recordOutcome(day, first.caseId, "held", "", DAY_START, 20);
    day = recordOutcome(day, day.scheduled[1].caseId, "adjourned", "Party absent");
    const a = aidStats(day);
    expect(a.registered).toBe(45);
    expect(a.advocateAssigned).toBe(day.scheduled.length);
    expect(a.held).toBe(1);
    expect(a.adjourned).toBe(1);
    expect(a.adjournReasons[0]).toEqual({ reason: "Party absent", count: 1 });
    expect(a.overall.avgDaysToAdvocate).toBeGreaterThan(0);
    expect(a.byGroup.map((g) => g.group)).toEqual(["SC/ST", "BPL", "Women", "Children", "Everyone else"]);
  });
});
