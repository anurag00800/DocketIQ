"use client";
// insights.tsx — manual list vs DocketIQ on exactly the same cases, fairness,
// the hearing-time model, aid-delivery tracking and the override audit.
// Every number comes from the engine (metrics.ts, duration.ts, aid.ts).
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Brain, Gavel, HandHeart, Info, Scale } from "lucide-react";
import { CountUp, GrowBar, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { COURTS, aidStats, buildDurationModel, compare, formatTime } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { shortTypeName } from "@/lib/present";
import { cn } from "@/lib/utils";

export function Insights() {
  const { day } = useDemo();
  const r = compare(day);
  const m = r.manual;
  const d = r.docketiq;
  const aid = aidStats(day);
  const model = buildDurationModel(day.history);
  const recorded = day.history.filter((h) => h.source === "recorded").length;
  const overrides = day.log.filter((e) => e.kind === "override");

  const cards = [
    { title: "Average wait for urgent cases", unit: " h", manual: m.urgentWaitHours, dq: d.urgentWaitHours, digits: 1, note: "From 10:30 AM until a high-urgency case is heard." },
    { title: "Advocate double-bookings", unit: "", manual: m.doubleBookings, dq: d.doubleBookings, digits: 0, note: "Same advocate booked in two rooms at once." },
    { title: "Skill-matched hearings", unit: "%", manual: m.skillMatchPct, dq: d.skillMatchPct, digits: 0, note: "Advocate has the skill the case needs.", higher: true },
    { title: "Travel conflicts", unit: "", manual: m.travelConflicts, dq: d.travelConflicts, digits: 0, note: "Back-to-back hearings in different buildings with < 30 min to walk." },
    { title: "Idle courtroom minutes before noon", unit: "", manual: m.idleMorningMinutes, dq: d.idleMorningMinutes, digits: 0, note: "Rooms empty 10:30–12:00 while an advocate is stuck elsewhere." },
    { title: "Afternoon overload (minutes past 4:30)", unit: "", manual: m.afternoonOverrunMinutes, dq: d.afternoonOverrunMinutes, digits: 0, note: `${m.hearingsPastClose} manual vs ${d.hearingsPastClose} DocketIQ hearings still running at closing.` },
  ];

  const fairness = m.waitByGroup.map((g, i) => ({
    group: `${g.group} (${d.waitByGroup[i].count})`,
    Manual: g.avgWaitMin ?? 0,
    DocketIQ: d.waitByGroup[i].avgWaitMin ?? 0,
  }));

  return (
    <div className="space-y-8">
      <Reveal>
        <h1 className="text-3xl font-extrabold tracking-tight">Insights</h1>
        <p className="text-sm text-muted-foreground">
          Manual list vs DocketIQ on the same {r.cases} cases at {COURTS[day.court].name}. Manual = filing order, fixed 20-minute slots, advocates in
          rotation, no clash check.{r.cases < 45 && " Tip: press “Simulate full day” on the cause list for the 45-case comparison."}
        </p>
      </Reveal>

      {/* ---------- Before / after ---------- */}
      <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const max = Math.max(c.manual, c.dq, c.higher ? 100 : 0.0001);
          const better = c.higher ? c.dq > c.manual : c.dq < c.manual;
          const change = c.manual > 0 ? Math.round(((c.dq - c.manual) / c.manual) * 100) : null;
          return (
            <StaggerItem key={c.title} className="diq-lift flex flex-col rounded-3xl bg-white p-5 ring-1 ring-border">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-bold">{c.title}</h2>
                {change !== null && change !== 0 && (
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", better ? "bg-ok-soft text-ok" : "bg-hi-soft text-hi")}>
                    {change > 0 ? "+" : ""}{change}%
                  </span>
                )}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase">Manual</div>
                  <div className="text-3xl font-extrabold tracking-tight text-muted-foreground/80"><CountUp value={c.manual} decimals={c.digits} suffix={c.unit} /></div>
                  <GrowBar pct={(c.manual / max) * 100} className="mt-2" barClassName="bg-[#9AA5B8]" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase">DocketIQ</div>
                  <div className="text-3xl font-extrabold tracking-tight text-navy"><CountUp value={c.dq} decimals={c.digits} suffix={c.unit} /></div>
                  <GrowBar pct={(c.dq / max) * 100} className="mt-2" barClassName="bg-gold" delay={0.15} />
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{c.note}</p>
            </StaggerItem>
          );
        })}
      </Stagger>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Reveal className="rounded-3xl bg-white p-5 ring-1 ring-border">
          <h2 className="flex items-center gap-2 font-bold"><Scale className="size-4 text-gold-ink" aria-hidden /> Fairness: average wait by group</h2>
          <p className="text-xs text-muted-foreground">Minutes from 10:30 AM to the hearing, for cases listed today. (n) = hearings in the group.</p>
          <div className="mt-3 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fairness} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E6EAF0" />
                <XAxis dataKey="group" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} unit="m" />
                <Tooltip formatter={(v) => `${v} min`} cursor={{ fill: "rgba(224,165,38,0.08)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Manual" fill="#9AA5B8" radius={[6, 6, 0, 0]} animationDuration={900} />
                <Bar dataKey="DocketIQ" fill="#E0A526" radius={[6, 6, 0, 0]} animationDuration={1100} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Urgent and vulnerable cases go first, so &quot;everyone else&quot; can wait a little longer. That is triage working as intended.</p>
        </Reveal>

        <Reveal delay={0.1} className="rounded-3xl bg-gold-soft p-5 text-sm text-gold-ink">
          <h2 className="flex items-center gap-1.5 font-bold"><Info className="size-4" aria-hidden /> Why DocketIQ rolls more cases forward</h2>
          <p className="mt-2">
            Manual: <b>{m.rolledOver}</b> rolled over ({m.urgentRolledOver} urgent) · DocketIQ: <b>{d.rolledOver}</b> rolled over ({d.urgentRolledOver} urgent).
          </p>
          <p className="mt-2">
            DocketIQ refuses to overbook a room or an advocate, and keeps 30 minutes for walking between buildings. The manual list only
            &quot;fits&quot; more cases by double-booking and running past 4:30 PM; in practice those hearings get adjourned anyway, with no notice.
          </p>
        </Reveal>
      </div>

      {/* ---------- Hearing-time model ---------- */}
      <Reveal className="rounded-3xl bg-white p-5 ring-1 ring-border">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-bold"><Brain className="size-4 text-gold-ink" aria-hidden /> Hearing-time model (duration prediction)</h2>
            <p className="text-xs text-muted-foreground">
              Planned = the fixed table. Learned = P50 (typical) and P90 (long) from {day.history.length} past hearings, blended with the table:
              weight = n ÷ (n + 10). Currently planning with <b>{day.useLearnedDurations ? "learned times" : "the planning table"}</b>.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{recorded} recorded today · {day.history.length - recorded} simulated history</span>
        </div>
        <Stagger className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(model).map((t) => {
            const max = Math.max(t.planLong, t.p90, 1);
            return (
              <StaggerItem key={t.type} className="rounded-2xl bg-secondary/60 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold">{shortTypeName(t.type)}</span>
                  <span className="text-[11px] text-muted-foreground">n = {t.n} · trust {Math.round(t.weight * 100)}%</span>
                </div>
                <div className="mt-3 grid grid-cols-[64px_1fr_36px] items-center gap-x-2 gap-y-1.5 text-[11px]">
                  <span className="text-muted-foreground">Plan</span>
                  <GrowBar pct={(t.planShort / max) * 100} className="h-1.5 bg-white" barClassName="bg-navy/40" />
                  <span className="tabular text-right">{t.planShort}m</span>
                  <span className="font-semibold">P50</span>
                  <GrowBar pct={(t.p50 / max) * 100} className="h-1.5 bg-white" barClassName="bg-gold" delay={0.1} />
                  <span className="tabular text-right font-bold">{t.p50}m</span>
                  <span className="text-muted-foreground">Plan (long)</span>
                  <GrowBar pct={(t.planLong / max) * 100} className="h-1.5 bg-white" barClassName="bg-navy/40" />
                  <span className="tabular text-right">{t.planLong}m</span>
                  <span className="font-semibold">P90</span>
                  <GrowBar pct={(t.p90 / max) * 100} className="h-1.5 bg-white" barClassName="bg-hi-edge" delay={0.2} />
                  <span className="tabular text-right font-bold">{t.p90}m</span>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
        <p className="mt-3 text-[11px] text-muted-foreground">
          The past hearings are simulated with a fixed seed. Real court data (e.g. from the case-management system) would replace them; the method stays the same.
        </p>
      </Reveal>

      {/* ---------- Aid delivery ---------- */}
      <Reveal className="rounded-3xl bg-white p-5 ring-1 ring-border">
        <h2 className="flex items-center gap-2 font-bold"><HandHeart className="size-4 text-gold-ink" aria-hidden /> Legal-aid delivery</h2>
        <p className="text-xs text-muted-foreground">Registered → advocate assigned → first hearing → outcome, with days to get an advocate.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[
            ["Registered", aid.registered],
            ["Advocate assigned today", aid.advocateAssigned],
            ["First hearing today", aid.firstHearingToday],
            ["Outcome recorded", aid.outcomes],
          ].map(([k, v], i) => (
            <div key={k} className="relative rounded-2xl bg-secondary/60 p-4">
              <div className="text-3xl font-extrabold text-navy"><CountUp value={Number(v)} /></div>
              <div className="text-xs text-muted-foreground">{k}</div>
              <GrowBar pct={(Number(v) / Math.max(1, aid.registered)) * 100} className="mt-2 h-1.5 bg-white" barClassName="bg-gold" delay={i * 0.1} />
            </div>
          ))}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-2 font-semibold">Group</th><th className="text-right font-semibold">Cases</th><th className="text-right font-semibold">Avg days to advocate</th><th className="text-right font-semibold">Held</th><th className="text-right font-semibold">Adjourned</th></tr>
            </thead>
            <tbody>
              {[aid.overall, ...aid.byGroup].map((g, i) => (
                <tr key={g.group} className={cn("border-t border-border", i === 0 && "font-semibold")}>
                  <td className="py-2">{g.group}</td>
                  <td className="tabular text-right">{g.cases}</td>
                  <td className="tabular text-right">{g.avgDaysToAdvocate ?? "–"}</td>
                  <td className="tabular text-right">{g.held}</td>
                  <td className="tabular text-right">{g.adjourned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {aid.adjournReasons.length > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">Adjournment reasons: {aid.adjournReasons.map((a) => `${a.reason} (${a.count})`).join(" · ")}</p>
        )}
        <p className="mt-2 text-[11px] text-muted-foreground">Registration dates of simulated cases are simulated. Mark hearings held or adjourned on the cause list to fill the outcome columns.</p>
      </Reveal>

      {/* ---------- Overrides audit ---------- */}
      <Reveal className="rounded-3xl bg-white p-5 ring-1 ring-border">
        <h2 className="flex items-center gap-2 font-bold"><Gavel className="size-4 text-gold-ink" aria-hidden /> Judge / registrar overrides</h2>
        <p className="text-xs text-muted-foreground">Every override: who, when, what and why. The engine re-plans around it.</p>
        {overrides.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-secondary/60 p-3 text-sm text-muted-foreground">No overrides yet. Open a hearing on the cause list and use “Pin to top” or “Move”.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2 font-semibold">When</th><th className="font-semibold">Who</th><th className="font-semibold">What</th><th className="font-semibold">Why</th></tr></thead>
              <tbody>
                {overrides.map((e) => (
                  <tr key={e.seq} className="border-t border-border align-top">
                    <td className="tabular py-2 whitespace-nowrap">{e.timestamp ? new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : formatTime(e.at)}</td>
                    <td className="whitespace-nowrap">{e.who}</td>
                    <td className="min-w-64">{e.what}</td>
                    <td className="min-w-40 font-medium">{e.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Reveal>

      {/* ---------- Change log ---------- */}
      <Reveal className="rounded-3xl bg-white p-5 ring-1 ring-border">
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
      </Reveal>
    </div>
  );
}
