"use client";
// cause-list.tsx — the cause-list screen: toolbar, summary, animated board, tables, change log.
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Brain, CalendarPlus, Download, History, RotateCcw, ShieldAlert, ShieldCheck, Timer, Upload, UserX } from "lucide-react";
import { toast } from "sonner";
import { CountUp } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { UrgencyChip } from "@/components/urgency";
import {
  ADVOCATES,
  BUFFER,
  COURTS,
  busiestAdvocate,
  causeListCsv,
  countDoubleBookings,
  countTravelConflicts,
  formatTime,
  minutesFor,
  summarise,
} from "@/lib/engine";
import type { DayState, Hearing, Slot } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { fmtDate, hearingDate, roomShort, shortTypeName, today } from "@/lib/present";
import { cn } from "@/lib/utils";
import { Board } from "./board";
import { CaseSheet } from "./case-sheet";
import { CsvImportDialog } from "./csv-dialog";

/** Pairs of hearings in the same room that overlap (including the buffer). Should be 0. */
function roomClashes(list: Hearing[]): number {
  let n = 0;
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.room === b.room && a.start < b.end + BUFFER && b.start < a.end + BUFFER) n++;
    }
  return n;
}

function downloadCsv(day: DayState) {
  const date = today();
  const label = date.toISOString().slice(0, 10);
  const blob = new Blob([causeListCsv(day, label)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cause-list-${day.court}-${label}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CauseList() {
  const demo = useDemo();
  const { day, clock, court, flash, highlight, setHighlight } = demo;
  const [open, setOpen] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "overrun" | "absent" | "import">(null);
  const [logOpen, setLogOpen] = useState(false);
  const [showActual, setShowActual] = useState(true);

  const byId = useMemo(() => new Map(day.cases.map((c) => [c.id, c])), [day]);
  const clashes = countDoubleBookings(day.scheduled) + roomClashes(day.scheduled) + countTravelConflicts(day.scheduled, day.court);
  const high = day.scheduled.filter((h) => byId.get(h.caseId)?.triage.level === "high").length;
  const skill = day.scheduled.length ? Math.round((day.scheduled.filter((h) => h.skillMatch).length / day.scheduled.length) * 100) : 0;
  const heldWithMinutes = day.cases.filter((c) => c.status === "held" && c.actualMinutes);

  function simulate() {
    const { added } = demo.simulate(45);
    if (added === 0) toast("The day already has 45 or more cases. Reset the demo to start again.");
    else toast.success(`Simulated a full day: 45 cases planned across ${COURTS[court].rooms.length} courtrooms.`);
  }
  function reset() {
    demo.reset();
    setOpen(null);
    toast("Demo reset to the seeded morning list.");
  }
  function setLearned(on: boolean) {
    const e = demo.setLearned(on);
    if (e) toast.success(on ? "Planning with learned hearing times (P50 / P90)." : "Planning with the fixed planning table.");
  }

  return (
    <div className="space-y-5">
      {/* Title + toolbar */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight">Today&apos;s cause list</h1>
          <p className="text-sm text-muted-foreground">
            {COURTS[court].name} · {fmtDate(today())} · 10:30 AM–4:30 PM, lunch 1:30–2:00
          </p>
        </motion.div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button onClick={simulate} className="diq-shine h-10 rounded-xl bg-navy px-4" disabled={!demo.can("simulate")}>
            <CalendarPlus aria-hidden /> Simulate full day (45 cases)
          </Button>
          <Button variant="outline" className="h-10 rounded-xl" onClick={() => setDialog("overrun")} disabled={!day.scheduled.length || !demo.can("overrun")}>
            <Timer aria-hidden /> Hearing overran
          </Button>
          <Button variant="outline" className="h-10 rounded-xl" onClick={() => setDialog("absent")} disabled={!demo.can("absent")}>
            <UserX aria-hidden /> Advocate absent
          </Button>
          <Button variant="outline" className="h-10 rounded-xl" onClick={() => setLogOpen(true)}>
            <History aria-hidden /> Log <span className="tabular rounded-full bg-gold-soft px-1.5 text-xs font-bold text-gold-ink">{day.log.length}</span>
          </Button>
          <Button variant="ghost" className="h-10 rounded-xl" onClick={reset} disabled={!demo.can("reset")}>
            <RotateCcw aria-hidden /> Reset demo
          </Button>
        </div>
      </div>

      {demo.mode === "live" && demo.access !== "registrar" && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-2 rounded-2xl bg-lo-soft px-4 py-2.5 text-sm text-lo">
          <b>{demo.access === "desk" ? "Legal-aid desk:" : "Read-only view:"}</b>
          {demo.access === "desk" ? "you can register cases; re-planning and overrides are for the registry." : "this list updates live. Sign in as desk or registrar to make changes."}
        </motion.div>
      )}

      {/* Summary strip: every claim here is computed from the plan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat value={day.scheduled.length} label="hearings listed" />
        <Stat value={high} label="high urgency" tone="hi" />
        <Stat value={day.overflow.length} label="rolled to later dates" />
        <Stat value={skill} suffix="%" label="skill-matched" />
        <motion.div layout className={cn("flex items-center gap-2.5 rounded-2xl p-3.5 ring-1", clashes === 0 ? "bg-ok-soft text-ok ring-ok/20" : "bg-hi-soft text-hi ring-hi/20")}>
          {clashes === 0 ? <ShieldCheck className="size-6 shrink-0" aria-hidden /> : <ShieldAlert className="size-6 shrink-0" aria-hidden />}
          <div className="leading-tight">
            <div className="font-extrabold">{clashes === 0 ? "Clash-free" : `${clashes} clashes`}</div>
            <div className="text-[11px] opacity-80">rooms · advocates · travel checked</div>
          </div>
        </motion.div>
        <div className="rounded-2xl bg-white p-3.5 ring-1 ring-border">
          <div className="tabular text-2xl leading-none font-extrabold text-navy">{formatTime(clock)}</div>
          <div className="mt-1.5 truncate text-[11px] text-muted-foreground" title={day.absent.join(", ")}>
            {day.absent.length ? `absent: ${day.absent.join(", ")}` : "demo clock · all present"}
          </div>
        </div>
      </div>

      {/* Second toolbar: hearing times, planned vs actual, CSV */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-2xl bg-white p-1 pl-3 ring-1 ring-border">
          <Brain className="size-4 text-gold-ink" aria-hidden />
          <span className="text-xs font-semibold text-muted-foreground">Hearing times</span>
          <Segmented
            value={day.useLearnedDurations ? "learned" : "table"}
            options={[{ v: "table", label: "Planning table" }, { v: "learned", label: "Learned P50/P90" }]}
            onChange={(v) => { if (demo.can("setting")) setLearned(v === "learned"); else toast.error("Only the registrar can change this in Live mode."); }}
            id="dur"
          />
        </div>
        {heldWithMinutes.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-semibold ring-1 ring-border">
            <input type="checkbox" checked={showActual} onChange={(e) => setShowActual(e.target.checked)} className="size-4 accent-navy" />
            Show planned vs actual
          </label>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" className="h-9 rounded-xl" onClick={() => { downloadCsv(day); toast.success("Cause list downloaded as CSV."); }}>
            <Download aria-hidden /> Export CSV
          </Button>
          <Button variant="outline" className="h-9 rounded-xl" onClick={() => setDialog("import")} disabled={!demo.can("register")}>
            <Upload aria-hidden /> Import CSV
          </Button>
        </div>
      </div>

      {day.cases.some((c) => c.status === "absent") && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-md/40 bg-md-soft/50 px-4 py-2.5 text-sm" role="status">
          <span className="font-bold text-md">Passed over (party absent), waiting:</span>
          {day.cases.filter((c) => c.status === "absent").map((c) => (
            <button key={c.id} type="button" onClick={() => setOpen(c.id)}
              className="rounded-full bg-white px-3 py-1 text-xs font-semibold ring-1 ring-md/40 hover:bg-md-soft">
              {c.name} · score {c.triage.score} · open to mark arrived
            </button>
          ))}
        </div>
      )}
      <Board day={day} clock={clock} flash={flash} highlight={highlight} showActual={showActual} onOpen={(id) => { setOpen(id); setHighlight(null); }} />

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="font-semibold">Key:</span>
        <UrgencyChip level="high" /> <UrgencyChip level="medium" /> <UrgencyChip level="low" />
        <span className="rounded-full bg-ok-soft px-2 py-0.5 font-bold text-ok">Held</span>
        <span className="diq-stripes rounded-full bg-muted px-2 py-0.5 font-bold">Adjourned</span>
        <span>Hatched tail = 5-min buffer · Gold line = now · 30 min kept for walking between buildings · Click a hearing</span>
      </div>

      {heldWithMinutes.length > 0 && <PlannedVsActual day={day} />}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <OverflowTable day={day} onOpen={setOpen} />
        <AdvocateTable day={day} />
      </div>

      <CaseSheet caseId={open} onClose={() => setOpen(null)} />
      <OverrunDialog open={dialog === "overrun"} onClose={() => setDialog(null)} />
      <AbsentDialog open={dialog === "absent"} onClose={() => setDialog(null)} />
      <CsvImportDialog open={dialog === "import"} onClose={() => setDialog(null)} />
      <ChangeLog open={logOpen} onClose={() => setLogOpen(false)} />
    </div>
  );
}

function Segmented({ value, options, onChange, id }: { value: string; options: { v: string; label: string }[]; onChange: (v: string) => void; id: string }) {
  return (
    <div className="relative flex rounded-xl bg-secondary p-0.5" role="group">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} aria-pressed={value === o.v}
          className={cn("relative z-10 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors", value === o.v ? "text-white" : "text-muted-foreground hover:text-navy")}>
          {value === o.v && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 -z-10 rounded-lg bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Stat({ value, label, tone, suffix = "" }: { value: number; label: string; tone?: "hi"; suffix?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-1 ring-border">
      <div className={`text-2xl leading-none font-extrabold ${tone === "hi" ? "text-hi" : "text-navy"}`}>
        <CountUp value={value} suffix={suffix} duration={0.7} />
      </div>
      <div className="mt-1.5 truncate text-[11px] text-muted-foreground" title={label}>{label}</div>
    </div>
  );
}

function PlannedVsActual({ day }: { day: DayState }) {
  const rows = day.cases.filter((c) => c.status === "held" && c.actualMinutes);
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-border">
      <h2 className="font-bold">Planned vs actual</h2>
      <p className="mb-3 text-xs text-muted-foreground">Every held hearing teaches the hearing-time model. Red = took longer than planned.</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((c) => {
          const planned = c.plannedAtOutcome ?? minutesFor(day, c);
          const actual = c.actualMinutes!;
          const max = Math.max(planned, actual);
          return (
            <div key={c.id} className="rounded-2xl bg-secondary/60 p-3 text-xs">
              <div className="flex justify-between font-semibold"><span>{c.name}</span><span className={actual > planned ? "text-hi" : "text-ok"}>{actual - planned >= 0 ? "+" : ""}{actual - planned} min</span></div>
              <div className="mt-2 grid grid-cols-[52px_1fr_44px] items-center gap-2">
                <span className="text-muted-foreground">Planned</span>
                <div className="h-1.5 rounded-full bg-white"><motion.div className="h-full rounded-full bg-navy/50" initial={{ width: 0 }} animate={{ width: `${(planned / max) * 100}%` }} /></div>
                <span className="tabular text-right">{planned}m</span>
                <span className="text-muted-foreground">Actual</span>
                <div className="h-1.5 rounded-full bg-white"><motion.div className={cn("h-full rounded-full", actual > planned ? "bg-hi-edge" : "bg-ok")} initial={{ width: 0 }} animate={{ width: `${(actual / max) * 100}%` }} /></div>
                <span className="tabular text-right font-bold">{actual}m</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function OverflowTable({ day, onOpen }: { day: DayState; onOpen: (id: string) => void }) {
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-border">
      <h2 className="font-bold">Rolled to later dates</h2>
      <p className="mb-3 text-xs text-muted-foreground">Didn&apos;t fit today without overbooking. 8 per working day, most urgent first, Sundays skipped.</p>
      {day.overflow.length === 0 ? (
        <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">Every case fits today.</p>
      ) : (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white text-left text-xs text-muted-foreground">
              <tr><th className="py-1.5 font-semibold">Litigant</th><th className="font-semibold">Type</th><th className="font-semibold">Score</th><th className="text-right font-semibold">Next date</th></tr>
            </thead>
            <tbody>
              {day.overflow.map((o) => {
                const c = byId.get(o.caseId)!;
                return (
                  <tr key={o.caseId} className="cursor-pointer border-t border-border hover:bg-secondary/60" onClick={() => onOpen(o.caseId)}>
                    <td className="py-2 font-medium">{c.name}</td>
                    <td>{shortTypeName(c.type)}</td>
                    <td><UrgencyChip level={c.triage.level} score={c.triage.score} /></td>
                    <td className="text-right">{fmtDate(hearingDate(day, o.caseId))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AdvocateTable({ day }: { day: DayState }) {
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-border">
      <h2 className="font-bold">Legal-aid advocates today</h2>
      <p className="mb-3 text-xs text-muted-foreground">Skill tags decide matching. Nobody is booked over 330 minutes.</p>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr><th className="py-1.5 font-semibold">Advocate</th><th className="font-semibold">Skills</th><th className="text-right font-semibold">Hearings</th><th className="text-right font-semibold">Minutes</th></tr>
        </thead>
        <tbody>
          {ADVOCATES[day.court].map((a) => {
            const list = day.scheduled.filter((h) => h.advocate === a.name);
            const mins = list.reduce((s, h) => s + h.end - h.start, 0);
            const absent = day.absent.includes(a.name);
            return (
              <tr key={a.name} className="border-t border-border">
                <td className="py-2 font-medium">
                  {a.name} {absent && <span className="ml-1 rounded-full bg-hi-soft px-1.5 py-0.5 text-[10px] font-bold text-hi">absent</span>}
                </td>
                <td className="text-xs text-muted-foreground">{a.skills.join(", ")}</td>
                <td className="tabular text-right">{list.length}</td>
                <td className="tabular text-right">{mins}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function OverrunDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { day, clock, overrun } = useDemo();
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  // Hearings not finished yet, earliest first.
  const options = day.scheduled
    .filter((h) => byId.get(h.caseId)?.status === "listed" && h.end > clock)
    .sort((a, b) => a.start - b.start || a.room - b.room);
  const [pick, setPick] = useState<string>("");
  const [mins, setMins] = useState(40);
  const chosen = pick && options.some((o) => o.caseId === pick) ? pick : options[0]?.caseId;

  function go() {
    if (!chosen) return;
    const entry = overrun(chosen, mins);
    if (entry) {
      const s = summarise(entry.changes);
      toast.success(`Re-planned: ${s.retimed} hearings re-timed, ${s.rolledOver} rolled over. Urgent cases still first. Logged.`);
    }
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">A hearing is running long</DialogTitle>
          <DialogDescription>
            Hearings that already started stay put. Everything after is re-planned with no clashes, and every move is logged.
          </DialogDescription>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="text-sm">No hearings left to run today.</p>
        ) : (
          <div className="grid gap-3">
            <label className="grid gap-1.5 text-sm font-medium">
              Which hearing?
              <select value={chosen} onChange={(e) => setPick(e.target.value)} className="h-10 rounded-lg border border-input bg-white px-2 text-sm">
                {options.map((h) => {
                  const c = byId.get(h.caseId)!;
                  return (
                    <option key={h.caseId} value={h.caseId}>
                      {formatTime(h.start)} · {roomShort(day.court, h.room)} · {c.name} ({shortTypeName(c.type)})
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Extra time
              <select value={mins} onChange={(e) => setMins(Number(e.target.value))} className="h-10 rounded-lg border border-input bg-white px-2 text-sm">
                {[20, 30, 40, 60].map((m) => <option key={m} value={m}>+{m} minutes</option>)}
              </select>
            </label>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-navy" onClick={go} disabled={!chosen}>Re-plan the day</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AbsentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { day, absent } = useDemo();
  const present = ADVOCATES[day.court].filter((a) => !day.absent.includes(a.name));
  const busiest = busiestAdvocate(day);
  const [pick, setPick] = useState<string>("");
  const chosen = pick && present.some((a) => a.name === pick) ? pick : (busiest ?? present[0]?.name);

  function go() {
    if (!chosen) return;
    const entry = absent(chosen);
    if (entry) {
      const s = summarise(entry.changes);
      toast.success(`${chosen} absent: ${s.reassigned} cases re-assigned, ${s.retimed} re-timed, no clashes. Logged.`);
    }
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">An advocate can&apos;t come</DialogTitle>
          <DialogDescription>Their remaining hearings get another skill-matched advocate or a new time. Finished hearings never move.</DialogDescription>
        </DialogHeader>
        {present.length === 0 ? (
          <p className="text-sm">All advocates are already marked absent.</p>
        ) : (
          <label className="grid gap-1.5 text-sm font-medium">
            Which advocate?
            <select value={chosen} onChange={(e) => setPick(e.target.value)} className="h-10 rounded-lg border border-input bg-white px-2 text-sm">
              {present.map((a) => {
                const n = day.scheduled.filter((h) => h.advocate === a.name).length;
                return (
                  <option key={a.name} value={a.name}>
                    {a.name} · {a.skills.join(", ")} · {n} hearings{a.name === busiest ? " (busiest)" : ""}
                  </option>
                );
              })}
            </select>
          </label>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-navy" onClick={go} disabled={!chosen}>Mark absent and re-plan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function slotText(day: DayState, s: Slot | null): string {
  if (!s) return "–";
  if (s.kind === "later") return `+${s.workdaysAhead} working day${s.workdaysAhead > 1 ? "s" : ""}`;
  return `${roomShort(day.court, s.room)} · ${formatTime(s.start)} · ${s.advocate}`;
}

function ChangeLog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { day } = useDemo();
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-lg font-bold">Change log</SheetTitle>
          <SheetDescription>Every change: what, from → to, why, and when. Newest first.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6">
          {day.log.length === 0 && (
            <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">No changes yet. Try &quot;Hearing overran&quot; or &quot;Advocate absent&quot;.</p>
          )}
          {day.log.map((e) => (
            <details key={e.seq} className="rounded-xl border border-border p-3" open={e.seq === day.log[0]?.seq}>
              <summary className="cursor-pointer list-none">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-gold-soft px-2 py-0.5 font-bold text-gold-ink">{e.why}</span>
                  <span className="tabular">
                    #{e.seq} · court time {formatTime(e.at)}
                    {e.timestamp && ` · logged ${new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium">{e.what}</p>
                {e.who && <p className="text-[11px] text-muted-foreground">by {e.who}</p>}
              </summary>
              {e.changes.length > 0 && (
                <ul className="mt-2 space-y-1 border-t border-border pt-2 text-xs">
                  {e.changes.map((ch) => (
                    <li key={ch.caseId} className="grid gap-0.5">
                      <span className="font-semibold">{byId.get(ch.caseId)?.name ?? ch.caseId} <span className="font-normal text-muted-foreground">{ch.caseId}</span></span>
                      <span className="text-muted-foreground">{slotText(day, ch.from)} <span className="font-bold text-navy">→</span> {slotText(day, ch.to)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
