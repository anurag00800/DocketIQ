"use client";
// sign-in-doors.tsx — the "Who are you?" section on the landing page.
// One card per kind of user, so nobody has to type /login or /case/... by hand:
// judge (one-click read-only), legal-aid desk, registrar, and litigant (case number → own hearing).
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ClipboardPen, Eye, Landmark, Search, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { caseNumberToPath } from "@/lib/case-number";

const STAFF = [
  {
    icon: Eye,
    who: "Judge or visitor",
    what: "See the live cause list on any device. Read-only, no account needed.",
    href: "/login?as=judge",
    cta: "Judge login (one click)",
    gold: true,
  },
  {
    icon: ClipboardPen,
    who: "Legal-aid desk (DLSA)",
    what: "Register new legal-aid cases. Sign in with the email and password the court gave you.",
    href: "/login?as=desk",
    cta: "Desk sign-in",
    gold: false,
  },
  {
    icon: Landmark,
    who: "Court registrar",
    what: "Manage the day: simulate, re-plan, pin or move hearings, record outcomes.",
    href: "/login?as=registrar",
    cta: "Registrar sign-in",
    gold: false,
  },
] as const;

export function SignInDoors() {
  const router = useRouter();
  const [caseNo, setCaseNo] = useState("");

  function openCase(e: React.FormEvent) {
    e.preventDefault();
    const path = caseNumberToPath(caseNo);
    if (path) router.push(`/case/${path}`);
  }

  return (
    <section id="sign-in" className="mx-auto max-w-7xl scroll-mt-6 px-4 pt-20" aria-labelledby="doors">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold tracking-widest text-gold-ink uppercase">Sign in</p>
        <h2 id="doors" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Who are you?</h2>
        <p className="mt-3 text-muted-foreground">
          Pick your door. Or skip it: the <Link href="/app/list#tour" className="font-semibold text-navy underline-offset-4 hover:underline">90-second demo</Link> needs no login at all.
        </p>
      </div>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAFF.map((s) => (
          <li key={s.who} className="diq-lift flex flex-col rounded-2xl bg-white p-5 ring-1 ring-border">
            <span className="grid size-12 place-items-center rounded-xl bg-navy text-gold">
              <s.icon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-bold">{s.who}</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{s.what}</p>
            <Link
              href={s.href}
              className={`mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                s.gold ? "diq-shine bg-gold text-navy hover:bg-gold/90" : "bg-navy text-white hover:bg-navy/90"
              }`}
            >
              {s.cta} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </li>
        ))}

        <li className="diq-lift flex flex-col rounded-2xl bg-white p-5 ring-1 ring-border">
          <span className="grid size-12 place-items-center rounded-xl bg-navy text-gold">
            <UserRound className="size-5" aria-hidden />
          </span>
          <h3 className="mt-4 text-lg font-bold">Litigant or family</h3>
          <p className="mt-1 text-sm text-muted-foreground">Check your hearing date and time, in Odia or English. No account needed.</p>
          <form onSubmit={openCase} className="mt-4 grid flex-1 content-end gap-2">
            <label className="sr-only" htmlFor="case-no">Case number</label>
            <Input
              id="case-no"
              value={caseNo}
              onChange={(e) => setCaseNo(e.target.value)}
              placeholder="e.g. DLSA/KHD/26/1418"
              className="h-11"
              autoComplete="off"
            />
            <button type="submit" disabled={!caseNo.trim()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white transition hover:bg-navy/90 disabled:opacity-50">
              <Search className="size-4" aria-hidden /> Find my hearing
            </button>
            <p className="text-xs text-muted-foreground">
              Next you enter the last 4 digits of your phone. Demo case: <b>DLSA/KHD/26/1418</b>, code <b>5249</b>.
            </p>
          </form>
        </li>
      </ul>
    </section>
  );
}
