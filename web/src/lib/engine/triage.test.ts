import { describe, expect, it } from "vitest";
import { bnss479For, levelFor, triage } from "./triage";
import type { CaseInput } from "./types";

const noFlags = { scst: false, bpl: false, woman: false, child: false, senior: false, disability: false };

/** A plain civil case worth only the base 6 points; tests change one thing at a time. */
function c(over: Partial<CaseInput> = {}): CaseInput {
  return {
    id: "T/1", name: "Test", court: "BBSR", type: "land", custodyDays: 0, maxSentenceYears: 0,
    firstTimeOffender: false, punishableByDeathOrLife: false, ageMonths: 0, longHearing: false,
    flags: noFlags, filed: 0, text: "", ...over,
  };
}
const pts = (input: CaseInput, text: RegExp) =>
  triage(input).reasons.filter((r) => text.test(r.text)).reduce((s, r) => s + r.points, 0);

describe("triage: each scoring rule", () => {
  it("base: every legal-aid case gets 6", () => {
    expect(triage(c()).score).toBe(6);
  });
  it("custody days ÷ 12, max 25", () => {
    expect(pts(c({ type: "maint", custodyDays: 120 }), /days in custody/)).toBe(10);
    expect(pts(c({ type: "maint", custodyDays: 1000 }), /days in custody/)).toBe(25);
  });
  it("criminal case with accused in custody +8 (and shown as a reason)", () => {
    expect(pts(c({ type: "juv", custodyDays: 12 }), /accused in custody/)).toBe(8);
    expect(pts(c({ type: "juv", custodyDays: 0 }), /accused in custody/)).toBe(0);
    expect(pts(c({ type: "land", custodyDays: 12 }), /accused in custody/)).toBe(0);
  });
  it("juvenile +10, domestic violence +8", () => {
    expect(pts(c({ type: "juv" }), /juvenile/)).toBe(10);
    expect(pts(c({ type: "dv" }), /protection needed/)).toBe(8);
  });
  it("SC/ST +6, BPL +6", () => {
    expect(triage(c({ flags: { ...noFlags, scst: true } })).score).toBe(12);
    expect(triage(c({ flags: { ...noFlags, bpl: true } })).score).toBe(12);
  });
  it("woman/child/senior/disability +5 once, however many apply", () => {
    expect(triage(c({ flags: { ...noFlags, woman: true } })).score).toBe(11);
    expect(triage(c({ flags: { ...noFlags, woman: true, senior: true, disability: true } })).score).toBe(11);
  });
  it("pending 12+ months: months ÷ 6, max 12; under 12 months nothing", () => {
    expect(triage(c({ ageMonths: 11 })).score).toBe(6);
    expect(pts(c({ ageMonths: 24 }), /pending/)).toBe(4);
    expect(pts(c({ ageMonths: 200 }), /pending/)).toBe(12);
  });
  it("never above 100: the highest reachable score is 93 (25+25+8+6+6+5+12+6)", () => {
    const t = triage(c({
      type: "undertrial", custodyDays: 2000, maxSentenceYears: 3, ageMonths: 120,
      flags: { scst: true, bpl: true, woman: true, child: true, senior: true, disability: true },
    }));
    expect(t.score).toBe(93);
    expect(t.score).toBeLessThanOrEqual(100);
  });
  it("levels: 45+ high, 25+ medium, else low", () => {
    expect(levelFor(45)).toBe("high");
    expect(levelFor(44)).toBe("medium");
    expect(levelFor(25)).toBe("medium");
    expect(levelFor(24)).toBe("low");
  });
  it("reason points add up to the score", () => {
    const t = triage(c({ type: "bail", custodyDays: 300, maxSentenceYears: 3, flags: { ...noFlags, bpl: true } }));
    expect(t.reasons.reduce((s, r) => s + r.points, 0)).toBe(t.score);
  });
});

describe("triage: BNSS 479", () => {
  // Max sentence 3 years → half = 547.5 days, one-third = 365 days.
  const ut = (custodyDays: number, extra: Partial<CaseInput> = {}) =>
    c({ type: "undertrial", custodyDays, maxSentenceYears: 3, ...extra });

  it("half rule: eligible now +25, within 60 days +18, within 180 days +8, else 0", () => {
    expect(pts(ut(548), /BNSS 479/)).toBe(25);
    expect(pts(ut(500), /BNSS 479/)).toBe(18); // 48 days left
    expect(pts(ut(400), /BNSS 479/)).toBe(8); // 148 days left
    expect(pts(ut(300), /BNSS 479/)).toBe(0); // 248 days left
    expect(bnss479For(ut(500))).toMatchObject({ rule: "half", daysLeft: 48 });
  });
  it("only for bail and undertrial cases", () => {
    expect(bnss479For(c({ type: "juv", custodyDays: 999, maxSentenceYears: 3 }))).toBeNull();
    expect(pts(c({ type: "bail", custodyDays: 600, maxSentenceYears: 3 }), /BNSS 479/)).toBe(25);
  });
  it("first-time offender: eligible after ONE-THIRD of the max sentence", () => {
    // 400 days: not yet half (547), but past one-third (365).
    expect(pts(ut(400), /BNSS 479/)).toBe(8);
    expect(pts(ut(400, { firstTimeOffender: true }), /BNSS 479/)).toBe(25);
    const t = triage(ut(400, { firstTimeOffender: true }));
    expect(t.bnss479).toMatchObject({ rule: "one-third", eligibleAfterDays: 365 });
    expect(t.reasons.some((r) => /first-time offender, one-third/.test(r.text))).toBe(true);
  });
  it("excluded for offences punishable by death or life imprisonment, and says so", () => {
    const t = triage(ut(2000, { punishableByDeathOrLife: true }));
    expect(pts(ut(2000, { punishableByDeathOrLife: true }), /BNSS 479/)).toBe(0);
    expect(t.bnss479).toBeNull();
    expect(t.bnss479Excluded).toBe(true);
    expect(t.reasons.some((r) => /does not apply.*death or life/.test(r.text))).toBe(true);
  });
  it("the featured case (640 days, max 3 years) is eligible now", () => {
    expect(pts(ut(640), /BNSS 479/)).toBe(25);
  });
});
