import { describe, expect, it } from "vitest";
import { HARM_CAP, OFFENCES, gravityPoints, offence } from "./gravity";
import { triage } from "./triage";
import type { CaseInput } from "./types";

const base: CaseInput = {
  id: "T1", name: "Test", court: "BBSR", type: "juv", custodyDays: 0, maxSentenceYears: 0, firstTimeOffender: false,
  punishableByDeathOrLife: false, ageMonths: 0, longHearing: false,
  flags: { scst: false, bpl: false, woman: false, child: true, senior: false, disability: false }, filed: 1, text: "",
};
const score = (c: Partial<CaseInput>) => triage({ ...base, ...c }).score;

describe("gravity: same domain, different scores", () => {
  it("ranks POCSO 6 > POCSO 4 > POCSO 8 > POCSO 12 > child labour, from the law's punishment", () => {
    const g = (id: string) => gravityPoints(offence(id)!);
    expect(g("pocso-6")).toBe(20);
    expect(g("pocso-4")).toBe(20);
    expect(g("pocso-8")).toBe(8);
    expect(g("pocso-12")).toBe(4);
    expect(g("cla-14")).toBe(4);
    expect(score({ offence: "pocso-6" })).toBeGreaterThan(score({ offence: "pocso-8" }));
    expect(score({ offence: "pocso-8" })).toBeGreaterThan(score({ offence: "cla-14" }));
  });

  it("separates two POCSO 4 cases by the facts (victim under 12, accused in a position of trust)", () => {
    const plain = score({ offence: "pocso-4" });
    const worse = score({ offence: "pocso-4", harm: ["victim-under-12", "position-of-trust"] });
    expect(worse - plain).toBe(10);
  });

  it("caps harm points and marks facts without proof as unverified", () => {
    const t = triage({ ...base, type: "dv", harm: ["threat-to-life", "thrown-out", "no-income", "child-dependant"], proofs: { "threat-to-life": "Medical report 77/26" } });
    const harm = t.reasons.filter((r) => /proof|unverified/.test(r.text));
    expect(harm.reduce((s, r) => s + r.points, 0)).toBe(HARM_CAP);
    expect(harm[0].text).toContain("proof: Medical report 77/26");
    expect(harm[1].text).toContain("unverified");
  });

  it("never scores who the victim is: there is no factor for status, rank or wealth", () => {
    expect(OFFENCES.every((o) => !/officer|vip|ips|rich/i.test(o.label))).toBe(true);
  });

  it("changes nothing when no offence or facts are recorded", () => {
    expect(score({})).toBe(triage(base).score);
    expect(triage(base).reasons.some((r) => r.text.startsWith("gravity"))).toBe(false);
  });
});
