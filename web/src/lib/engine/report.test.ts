// report.test.ts — prints the 45-case comparison next to the slide numbers.
// Run on its own with:  npx vitest run report
import { describe, expect, it } from "vitest";
import { compare, fullDay, pitchScenario } from "./index";
import type { ListMetrics } from "./index";

const SLIDES = { manualWait: 3.1, docketWait: 0.7, manualDbl: 9, docketDbl: 0, manualSkill: 63, docketSkill: 100 };

function row(label: string, m: ListMetrics, d: ListMetrics) {
  return (
    `${label.padEnd(44)} wait ${m.urgentWaitHours.toFixed(2)}h → ${d.urgentWaitHours.toFixed(2)}h | ` +
    `double-bookings ${m.doubleBookings} → ${d.doubleBookings} | ` +
    `skill ${m.skillMatchPct.toFixed(1)}% → ${d.skillMatchPct.toFixed(1)}% | ` +
    `idle AM ${m.idleMorningMinutes} → ${d.idleMorningMinutes} min | ` +
    `past 4:30 ${m.afternoonOverrunMinutes} → ${d.afternoonOverrunMinutes} min | ` +
    `rolled ${m.rolledOver} → ${d.rolledOver} (urgent ${m.urgentRolledOver} → ${d.urgentRolledOver})`
  );
}

describe("45-case report", () => {
  it("prints the comparison", () => {
    const lines: string[] = [
      `SLIDES                                       wait ${SLIDES.manualWait}h → ${SLIDES.docketWait}h | double-bookings ${SLIDES.manualDbl} → ${SLIDES.docketDbl} | skill ${SLIDES.manualSkill}% → ${SLIDES.docketSkill}%`,
    ];
    const variants: [string, Parameters<typeof fullDay>[0]][] = [
      ["seed 7 (prototype), no first-time flag", { seed: 7, firstTimeRate: 0 }],
      ["seed 7 (prototype), with first-time flag", { seed: 7 }],
      ["seed 2026, with first-time flag", { seed: 2026 }],
    ];
    for (const [label, opts] of variants) {
      const f = compare(fullDay(opts));
      lines.push(row(`full day · ${label}`, f.manual, f.docketiq));
      const p = compare(pitchScenario(opts));
      lines.push(row(`+overrun+absent · ${label}`, p.manual, p.docketiq));
    }
    console.log("\n" + lines.join("\n") + "\n");
    expect(lines.length).toBeGreaterThan(1);
  });
});
