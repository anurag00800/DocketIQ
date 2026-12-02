// page.tsx — "/" the landing page for judges.
// The results numbers are COMPUTED here by the engine when the site is built
// (same fixed seed as the demo), so they can never drift from what the demo shows.

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  ClipboardPen,
  Gauge,
  Code2,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";
import { Brand, SiteFooter } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { compare, pitchScenario } from "@/lib/engine";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: ClipboardPen, title: "Register", text: "Plain-words intake. Case type and key facts detected as you type." },
  { icon: Gauge, title: "Triage", text: "0–100 urgency score, every point explained. BNSS 479 built in." },
  { icon: CalendarClock, title: "Schedule", text: "Parallel courtrooms, skill-matched advocates, no double-booking." },
  { icon: RefreshCcw, title: "Re-plan", text: "Overrun or absent advocate: one click, every change logged." },
  { icon: BarChart3, title: "Track", text: "Odia/English SMS preview, litigant view, outcomes, fairness." },
];

const TEAM = [
  { name: "Anurag Dandpat", role: "Team leader · technical lead" },
  { name: "Samriddhi Priya", role: "Team member" },
  { name: "Anurag Pradhan", role: "Team member" },
  { name: "Unnati Gupta", role: "Team member" },
  { name: "Prabin Choudhury", role: "Team member" },
];

export default function Landing() {
  const r = compare(pitchScenario());
  const m = r.manual;
  const d = r.docketiq;
  const results = [
    { label: "Average wait for urgent cases", manual: `${m.urgentWaitHours.toFixed(1)} h`, dq: `${d.urgentWaitHours.toFixed(1)} h` },
    { label: "Advocate double-bookings", manual: `${m.doubleBookings}`, dq: `${d.doubleBookings}` },
    { label: "Hearings with a skill-matched advocate", manual: `${Math.round(m.skillMatchPct)}%`, dq: `${Math.round(d.skillMatchPct)}%` },
    { label: "Idle courtroom minutes before noon", manual: `${m.idleMorningMinutes}`, dq: `${d.idleMorningMinutes}` },
    { label: "Minutes running past 4:30 PM", manual: `${m.afternoonOverrunMinutes}`, dq: `${d.afternoonOverrunMinutes}` },
  ];

  return (
    <div className="flex min-h-full flex-col">
      {/* ---------- Hero ---------- */}
      <header className="relative overflow-hidden bg-navy text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "36px 36px" }}
          aria-hidden
        />
        <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Brand dark />
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/anurag00800/DocketIQ"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/75 hover:text-white sm:flex"
            >
              <Code2 className="size-4" aria-hidden /> Code
            </a>
            <Link href="/app/list" className={cn(buttonVariants({ size: "lg" }), "bg-gold px-4 font-bold text-navy hover:bg-gold/90")}>
              Live demo
            </Link>
          </div>
        </nav>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pt-8 pb-16 md:grid-cols-[1.15fr_1fr] md:items-center md:pt-14 md:pb-20">
          <div>
            <div className="mb-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-gold px-3 py-1 text-xs font-extrabold tracking-wide text-navy">TX-LAW-01</span>
              <span className="rounded-full border border-gold/60 px-3 py-1 text-xs font-semibold text-gold">
                SOA TechXpress 2026 · Top 30
              </span>
            </div>
            <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance md:text-6xl">
              The right case, the right lawyer, <span className="text-gold">the right hour.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">
              DocketIQ helps Odisha&apos;s legal-aid desks and court registries triage cases by urgency and build
              clash-free cause lists that respect how long hearings really take. The judge always decides.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/app/list" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-gold px-6 text-base font-bold text-navy hover:bg-gold/90")}>
                Try the live demo <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link
                href="/app/register"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 border-white/30 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white")}
              >
                Register a case
              </Link>
            </div>
          </div>

          {/* The problem in 3 numbers */}
          <div className="grid gap-3">
            <Stat value="72.6%" label="of India's prisoners are undertrials" source="NCRB, Prison Statistics India 2024" />
            <Stat value="11,448" label="undertrials in custody for 5+ years (end-2022)" source="India Justice Report 2025" />
            <Stat
              value={`${m.urgentWaitHours.toFixed(1)} h → ${d.urgentWaitHours.toFixed(1)} h`}
              label="average wait for urgent cases, manual list vs DocketIQ"
              source="Our simulated 45-case day, Bhubaneswar"
              highlight
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ---------- 5-step flow ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-14" aria-labelledby="flow">
          <h2 id="flow" className="text-2xl font-extrabold tracking-tight md:text-3xl">
            How DocketIQ works
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Decision support for the District Legal Services Authority desk and the court registry, in five steps.
          </p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-border bg-white p-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-navy text-gold">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">STEP {i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                {i < STEPS.length - 1 && (
                  <ArrowRight
                    className="absolute top-1/2 -right-3 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-background text-gold lg:block"
                    aria-hidden
                  />
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Results ---------- */}
        <section className="border-y border-border bg-white" aria-labelledby="results">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-[1fr_1.3fr] md:items-center">
            <div>
              <h2 id="results" className="text-2xl font-extrabold tracking-tight md:text-3xl">
                Same 45 cases. Two cause lists.
              </h2>
              <p className="mt-3 text-muted-foreground">
                A simulated day at the Bhubaneswar (Khurda) District Court with a fixed seed, so every number is
                reproducible. Measured after a hearing overran by 40 minutes and an advocate was marked absent.
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Manual = filing order, fixed 20-minute slots, advocates in rotation, no clash check. DocketIQ rolls a
                few more routine cases to later dates because it refuses to overbook.
              </p>
              <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-ok">
                <ShieldCheck className="size-4" aria-hidden /> Computed live by the same engine the demo uses
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Measure</th>
                    <th className="px-4 py-3 text-right font-semibold">Manual</th>
                    <th className="px-4 py-3 text-right font-semibold text-navy">DocketIQ</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((row) => (
                    <tr key={row.label} className="border-t border-border">
                      <td className="px-4 py-3.5">{row.label}</td>
                      <td className="tabular px-4 py-3.5 text-right text-muted-foreground">{row.manual}</td>
                      <td className="tabular px-4 py-3.5 text-right text-lg font-extrabold text-navy">{row.dq}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ---------- Team ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-14" aria-labelledby="team">
          <h2 id="team" className="text-2xl font-extrabold tracking-tight md:text-3xl">
            Team DOCKET_IQ
          </h2>
          <p className="mt-2 text-muted-foreground">
            Institute of Technical Education and Research (ITER), Siksha &apos;O&apos; Anusandhan, Bhubaneswar
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {TEAM.map((t) => (
              <li key={t.name} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-soft text-sm font-extrabold text-gold-ink">
                  {t.name.split(" ").map((p) => p[0]).join("")}
                </span>
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-xs text-muted-foreground">{t.role}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy p-6 text-white sm:flex-row sm:items-center">
            <p className="text-lg font-semibold">See it plan a full court day in one click.</p>
            <Link href="/app/list" className={cn(buttonVariants({ size: "lg" }), "h-11 bg-gold px-5 font-bold text-navy hover:bg-gold/90")}>
              Open the cause list <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({ value, label, source, highlight }: { value: string; label: string; source: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl border p-5", highlight ? "border-gold/60 bg-gold/10" : "border-white/15 bg-white/5")}>
      <div className={cn("tabular text-3xl font-extrabold tracking-tight md:text-4xl", highlight && "text-gold")}>{value}</div>
      <div className="mt-1 text-white/85">{label}</div>
      <div className="mt-1 text-xs text-white/50">{source}</div>
    </div>
  );
}
