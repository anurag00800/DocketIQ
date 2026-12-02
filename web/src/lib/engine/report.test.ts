// report.test.ts — prints the 45-case comparison for the pitch.
// Run on its own with:  npx vitest run report --silent=false
import { describe, expect, it } from "vitest";
import { compare, fullDay, pitchScenario } from "./index";
import type { ListMetrics } from "./index";

function row(label: string, m: ListMetrics, d: ListMetrics) {
  return (
    `${label.padEnd(36)} wait ${m.urgentWaitHours.toFixed(2)}h → ${d.urgentWaitHours.toFixed(2)}h ` +
    `(urgent listed ${m.urgentListed} / ${d.urgentListed}) | ` +
    `double-bookings ${m.doubleBookings} → ${d.doubleBookings} | ` +
    `skill ${m.skillMatchPct.toFixed(1)}% → ${d.skillMatchPct.toFixed(1)}% | ` +
    `idle AM ${m.idleMorningMinutes} → ${d.idleMorningMinutes} min | ` +
    `past 4:30 ${m.afternoonOverrunMinutes} → ${d.afternoonOverrunMinutes} min (${m.hearingsPastClose} → ${d.hearingsPastClose} hearings) | ` +
    `rolled ${m.rolledOver} → ${d.rolledOver} (urgent ${m.urgentRolledOver} → ${d.urgentRolledOver})\n` +
    `${"".padEnd(36)} wait by group (min): ` +
    m.waitByGroup.map((g, i) => `${g.group} ${g.avgWaitMin ?? "–"} → ${d.waitByGroup[i].avgWaitMin ?? "–"}`).join(" · ")
  );
}

describe("45-case report", () => {
  it("prints the comparison", () => {
    const lines: string[] = [];
    for (const court of ["BBSR", "CTC"] as const) {
      const f = compare(fullDay({ court }));
      lines.push(row(`${court} full day (default seed)`, f.manual, f.docketiq));
      const p = compare(pitchScenario({ court }));
      lines.push(row(`${court} + overrun + absent`, p.manual, p.docketiq));
    }
    console.log("\n" + lines.join("\n") + "\n");
    expect(lines.length).toBe(4);
  });
});
