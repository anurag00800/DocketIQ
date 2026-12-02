"use client";
// tour.tsx — the guided 90-second demo ("Start demo") and the presenter keyboard shortcuts.
//
// The tour is a small card in the corner that tells the story step by step. Each step can be
// done by hand (free clicking always works) or with "Do it for me". The order is chosen so the
// Insights numbers match the slides exactly (the bail case is registered after the comparison).
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Keyboard, Play, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { busiestAdvocate, simulatedPhone, summarise } from "@/lib/engine";
import type { CaseInput } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { caseSlug } from "@/lib/present";
import { cn } from "@/lib/utils";

type Demo = ReturnType<typeof useDemo>;

interface Step {
  title: string;
  body: string;
  route: string;
  action?: { label: string; run: (d: Demo, go: (path: string) => void) => void };
}

const SUSHILA = "DLSA/KHD/26/1418";

function rameshInput(d: Demo): CaseInput {
  return {
    id: `DLSA/${d.court === "BBSR" ? "KHD" : "CTC"}/26/${1400 + d.day.nextIndex}`,
    name: "Ramesh Majhi",
    court: d.court,
    type: "bail",
    custodyDays: 420,
    maxSentenceYears: 3,
    firstTimeOffender: false,
    punishableByDeathOrLife: false,
    ageMonths: 14,
    longHearing: false,
    flags: { scst: true, bpl: true, woman: false, child: false, senior: false, disability: false },
    filed: d.day.nextIndex,
    text: "My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years. We are tribal and have a BPL card.",
    registeredDaysAgo: 0,
  };
}

/** The first hearing that hasn't finished yet (what the "overran" button picks too). */
function firstUpcoming(d: Demo) {
  return d.day.scheduled
    .filter((h) => d.day.cases.find((c) => c.id === h.caseId)?.status === "listed" && h.end > d.clock)
    .sort((a, b) => a.start - b.start || a.room - b.room)[0];
}

export function runOverrun(d: Demo) {
  const h = firstUpcoming(d);
  if (!h) return toast("No hearings left to run today.");
  const e = d.overrun(h.caseId, 40);
  if (e) toast.success(`Hearing overran +40 min: ${summarise(e.changes).retimed} hearings re-timed, urgent cases still first.`);
}
export function runAbsent(d: Demo) {
  const name = busiestAdvocate(d.day);
  if (!name) return;
  const e = d.absent(name);
  if (e) toast.success(`${name} absent: ${summarise(e.changes).reassigned} cases re-assigned, no clashes.`);
}
export function runSimulate(d: Demo) {
  const { added } = d.simulate(45);
  if (added) toast.success("Simulated a full day: 45 cases planned across 3 courtrooms.");
  else toast("The day already has 45 cases. Press R to reset.");
}

const STEPS: Step[] = [
  {
    title: "The 90-second story",
    body: "A morning at the Bhubaneswar District Court. 19 legal-aid cases are already triaged and planned across 3 courtrooms. No lawyer is in two places at once.",
    route: "/app/list",
    action: { label: "Reset to the morning list", run: (d) => d.reset() },
  },
  {
    title: "1 · A full day arrives",
    body: "45 cases. Urgent ones go first, every advocate's skill matches the case, and anything that can't fit without overbooking rolls to a later date.",
    route: "/app/list",
    action: { label: "Simulate full day", run: (d) => runSimulate(d) },
  },
  {
    title: "2 · A hearing overruns",
    body: "The first hearing runs 40 minutes long. Hearings already underway stay put; everything after re-plans itself and every move is logged.",
    route: "/app/list",
    action: { label: "Make it overrun", run: (d) => runOverrun(d) },
  },
  {
    title: "3 · An advocate doesn't come",
    body: "The busiest advocate is marked absent. Their hearings get another skill-matched advocate or a new time, still with zero clashes.",
    route: "/app/list",
    action: { label: "Mark absent", run: (d) => runAbsent(d) },
  },
  {
    title: "4 · Manual list vs DocketIQ",
    body: "Same 45 cases, even after both disruptions: urgent cases wait far less, no double-bookings, every hearing skill-matched. All computed, nothing typed in.",
    route: "/app/insights",
  },
  {
    title: "5 · A new bail case",
    body: "The family says, in plain words: “jail for 14 months, theft, maximum 3 years, tribal, BPL card.” DocketIQ reads it, scores it High, and slots it near the top.",
    route: "/app/register",
    action: {
      label: "Register it",
      run: (d, go) => {
        const input = rameshInput(d);
        const e = d.register(input);
        if (e) {
          d.setHighlight(input.id);
          toast.success("Registered Ramesh Majhi. Watch where he lands.");
          go("/app/list");
        }
      },
    },
  },
  {
    title: "6 · What the litigant sees",
    body: `A simple card on the phone, in Odia, opened with the last 4 digits of the registered mobile. For Sushila Nayak, type ${simulatedPhone(SUSHILA).slice(-4)}.`,
    route: "/app/list",
    action: { label: "Open litigant view", run: () => window.open(`/case/${caseSlug(SUSHILA)}`, "_blank") },
  },
  {
    title: "That's DocketIQ",
    body: "Decision support for the legal-aid desk and the registry. The judge always decides. Press ? anytime for presenter shortcuts.",
    route: "/app/insights",
  },
];

const KEY = "docketiq:tour";

export function DemoTour() {
  const demo = useDemo();
  const router = useRouter();
  const path = usePathname();
  const [step, setStep] = useState<number | null>(() => {
    try {
      const v = sessionStorage.getItem(KEY);
      return v === null ? null : Number(v);
    } catch {
      return null;
    }
  });
  const [help, setHelp] = useState(false);

  const save = (n: number | null) => {
    setStep(n);
    try {
      if (n === null) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, String(n));
    } catch {
      /* ignore */
    }
  };

  const goTo = useCallback(
    (n: number) => {
      const s = STEPS[n];
      save(n);
      if (s && path !== s.route) router.push(s.route);
    },
    [path, router],
  );

  /** Start the tour. A read-only viewer is switched to Demo mode so every step works. */
  const start = useCallback(() => {
    if (!demo.can("simulate")) {
      demo.setMode("demo");
      toast("The guided demo runs in Demo mode on this device (your Live list is untouched).");
    }
    goTo(0);
  }, [demo, goTo]);

  // A link with #tour (from the landing page) starts the tour.
  useEffect(() => {
    if (window.location.hash === "#tour") {
      history.replaceState(null, "", window.location.pathname);
      queueMicrotask(start);
    }
  }, [start]);

  // Presenter shortcuts: R reset · S simulate · O overrun · A absent · I insights · ? help.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const k = e.key.toLowerCase();
      if (k === "?" || (k === "/" && e.shiftKey)) setHelp((h) => !h);
      else if (k === "r") { demo.reset(); toast("Demo reset to the seeded morning list."); }
      else if (k === "s") runSimulate(demo);
      else if (k === "o") runOverrun(demo);
      else if (k === "a") runAbsent(demo);
      else if (k === "i") router.push("/app/insights");
      else if (k === "l") router.push("/app/list");
      else if (k === "g") router.push("/app/register");
      else if (k === "escape" && step !== null) save(null);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demo, router, step]);

  const s = step !== null ? STEPS[step] : null;

  return (
    <>
      <AnimatePresence>
        {s ? (
          <motion.aside
            key="tour"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="fixed inset-x-3 bottom-3 z-40 rounded-3xl bg-navy p-5 text-white shadow-2xl shadow-navy/40 ring-1 ring-white/10 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]"
            role="dialog"
            aria-label="Guided demo"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-gold uppercase">
                <Sparkles className="size-3.5" aria-hidden /> Guided demo · {step! + 1}/{STEPS.length}
              </div>
              <button type="button" onClick={() => save(null)} className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close the guided demo">
                <X className="size-4" />
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                <h2 className="mt-2 text-lg font-extrabold">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-white/80">{s.body}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-3 flex gap-1" aria-hidden>
              {STEPS.map((_, i) => (
                <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= step! ? "bg-gold" : "bg-white/15")} />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="ghost" className="h-9 rounded-xl text-white hover:bg-white/10 hover:text-white" disabled={step === 0} onClick={() => goTo(step! - 1)}>
                <ArrowLeft aria-hidden /> Back
              </Button>
              {s.action && (
                <Button className="diq-shine h-9 rounded-xl bg-gold font-bold text-navy hover:bg-gold/90"
                  onClick={() => s.action!.run(demo, (p) => router.push(p))}>
                  <Play aria-hidden /> {s.action.label}
                </Button>
              )}
              {step! < STEPS.length - 1 ? (
                <Button variant="outline" className="ml-auto h-9 rounded-xl border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => goTo(step! + 1)}>
                  Next <ArrowRight aria-hidden />
                </Button>
              ) : (
                <Button variant="outline" className="ml-auto h-9 rounded-xl border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => save(null)}>
                  Finish
                </Button>
              )}
            </div>
          </motion.aside>
        ) : (
          <motion.div key="start" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
            <button type="button" onClick={start}
              className="diq-shine flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-navy/30 ring-1 ring-white/10 hover:bg-navy-2">
              <Play className="size-4 text-gold" aria-hidden /> Start demo
            </button>
            <button type="button" onClick={() => setHelp(true)} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-md ring-1 ring-border hover:bg-secondary" aria-label="Presenter shortcuts (?)">
              <Keyboard className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Presenter shortcuts</DialogTitle>
            <DialogDescription>Press a key anywhere in the app (not while typing).</DialogDescription>
          </DialogHeader>
          <ul className="grid gap-2 text-sm">
            {[
              ["R", "Reset to the seeded morning list"],
              ["S", "Simulate full day (45 cases)"],
              ["O", "First hearing overran +40 min"],
              ["A", "Busiest advocate absent"],
              ["I", "Open Insights"],
              ["L", "Open the cause list"],
              ["G", "Open Register"],
              ["?", "Show / hide this list"],
              ["Esc", "Close the guided demo"],
            ].map(([k, v]) => (
              <li key={k} className="flex items-center gap-3">
                <kbd className="grid h-7 min-w-7 place-items-center rounded-lg bg-secondary px-2 font-mono text-xs font-bold ring-1 ring-border">{k}</kbd>
                {v}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
