// report.test.ts — prints the 45-case comparison for the pitch.
// Run on its own with:  npx vitest run report --silent=false
import { describe, expect, it } from "vitest";
import { buildDurationModel, compare, fullDay, pitchScenario, seedHistory } from "./index";
import type { DemoOptions, ListMetrics } from "./index";

function row(label: string, m: ListMetrics, d: ListMetrics) {
  return (
    `${label.padEnd(44)} wait ${m.urgentWaitHours.toFixed(2)}h → ${d.urgentWaitHours.toFixed(2)}h | ` +
    `dbl ${m.doubleBookings} → ${d.doubleBookings} | travel ${m.travelConflicts} → ${d.travelConflicts} | ` +
    `skill ${m.skillMatchPct.toFixed(1)}% → ${d.skillMatchPct.toFixed(1)}% | ` +
    `idleAM ${m.idleMorningMinutes} → ${d.idleMorningMinutes} | past4:30 ${m.afternoonOverrunMinutes} → ${d.afternoonOverrunMinutes} | ` +
    `rolled ${m.rolledOver} → ${d.rolledOver} (urgent ${m.urgentRolledOver} → ${d.urgentRolledOver}) | listed ${m.listedToday} / ${d.listedToday}`
  );
}

describe("45-case report", () => {
  it("prints the comparison", () => {
    const lines: string[] = [];
    const variants: [string, DemoOptions][] = [
      ["table times, no travel gap (Phase 2)", { learnedDurations: false, travelGap: false }],
      ["table times + travel gap", { learnedDurations: false, travelGap: true }],
      ["learned times, no travel gap", { learnedDurations: true, travelGap: false }],
      ["learned times + travel gap (Phase 3)", { learnedDurations: true, travelGap: true }],
    ];
    for (const [label, opts] of variants) {
      const p = compare(pitchScenario(opts));
      lines.push(row(`BBSR pitch · ${label}`, p.manual, p.docketiq));
    }
    const m = buildDurationModel(seedHistory(2026));
    lines.push(Object.values(m).map((t) => `${t.type}: plan ${t.planShort}/${t.planLong} → P50 ${t.p50} P90 ${t.p90} (n=${t.n})`).join("\n"));
    console.log("\n" + lines.join("\n") + "\n");
    expect(lines.length).toBe(5);
  });
});
