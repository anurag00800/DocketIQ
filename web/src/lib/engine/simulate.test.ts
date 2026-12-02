import { describe, expect, it } from "vitest";
import { compare, createDemoDay, fullDay, pitchScenario } from "./index";

describe("simulation is reproducible", () => {
  it("same seed → identical cases, plan and numbers", () => {
    expect(fullDay({ seed: 2026 })).toEqual(fullDay({ seed: 2026 }));
    expect(compare(pitchScenario())).toEqual(compare(pitchScenario()));
  });
  it("different seed → different cases", () => {
    expect(fullDay({ seed: 1 }).cases).not.toEqual(fullDay({ seed: 2 }).cases);
  });
  it("uses realistic Odia names and a 45-case day", () => {
    const d = fullDay();
    expect(d.cases.length).toBe(45);
    expect(d.cases.find((c) => c.name === "Sushila Nayak")?.triage.level).toBe("high");
    for (const c of d.cases) expect(c.name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
  });
  it("the morning list has the featured case at position 19", () => {
    const d = createDemoDay("BBSR");
    expect(d.cases[18]).toMatchObject({ id: "DLSA/KHD/26/1418", name: "Sushila Nayak", custodyDays: 640 });
  });
});

describe("THE PITCH NUMBERS (Bhubaneswar, seed 2026, 45 cases)", () => {
  // These numbers are on the slides. If this test fails, the slides need updating.
  it("full day: urgent wait 3.57 h → 0.17 h, double-bookings 10 → 0, skill 48.8% → 100%", () => {
    const r = compare(fullDay());
    expect(r.manual.urgentWaitHours.toFixed(2)).toBe("3.57");
    expect(r.docketiq.urgentWaitHours.toFixed(2)).toBe("0.17");
    expect(r.manual.doubleBookings).toBe(10);
    expect(r.docketiq.doubleBookings).toBe(0);
    expect(r.manual.skillMatchPct.toFixed(1)).toBe("48.8");
    expect(r.docketiq.skillMatchPct).toBe(100);
  });
  it("after overrun + advocate absent: 3.94 h → 0.50 h, 16 → 0, 50% → 100% (slides: 3.9 → 0.5, 16 → 0, 50% → 100%)", () => {
    const r = compare(pitchScenario());
    expect(r.manual.urgentWaitHours.toFixed(2)).toBe("3.94");
    expect(r.docketiq.urgentWaitHours.toFixed(2)).toBe("0.50");
    expect(r.manual.doubleBookings).toBe(16);
    expect(r.docketiq.doubleBookings).toBe(0);
    expect(r.manual.skillMatchPct).toBe(50);
    expect(r.docketiq.skillMatchPct).toBe(100);
    expect(r.manual.idleMorningMinutes).toBe(25);
    expect(r.docketiq.idleMorningMinutes).toBe(0);
    expect(r.manual.afternoonOverrunMinutes).toBe(130);
    expect(r.docketiq.afternoonOverrunMinutes).toBe(0);
    expect(r.docketiq.urgentRolledOver).toBe(0);
  });
});

describe("faithful port: matches the old prototype exactly on its seed (7)", () => {
  it("full day: urgent wait 3.08 h → 0.30 h, double-bookings 9 → 0, skill 62.5% → 100%", () => {
    const r = compare(fullDay({ seed: 7, travelGap: false }));
    expect(r.manual.urgentWaitHours.toFixed(2)).toBe("3.08");
    expect(r.docketiq.urgentWaitHours.toFixed(2)).toBe("0.30");
    expect(r.manual.doubleBookings).toBe(9);
    expect(r.docketiq.doubleBookings).toBe(0);
    expect(r.manual.skillMatchPct.toFixed(1)).toBe("62.5");
    expect(r.docketiq.skillMatchPct).toBe(100);
  });
  it("after overrun + advocate absent: urgent wait 3.08 h → 0.74 h", () => {
    const r = compare(pitchScenario({ seed: 7, travelGap: false }));
    expect(r.manual.urgentWaitHours.toFixed(1)).toBe("3.1");
    expect(r.docketiq.urgentWaitHours.toFixed(2)).toBe("0.74");
    expect(r.docketiq.urgentWaitHours.toFixed(1)).toBe("0.7");
    expect(r.manual.doubleBookings).toBe(9);
    expect(r.docketiq.doubleBookings).toBe(0);
    expect(Math.round(r.manual.skillMatchPct)).toBe(63);
    expect(r.docketiq.skillMatchPct).toBe(100);
    expect(r.docketiq.urgentRolledOver).toBe(0);
  });
});
