"use client";
// insights.tsx — manual list vs DocketIQ on exactly the same cases, plus fairness.
// Every number comes from compare() in the engine's metrics.ts.
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Info } from "lucide-react";
import { COURTS, compare, formatTime } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { cn } from "@/lib/utils";

export function Insights() {
  const { day } = useDemo();
  const r = compare(day);
  const m = r.manual;
  const d = r.docketiq;
  const held = day.cases.filter((c) => c.status === "held").length;
  const adjourned = day.cases.filter((c) => c.status === "adjourned").length;

  const cards = [
    { title: "Average wait for urgent cases", unit: " h", manual: m.urgentWaitHours, dq: d.urgentWaitHours, digits: 1, note: "From 10:30 AM until a high-urgency case is heard. Lower is better." },
    { title: "Advocate double-bookings", unit: "", manual: m.doubleBookings, dq: d.doubleBookings, digits: 0, note: "Same advocate booked in two rooms at once. DocketIQ checks every booking." },
    { title: "Hearings with a skill-matched advocate", unit: "%", manual: m.skillMatchPct, dq: d.skillMatchPct, digits: 0, note: "Advocate has the skill the case needs. Higher is better.", higher: true },
    { title: "Idle courtroom minutes before noon", unit: " min", manual: m.idleMorningMinutes, dq: d.idleMorningMinutes, digits: 0, note: "Rooms standing empty 10:30–12:00 while an advocate is stuck elsewhere (all rooms)." },
    { title: "Afternoon overload: minutes past 4:30 PM", unit: " min", manual: m.afternoonOverrunMinutes, dq: d.afternoonOverrunMinutes, digits: 0, note: `Hearings still running after closing time (${m.hearingsPastClose} manual vs ${d.hearingsPastClose} DocketIQ).` },
  ];

  const fairness = m.waitByGroup.map((g, i) => ({
    group: `${g.group} (${d.waitByGroup[i].count})`,
    Manual: g.avgWaitMin ?? 0,
    DocketIQ: d.waitByGroup[i].avgWaitMin ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Insights: manual list vs DocketIQ</h1>
        <p className="text-sm text-muted-foreground">
          Same {r.cases} cases at {COURTS[day.court].name}. Manual = filing order, fixed 20-minute slots, advocates in rotation, no clash check.
          {r.cases < 45 && " Tip: press “Simulate full day” on the cause list for the 45-case comparison."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const max = Math.max(c.manual, c.dq, c.higher ? 100 : 0.0001);
          return (
            <section key={c.title} className="flex flex-col rounded-2xl border border-border bg-white p-4">
              <h2 className="min-h-10 text-sm font-bold">{c.title}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Figure label="Manual" value={c.manual} unit={c.unit} digits={c.digits} pct={(c.manual / max) * 100} muted />
                <Figure label="DocketIQ" value={c.dq} unit={c.unit} digits={c.digits} pct={(c.dq / max) * 100} />
              </div>
              <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{c.note}</p>
            </section>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-border bg-white p-4">
          <h2 className="font-bold">Fairness: average wait by group</h2>
          <p className="text-xs text-muted-foreground">Minutes from 10:30 AM to the hearing, for cases listed today. (n) = hearings in the group.</p>
          <div className="mt-3 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fairness} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E6EAF0" />
                <XAxis dataKey="group" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} unit="m" />
                <Tooltip formatter={(v) => `${v} min`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Manual" fill="#9AA5B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="DocketIQ" fill="#E0A526" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Urgent and vulnerable cases go first, so &quot;everyone else&quot; can wait a little longer. That is triage working as intended.
          </p>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-gold/50 bg-gold-soft p-4 text-sm text-gold-ink">
            <h2 className="flex items-center gap-1.5 font-bold"><Info className="size-4" aria-hidden /> Why DocketIQ rolls more cases forward</h2>
            <p className="mt-1">
              Manual: {m.rolledOver} rolled over · DocketIQ: {d.rolledOver} rolled over ({d.urgentRolledOver} urgent). DocketIQ refuses to
              overbook a room or an advocate. The manual list only &quot;fits&quot; more cases by double-booking and running past 4:30 PM; in
              practice those hearings get adjourned anyway, with no notice.
            </p>
          </section>
          <section className="rounded-2xl border border-border bg-white p-4">
            <h2 className="font-bold">Legal-aid delivery today</h2>
            <table className="mt-2 w-full text-sm">
              <tbody>
                {[
                  ["Legal-aid cases", r.cases],
                  ["Listed today", d.listedToday],
                  ["Advocate assigned today", day.scheduled.length],
                  ["Hearings held", held],
                  ["Adjourned", adjourned],
                  ["Rolled to a later date", d.rolledOver],
                ].map(([k, v]) => (
                  <tr key={k} className="border-t border-border first:border-t-0">
                    <td className="py-1.5">{k}</td>
                    <td className="tabular text-right font-bold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-white p-4">
        <h2 className="font-bold">Change log</h2>
        {day.log.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No changes yet. Try &quot;Hearing overran&quot; or &quot;Advocate absent&quot; on the cause list.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="py-1.5 font-semibold">#</th><th className="font-semibold">Court time</th><th className="font-semibold">Why</th><th className="font-semibold">What</th><th className="text-right font-semibold">Cases moved</th></tr>
              </thead>
              <tbody>
                {day.log.map((e) => (
                  <tr key={e.seq} className="border-t border-border align-top">
                    <td className="tabular py-2">{e.seq}</td>
                    <td className="tabular whitespace-nowrap">{formatTime(e.at)}</td>
                    <td className="whitespace-nowrap">{e.why}</td>
                    <td className="min-w-64">{e.what}</td>
                    <td className="tabular text-right">{e.changes.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Figure({ label, value, unit, digits, pct, muted }: { label: string; value: number; unit: string; digits: number; pct: number; muted?: boolean }) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-muted-foreground uppercase">{label}</div>
      <div className={cn("tabular text-2xl font-extrabold tracking-tight", muted ? "text-muted-foreground" : "text-navy")}>
        {value.toFixed(digits)}
        <span className="text-sm font-bold">{unit}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", muted ? "bg-[#9AA5B8]" : "bg-gold")} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}
