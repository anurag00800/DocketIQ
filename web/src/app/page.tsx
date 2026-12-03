// page.tsx — "/" the landing page for judges.
// Every number and the living cause-list are COMPUTED here by the engine when the site
// is built (same fixed seed as the demo), so they can never drift from what the demo shows.

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarClock, ClipboardPen, Code2, Gauge, LogIn, PlayCircle, RefreshCcw, ShieldCheck } from "lucide-react";
import { Brand, SiteFooter } from "@/components/brand";
import { HeroBoard } from "@/components/hero-board";
import { SignInDoors } from "@/components/sign-in-doors";
import { VideoTour } from "@/components/video-tour";
import type { HeroBlock } from "@/components/hero-board";
import { CountUp, GrowBar, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { TypingDemo } from "@/components/typing-demo";
import type { TypingExample } from "@/components/typing-demo";
import {
  COURTS,
  caseType,
  compare,
  createDemoDay,
  detect,
  diffDays,
  makeCaseRecord,
  overrun,
  pitchScenario,
  summarise,
} from "@/lib/engine";
import type { CaseInput, DayState } from "@/lib/engine";

// Search engines: this page is the official home of DocketIQ (canonical link), and the JSON-LD
// block below tells Google the site name, so a search for "DocketIQ" can show it by name.
export const metadata: Metadata = { alternates: { canonical: "/" } };

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: "DocketIQ", alternateName: ["Docket IQ", "DocketIQ TX-LAW-01"], url: "https://docket-iq-psi.vercel.app/" },
    {
      "@type": "WebApplication",
      name: "DocketIQ",
      url: "https://docket-iq-psi.vercel.app/",
      applicationCategory: "GovernmentApplication",
      operatingSystem: "Any (web browser)",
      description:
        "Legal-aid case triage and dynamic cause-list scheduling for Odisha's district courts. Built by Team DOCKET_IQ (ITER, SOA) for SOA TechXpress 2026. All cases shown are simulated.",
      sameAs: ["https://github.com/anurag00800/DocketIQ"],
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
  ],
};

const STEPS = [
  { icon: ClipboardPen, title: "Register", text: "Plain-words intake. Case type and key facts detected as you type." },
  { icon: Gauge, title: "Triage", text: "0–100 urgency score. Every point explained. BNSS 479 built in." },
  { icon: CalendarClock, title: "Schedule", text: "Parallel courtrooms, skill-matched advocates, zero double-booking." },
  { icon: RefreshCcw, title: "Re-plan", text: "Overrun or absent advocate: one click, every change logged." },
  { icon: BarChart3, title: "Track", text: "Odia/English SMS preview, litigant view, outcomes, fairness." },
];

const TEAM = [
  { name: "Anurag Dandpat", role: "Team leader · tech lead" },
  { name: "Samriddhi Priya", role: "Team member" },
  { name: "Anurag Pradhan", role: "Team member" },
  { name: "Unnati Gupta", role: "Team member" },
  { name: "Prabin Choudhury", role: "Team member" },
];

/** The mini cause-list: the seeded morning list, then the first hearing overruns. */
function heroData() {
  const before = createDemoDay("BBSR");
  const first = before.scheduled.slice().sort((a, b) => a.start - b.start)[0];
  const after = overrun(before, first.caseId, 40);
  const blocks = (d: DayState): HeroBlock[] =>
    d.scheduled.map((h) => {
      const c = d.cases.find((x) => x.id === h.caseId)!;
      return { id: c.id, room: h.room, start: h.start, end: h.end, level: c.triage.level, first: c.name.split(" ")[0], score: c.triage.score };
    });
  return {
    rooms: COURTS.BBSR.rooms.map((r) => r.name),
    before: blocks(before),
    after: blocks(after),
    overrunId: first.caseId,
    retimed: summarise(diffDays(before, after)).retimed,
  };
}

/** Typing demo examples, run through the real detect() + triage(). */
function typingExamples(): TypingExample[] {
  const base: Omit<CaseInput, "text" | "type" | "custodyDays" | "maxSentenceYears"> = {
    id: "X", name: "X", court: "BBSR", firstTimeOffender: false, punishableByDeathOrLife: false, ageMonths: 0,
    longHearing: false, filed: 0, flags: { scst: false, bpl: false, woman: false, child: false, senior: false, disability: false },
  };
  const samples: { text: string; flags?: Partial<CaseInput["flags"]>; ageMonths?: number }[] = [
    { text: "My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years.", flags: { scst: true, bpl: true } },
    { text: "My husband stopped giving kharcha for me and our two children since last year.", flags: { woman: true, bpl: true }, ageMonths: 13 },
    { text: "The truck hit my father's bike. He was badly injured and we need compensation.", flags: { senior: true } },
  ];
  return samples.map((s) => {
    const d = detect(s.text);
    const input: CaseInput = {
      ...base,
      text: s.text,
      type: d.type ?? "bail",
      custodyDays: d.extracted.custodyDays ?? 0,
      maxSentenceYears: d.extracted.maxSentenceYears ?? 0,
      ageMonths: s.ageMonths ?? 0,
      flags: { ...base.flags, ...s.flags },
    };
    const t = makeCaseRecord(input).triage;
    const top = t.reasons.slice().sort((a, b) => b.points - a.points)[0];
    return { text: s.text, typeName: caseType(input.type).name, matched: d.matched, score: t.score, level: t.level, topReason: `${top.text} +${top.points}` };
  });
}

export default function Landing() {
  const r = compare(pitchScenario());
  const m = r.manual;
  const d = r.docketiq;
  const hero = heroData();
  const results = [
    { label: "Average wait for urgent cases", manual: m.urgentWaitHours, dq: d.urgentWaitHours, unit: " h", decimals: 1 },
    { label: "Advocate double-bookings", manual: m.doubleBookings, dq: d.doubleBookings, unit: "", decimals: 0 },
    { label: "Advocate travel conflicts between buildings", manual: m.travelConflicts, dq: d.travelConflicts, unit: "", decimals: 0 },
    { label: "Minutes running past 4:30 PM", manual: m.afternoonOverrunMinutes, dq: d.afternoonOverrunMinutes, unit: "", decimals: 0 },
  ];

  return (
    <div className="flex min-h-full flex-col">
      {/* ---------- Hero ---------- */}
      <header className="relative overflow-hidden bg-navy text-white">
        <div className="diq-glow pointer-events-none absolute -top-40 -left-32 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.28),transparent_65%)]" aria-hidden />
        <div className="diq-glow-slow pointer-events-none absolute -right-40 -bottom-56 size-[40rem] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.22),transparent_65%)]" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "40px 40px", maskImage: "radial-gradient(ellipse at center, black 40%, transparent 80%)" }}
          aria-hidden
        />
        <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Brand dark />
          <div className="flex items-center gap-2">
            <Link href="/about" className="hidden rounded-lg px-3 py-2 text-sm text-white/70 transition-colors hover:text-white sm:block">About</Link>
            <a href="https://github.com/anurag00800/DocketIQ" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/70 transition-colors hover:text-white sm:flex">
              <Code2 className="size-4" aria-hidden /> Code
            </a>
            <a href="#sign-in" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 whitespace-nowrap sm:px-3 text-sm font-semibold text-white/85 ring-1 ring-white/15 transition hover:bg-white/10 hover:text-white">
              <LogIn className="size-4" aria-hidden /> Sign in
            </a>
            <Link href="/app/list" className="shrink-0 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold whitespace-nowrap sm:px-4 text-white ring-1 ring-white/15 transition hover:bg-white/15">
              Open the demo
            </Link>
          </div>
        </nav>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pt-6 pb-24 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-12 lg:pb-32">
          <div>
            <div className="diq-rise">
              <div className="mb-6 flex flex-wrap gap-2">
                <span className="rounded-full bg-gold px-3 py-1 text-xs font-extrabold tracking-wide text-navy">TX-LAW-01</span>
                <span className="rounded-full border border-gold/50 px-3 py-1 text-xs font-semibold text-gold">SOA TechXpress 2026 · Top 30</span>
              </div>
            </div>
            <div className="diq-rise" style={{ animationDelay: "60ms" }}>
              <h1 className="text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-balance md:text-6xl xl:text-7xl">
                Justice shouldn&apos;t wait in <span className="relative whitespace-nowrap text-gold">the queue.<svg className="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden><path d="M2 9 C 50 2, 150 2, 198 8" stroke="#E0A526" strokeWidth="3" fill="none" strokeLinecap="round" /></svg></span>
              </h1>
            </div>
            <div className="diq-rise" style={{ animationDelay: "120ms" }}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
                DocketIQ triages legal-aid cases by urgency and builds clash-free cause lists for Odisha&apos;s district courts, so the
                undertrial who has waited longest is heard first. The judge always decides.
              </p>
            </div>
            <div className="diq-rise" style={{ animationDelay: "180ms" }}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/app/register" className="diq-shine group inline-flex h-12 items-center gap-2 rounded-xl bg-gold px-6 text-base font-bold text-navy shadow-lg shadow-gold/20 transition hover:shadow-gold/40">
                  Register a case <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
                <Link href="/app/list#tour" className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-base font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10">
                  Start the 90-second demo
                </Link>
                <a href="#video" className="inline-flex h-12 items-center gap-2 rounded-xl px-4 text-base font-semibold text-white/80 transition hover:text-white">
                  <PlayCircle className="size-5 text-gold" aria-hidden /> Watch the video
                </a>
              </div>
            </div>
          </div>
          <Reveal delay={0.2} y={24}>
            <HeroBoard {...hero} />
          </Reveal>
        </div>
      </header>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
      <main className="flex-1">
        {/* ---------- The problem in 3 numbers ---------- */}
        <section className="relative z-10 mx-auto -mt-14 max-w-6xl px-4" aria-label="The problem in numbers">
          <Stagger className="grid gap-3 rounded-3xl border border-border bg-white p-3 shadow-xl shadow-navy/10 md:grid-cols-3">
            <StaggerItem className="rounded-2xl p-5">
              <div className="text-4xl font-extrabold tracking-tight text-navy md:text-5xl"><CountUp value={72.6} decimals={1} suffix="%" /></div>
              <p className="mt-1 text-muted-foreground">of India&apos;s prisoners are undertrials</p>
              <p className="mt-1 text-xs text-muted-foreground">NCRB, Prison Statistics India 2024</p>
            </StaggerItem>
            <StaggerItem className="rounded-2xl p-5">
              <div className="text-4xl font-extrabold tracking-tight text-navy md:text-5xl"><CountUp value={11448} /></div>
              <p className="mt-1 text-muted-foreground">undertrials in custody for 5+ years (end-2022)</p>
              <p className="mt-1 text-xs text-muted-foreground">India Justice Report 2025</p>
            </StaggerItem>
            <StaggerItem className="rounded-2xl bg-gold-soft p-5">
              <div className="text-4xl font-extrabold tracking-tight text-gold-ink md:text-5xl">
                <CountUp value={m.urgentWaitHours} decimals={1} suffix="h" /> <span className="text-2xl">→</span> <CountUp value={d.urgentWaitHours} decimals={1} suffix="h" />
              </div>
              <p className="mt-1 text-gold-ink">urgent-case wait, manual list vs DocketIQ</p>
              <p className="mt-1 text-xs text-gold-ink">Simulated 45-case day, Bhubaneswar · computed by our engine</p>
            </StaggerItem>
          </Stagger>
        </section>

        {/* ---------- Sign-in doors: judge, desk, registrar, litigant ---------- */}
        <SignInDoors />

        {/* ---------- Video tour (plays only when clicked) ---------- */}
        <VideoTour />

        {/* ---------- 5-step flow ---------- */}
        <section className="mx-auto max-w-7xl px-4 pt-20 pb-16" aria-labelledby="flow">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-widest text-gold-ink uppercase">How it works</p>
            <h2 id="flow" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Five steps. One fair cause list.</h2>
            <p className="mt-3 text-muted-foreground">Decision support for the District Legal Services Authority desk and the court registry.</p>
          </Reveal>
          <div className="relative mt-12">
            <div className="absolute top-7 right-[10%] left-[10%] hidden h-0.5 bg-gradient-to-r from-gold/0 via-gold/60 to-gold/0 lg:block" aria-hidden />
            <Stagger as="ol" className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {STEPS.map((s, i) => (
                <StaggerItem key={s.title} as="li" className="diq-lift rounded-2xl bg-white p-5 text-center ring-1 ring-border">
                  <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-navy text-gold shadow-lg shadow-navy/20">
                    <s.icon className="size-6" aria-hidden />
                  </span>
                  <div className="mt-4 text-[11px] font-bold tracking-widest text-muted-foreground">STEP {i + 1}</div>
                  <h3 className="mt-1 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* ---------- Try it ---------- */}
        <section className="mx-auto max-w-5xl px-4 pb-20" aria-labelledby="try">
          <Reveal className="mb-6 text-center">
            <h2 id="try" className="text-3xl font-extrabold tracking-tight md:text-4xl">Just say what happened.</h2>
            <p className="mt-2 text-muted-foreground">No forms, no legal words. DocketIQ understands, scores and explains.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <TypingDemo examples={typingExamples()} />
          </Reveal>
        </section>

        {/* ---------- Results ---------- */}
        <section className="bg-navy text-white" aria-labelledby="results">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <Reveal>
              <p className="text-sm font-bold tracking-widest text-gold uppercase">Results</p>
              <h2 id="results" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Same 45 cases. Two cause lists.</h2>
              <p className="mt-4 text-white/70">
                A simulated day at the Bhubaneswar (Khurda) District Court with a fixed seed, measured after a hearing overran by 40 minutes
                and an advocate was marked absent. Manual = filing order, fixed 20-minute slots, advocates in rotation, no clash check.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-sm font-semibold text-emerald-300">
                <ShieldCheck className="size-4" aria-hidden /> Computed by the same engine the demo uses
              </p>
            </Reveal>
            <Stagger className="grid gap-3">
              {results.map((row) => {
                const max = Math.max(row.manual, row.dq, 0.0001);
                return (
                  <StaggerItem key={row.label} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm text-white/80">{row.label}</span>
                      <span className="text-2xl font-extrabold text-gold"><CountUp value={row.dq} decimals={row.decimals} suffix={row.unit} /></span>
                    </div>
                    <div className="mt-3 grid grid-cols-[72px_1fr_56px] items-center gap-3 text-xs">
                      <span className="text-white/50">Manual</span>
                      <GrowBar pct={(row.manual / max) * 100} className="bg-white/10" barClassName="bg-white/40" />
                      <span className="tabular text-right text-white/60">{row.manual.toFixed(row.decimals)}{row.unit}</span>
                      <span className="text-white/80">DocketIQ</span>
                      <GrowBar pct={(row.dq / max) * 100} className="bg-white/10" barClassName="bg-gold" delay={0.2} />
                      <span className="tabular text-right font-bold text-gold">{row.dq.toFixed(row.decimals)}{row.unit}</span>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* ---------- Team ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-20" aria-labelledby="team">
          <Reveal className="text-center">
            <h2 id="team" className="text-3xl font-extrabold tracking-tight md:text-4xl">Team DOCKET_IQ</h2>
            <p className="mt-2 text-muted-foreground">Institute of Technical Education and Research (ITER), Siksha &apos;O&apos; Anusandhan, Bhubaneswar</p>
          </Reveal>
          <Stagger as="ul" className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {TEAM.map((t) => (
              <StaggerItem key={t.name} as="li" className="diq-lift flex flex-col items-center rounded-2xl bg-white p-5 text-center ring-1 ring-border">
                <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-gold to-[#F5D27A] text-base font-extrabold text-navy">
                  {t.name.split(" ").map((p) => p[0]).join("")}
                </span>
                <span className="mt-3 font-semibold">{t.name}</span>
                <span className="text-xs text-muted-foreground">{t.role}</span>
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal delay={0.1}>
            <div className="relative mt-14 overflow-hidden rounded-3xl bg-navy p-8 text-white md:p-10">
              <div className="diq-glow pointer-events-none absolute -top-24 -right-20 size-80 rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.35),transparent_65%)]" aria-hidden />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="text-2xl font-extrabold md:text-3xl">Plan a full court day in one click.</p>
                  <p className="mt-1 text-white/70">Then break it on purpose: overrun a hearing, mark an advocate absent. Watch it heal.</p>
                </div>
                <Link href="/app/list" className="diq-shine inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-gold px-6 font-bold text-navy">
                  Open the cause list <ArrowRight className="size-5" aria-hidden />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
