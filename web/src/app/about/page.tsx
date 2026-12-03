// /about — the problem, our approach, the architecture, what is built vs planned, sources, team.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleDashed, ExternalLink } from "lucide-react";
import { ArchitectureDiagram } from "@/components/architecture";
import { Brand, SiteFooter } from "@/components/brand";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { compare, pitchScenario } from "@/lib/engine";

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/about" },
  description: "How DocketIQ works: problem, approach, architecture, what is built and what is planned, data sources and team.",
};

const BUILT = [
  "Plain-words intake with case-type detection and number extraction",
  "Urgency triage 0–100 with reasons, incl. BNSS 479 (half / one-third for first-time offenders; death or life excluded)",
  "Greedy scheduler: parallel courtrooms, skill-matched advocates, no double-booking, lunch, buffers, 330-min cap",
  "30-minute travel gap between court buildings",
  "One-click re-planning for overruns and absent advocates, with a from → to change log",
  "Judge / registrar overrides (pin, move) with required reason and audit",
  "Duration prediction: P50 / P90 per case type, blended with the planning table, learning from held hearings",
  "Manual list vs DocketIQ metrics, fairness by group, aid-delivery tracking",
  "Odia / English SMS preview and litigant view (case number + last 4 phone digits)",
  "CSV export and import with row-by-row errors",
  "Live mode on Supabase: roles enforced by Row Level Security, realtime boards, judge login, offline fallback",
  "Installable, offline-ready web app; guided demo and presenter shortcuts",
];

const PLANNED = [
  "Real SMS (needs DLT registration in India) and OTP for the litigant view",
  "Hearing times learned from real court data (eCourts / CIS exports) instead of simulated history",
  "Integration with the court's case-management system and NALSA / DLSA records",
  "Pilot with one District Legal Services Authority; feedback from registrars and judges",
];

const SOURCES = [
  { label: "NCRB · Prison Statistics India (share of undertrial prisoners)", href: "https://www.ncrb.gov.in/" },
  { label: "India Justice Report 2025 (undertrials in custody 5+ years)", href: "https://indiajusticereport.org/" },
  { label: "Bharatiya Nagarik Suraksha Sanhita, 2023 · Section 479 (India Code)", href: "https://www.indiacode.nic.in/" },
  { label: "National Legal Services Authority (legal aid, helpline 15100)", href: "https://nalsa.gov.in/" },
  { label: "eCourts Services (cause lists and case status)", href: "https://ecourts.gov.in/" },
  { label: "Digital Personal Data Protection Act, 2023 (MeitY)", href: "https://www.meity.gov.in/" },
];

const TEAM = ["Anurag Dandpat (leader)", "Samriddhi Priya", "Anurag Pradhan", "Unnati Gupta", "Prabin Choudhury"];

export default function AboutPage() {
  const r = compare(pitchScenario());
  return (
    <div className="flex min-h-full flex-col">
      <header className="bg-navy text-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Brand dark />
          <Link href="/app/list" className="rounded-xl bg-gold px-4 py-2 text-sm font-bold text-navy">Open the demo</Link>
        </nav>
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-14">
          <p className="text-sm font-bold tracking-widest text-gold uppercase">About DocketIQ · TX-LAW-01</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight md:text-5xl">Decision support for fair, clash-free cause lists.</h1>
          <p className="mt-4 max-w-2xl text-white/75">
            Built by Team DOCKET_IQ (ITER, Siksha &apos;O&apos; Anusandhan) for SOA TechXpress 2026. Law · Operations Research · Data Science.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-16 px-4 py-14">
        <Reveal>
          <section className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-extrabold">The problem</h2>
              <p className="mt-3 text-muted-foreground">
                Legal-aid allocation in Odisha&apos;s district courts is manual. Nobody measures urgency, matches complexity to an available lawyer,
                or tracks whether aid was delivered. The results are repeated adjournments, long detention, and access gaps for SC/ST and BPL
                litigants. Cause lists ignore how long hearings really take, so courtrooms idle in the morning and overflow in the afternoon.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">Our approach</h2>
              <p className="mt-3 text-muted-foreground">
                A transparent urgency score (every point explained) feeds a greedy scheduler that respects real constraints: parallel rooms,
                advocate skills and workload, lunch, buffers and walking time between buildings. When the day goes wrong, one click re-plans only
                the future and logs every change. The bench can override anything, with a reason. On a simulated 45-case day the urgent-case wait
                drops from <b>{r.manual.urgentWaitHours.toFixed(1)} h to {r.docketiq.urgentWaitHours.toFixed(1)} h</b> with{" "}
                <b>{r.docketiq.doubleBookings} double-bookings</b>.
              </p>
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section>
            <h2 className="text-2xl font-extrabold">Architecture</h2>
            <p className="mt-2 text-muted-foreground">Thin screens, a tested engine, and one data interface with two plugs.</p>
            <div className="mt-6 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-border md:p-6">
              <ArchitectureDiagram />
            </div>
          </section>
        </Reveal>

        <section className="grid gap-6 md:grid-cols-2">
          <Reveal className="rounded-3xl bg-white p-6 ring-1 ring-border">
            <h2 className="text-xl font-extrabold">Built and working</h2>
            <Stagger as="ul" className="mt-4 space-y-2.5 text-sm">
              {BUILT.map((b) => (
                <StaggerItem key={b} as="li" className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />{b}</StaggerItem>
              ))}
            </Stagger>
          </Reveal>
          <Reveal delay={0.1} className="rounded-3xl bg-white p-6 ring-1 ring-border">
            <h2 className="text-xl font-extrabold">Planned</h2>
            <Stagger as="ul" className="mt-4 space-y-2.5 text-sm">
              {PLANNED.map((b) => (
                <StaggerItem key={b} as="li" className="flex gap-2.5"><CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />{b}</StaggerItem>
              ))}
            </Stagger>
            <p className="mt-6 rounded-2xl bg-gold-soft p-4 text-sm text-gold-ink">
              <b>Honesty note:</b> all cases, names, phone numbers and past hearing times in the demo are simulated with a fixed seed. Hearing times are
              estimates until learned from court data. SMS is a preview only.
            </p>
          </Reveal>
        </section>

        <Reveal>
          <section>
            <h2 className="text-2xl font-extrabold">Data sources and references</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {SOURCES.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 text-sm font-medium ring-1 ring-border transition hover:ring-gold">
                    {s.label} <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>

        <Reveal>
          <section className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-navy p-8 text-white md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold">Team DOCKET_IQ</h2>
              <p className="mt-1 text-white/75">{TEAM.join(" · ")}</p>
            </div>
            <Link href="/app/list#tour" className="diq-shine inline-flex h-12 items-center gap-2 rounded-xl bg-gold px-6 font-bold text-navy">
              Start the 90-second demo <ArrowRight className="size-5" aria-hidden />
            </Link>
          </section>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}
