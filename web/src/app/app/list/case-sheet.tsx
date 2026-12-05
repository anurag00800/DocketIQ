"use client";
// case-sheet.tsx — the slide-over panel when you click a hearing:
// case details (what was written at registration), reasons, SMS preview, outcome (with real minutes), and judge/registrar overrides.
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRightLeft, CircleCheck, ExternalLink, Gavel, Mail, MessageSquareText, PauseCircle, Pin, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ReasonList, ScoreRing, UrgencyChip } from "@/components/urgency";
import { BUFFER, COURTS, caseType, formatTime, minutesFor, partyArrived as previewArrival, summarise } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { emailNotice } from "@/lib/data/notify";
import { isValidEmail } from "@/lib/email";
import { ADJOURN_REASONS, caseSlug, fmtDate, hearingDate, hearingOf, levelLabel, overflowOf, roomName, smsText } from "@/lib/present";
import type { Lang } from "@/lib/present";
import { cn } from "@/lib/utils";
import { CaseDetails } from "./case-details";

const ROLES = ["Presiding judge", "Registrar"] as const;

/** "14:05" → 845 minutes. */
const toMinutes = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
};
const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function CaseSheet({ caseId, onClose }: { caseId: string | null; onClose: () => void }) {
  const { day, clock, outcome, pin, move, partyAbsent, can, access } = useDemo();
  const c = caseId ? day.cases.find((x) => x.id === caseId) : undefined;
  const [lang, setLang] = useState<Lang>("od");
  const [mode, setMode] = useState<null | "held" | "adjourn" | "pin" | "move">(null);
  const [reason, setReason] = useState<string>(ADJOURN_REASONS[0]);
  const [actual, setActual] = useState("");
  const [why, setWhy] = useState("");
  const [who, setWho] = useState<(typeof ROLES)[number]>("Presiding judge");
  const [room, setRoom] = useState(0);
  const [time, setTime] = useState("14:00");

  const h = c ? hearingOf(day, c.id) : undefined;
  const o = c ? overflowOf(day, c.id) : undefined;
  const planned = c ? minutesFor(day, c) : 0;

  function close() {
    setMode(null);
    setWhy("");
    onClose();
  }

  function open(next: typeof mode) {
    setMode(next);
    setWhy("");
    if (next === "held") setActual(String(planned));
    if (next === "move" && h) { setRoom(h.room); setTime(toHHMM(h.start)); }
  }

  function doOverride(kind: "pin" | "move") {
    if (!c) return;
    if (!why.trim()) { toast.error("Add a reason: every override is logged."); return; }
    try {
      const entry = kind === "pin" ? pin(c.id, why, who) : move(c.id, room, toMinutes(time), why, who);
      const s = entry ? summarise(entry.changes.filter((x) => x.caseId !== c.id)) : { retimed: 0 };
      toast.success(`${kind === "pin" ? "Pinned to the top" : "Moved"} by ${who}. ${s.retimed} other hearings re-timed. Logged with your reason.`);
      setMode(null);
      setWhy("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Sheet open={!!c} onOpenChange={(isOpen) => { if (!isOpen) close(); }}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {c && (
          <>
            <SheetHeader className="relative overflow-hidden bg-navy p-5 text-white">
              <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.3),transparent_65%)]" aria-hidden />
              <span className="text-xs text-white/60">{c.id}</span>
              <SheetTitle className="text-2xl font-extrabold text-white">{c.name}</SheetTitle>
              <SheetDescription className="text-white/80">
                {caseType(c.type).name} · <span className="font-odia">{caseType(c.type).odia}</span>
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-6 p-5">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
                <ScoreRing score={c.triage.score} level={c.triage.level} />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-bold">
                    {levelLabel[c.triage.level]} <UrgencyChip level={c.triage.level} />
                    {c.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-gold"><Pin className="size-3" aria-hidden /> pinned</span>}
                  </div>
                  <ReasonList reasons={c.triage.reasons} />
                </div>
              </motion.div>

              <CaseDetails c={c} />

              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-secondary/60 p-4 text-sm">
                <dt className="text-muted-foreground">Hearing</dt>
                <dd className="font-semibold">
                  {c.status === "absent" ? `Passed over at ${formatTime(c.absentAt ?? clock)}: party absent, waiting` : h ? `${formatTime(h.start)} – ${formatTime(h.end)} today` : `Rolled to ${fmtDate(hearingDate(day, c.id))} (+${o?.workdaysAhead ?? 1} working day${(o?.workdaysAhead ?? 1) > 1 ? "s" : ""})`}
                </dd>
                <dt className="text-muted-foreground">Courtroom</dt>
                <dd className="font-semibold">{h ? <>{roomName(day.court, h.room)} <span className="font-normal text-muted-foreground">· {COURTS[day.court].rooms[h.room].building}</span></> : "–"}</dd>
                <dt className="text-muted-foreground">Advocate</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-semibold">
                  {h?.advocate ?? "Assigned on the hearing date"}
                  {h && (h.skillMatch
                    ? <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">skill match</span>
                    : <span className="rounded-full bg-md-soft px-2 py-0.5 text-xs font-bold text-md">nearest free</span>)}
                </dd>
                <dt className="text-muted-foreground">Planned time</dt>
                <dd className="font-semibold">
                  {planned} min + {BUFFER} min buffer
                  <span className="block text-xs font-normal text-muted-foreground">
                    {day.useLearnedDurations ? `learned ${c.longHearing ? "P90 (long)" : "P50 (typical)"}` : "planning table"}
                    {c.extraMinutes > 0 && ` · incl. +${c.extraMinutes} overrun`}
                  </span>
                </dd>
                {c.status === "held" && c.actualMinutes && (
                  <>
                    <dt className="text-muted-foreground">Actual time</dt>
                    <dd className={cn("font-semibold", c.actualMinutes > (c.plannedAtOutcome ?? planned) ? "text-hi" : "text-ok")}>
                      {c.actualMinutes} min (planned {c.plannedAtOutcome ?? planned})
                    </dd>
                  </>
                )}
                {c.phone && (
                  <>
                    <dt className="text-muted-foreground">Litigant lookup</dt>
                    <dd className="font-semibold">last 4 digits <span className="tabular rounded bg-white px-1.5 py-0.5 ring-1 ring-border">{c.phone.slice(-4)}</span> <span className="font-normal text-muted-foreground">(phone ••••••{c.phone.slice(-4)})</span></dd>
                  </>
                )}
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-semibold capitalize">{c.status === "listed" ? "Listed" : c.status === "absent" ? "Party absent (passed over)" : c.status}{c.outcomeReason ? ` · ${c.outcomeReason}` : ""}</dd>
              </dl>

              {/* SMS preview */}
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold"><MessageSquareText className="size-4" aria-hidden /> SMS preview</h3>
                  <LangToggle lang={lang} setLang={setLang} />
                </div>
                <motion.p key={lang} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn("rounded-2xl bg-secondary/60 p-3 text-sm leading-relaxed", lang === "od" && "font-odia")}>
                  {smsText(day, c, lang)}
                </motion.p>
                <p className="mt-1 text-[11px] text-muted-foreground">Preview only. Real SMS in India needs DLT registration (planned).</p>
                <EmailNotice key={c.id} caseId={c.id} od={smsText(day, c, "od")} en={smsText(day, c, "en")} canSend={access === "desk" || access === "registrar"} />
              </section>

              {/* Passover: the party was absent when called */}
              {c.status === "absent" && can("party") && (
                <ArrivalPanel key={c.id} caseId={c.id} />
              )}

              {/* Outcome */}
              {h && can("outcome") && (
                <section>
                  <h3 className="mb-2 text-sm font-bold">Record outcome</h3>
                  {c.status !== "listed" ? (
                    <p className="text-sm text-muted-foreground">Outcome recorded: {c.status}. This hearing is now fixed.</p>
                  ) : mode === "held" ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="grid gap-1 text-xs font-medium">
                        How many minutes did it really take?
                        <Input type="number" min={1} value={actual} onChange={(e) => setActual(e.target.value)} className="h-9 w-32" autoFocus />
                      </label>
                      <Button className="h-9 bg-ok hover:bg-ok/90" onClick={() => {
                        const mins = Number(actual);
                        outcome(c.id, "held", "", mins > 0 ? mins : undefined);
                        setMode(null);
                        toast.success(`${c.name}: held in ${mins} min (planned ${planned}). The hearing-time model learned from it.`);
                      }}>Save</Button>
                      <Button variant="ghost" className="h-9" onClick={() => setMode(null)}>Cancel</Button>
                    </div>
                  ) : mode === "adjourn" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2 text-sm" aria-label="Reason for adjournment">
                        {ADJOURN_REASONS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                      <Button variant="outline" className="h-9" onClick={() => { outcome(c.id, "adjourned", reason); setMode(null); toast(`${c.name}: adjourned (${reason}). Logged.`); }}>Confirm</Button>
                      <Button variant="ghost" className="h-9" onClick={() => setMode(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button className="h-9 bg-ok hover:bg-ok/90" onClick={() => open("held")}><CircleCheck aria-hidden /> Hearing held</Button>
                      <Button variant="outline" className="h-9" onClick={() => open("adjourn")}><PauseCircle aria-hidden /> Adjourned…</Button>
                      {can("party") && (
                        <Button variant="outline" className="h-9 border-md/50 text-md hover:bg-md-soft" onClick={() => {
                          try {
                            const e = partyAbsent(c.id);
                            if (e) toast(`${c.name}: party absent, slot freed. No other hearing moved. Mark "Party arrived" when they come.`);
                          } catch (err) { toast.error((err as Error).message); }
                        }}><UserX aria-hidden /> Party absent</Button>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Judge / registrar override */}
              {c.status === "listed" && can("override") && (
                <section className="rounded-2xl border border-border p-4">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold"><Gavel className="size-4" aria-hidden /> Judge / registrar override</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">The bench always decides. Every override needs a reason and is logged with who and when.</p>
                  {mode !== "pin" && mode !== "move" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="outline" className="h-9" onClick={() => open("pin")}><Pin aria-hidden /> Pin to top</Button>
                      {h && <Button variant="outline" className="h-9" onClick={() => open("move")}><ArrowRightLeft aria-hidden /> Move…</Button>}
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 grid gap-2.5 overflow-hidden">
                      {mode === "move" && (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="grid gap-1 text-xs font-medium">
                            Courtroom
                            <select value={room} onChange={(e) => setRoom(Number(e.target.value))} className="h-9 rounded-lg border border-input bg-white px-2 text-sm">
                              {COURTS[day.court].rooms.map((r, i) => <option key={r.name} value={i}>{r.name}</option>)}
                            </select>
                          </label>
                          <label className="grid gap-1 text-xs font-medium">
                            Start time
                            <Input type="time" step={300} min="10:30" max="16:25" value={time} onChange={(e) => setTime(e.target.value)} className="h-9" />
                          </label>
                        </div>
                      )}
                      <label className="grid gap-1 text-xs font-medium">
                        Reason (required)
                        <Input value={why} onChange={(e) => setWhy(e.target.value)} placeholder={mode === "pin" ? "e.g. Accused produced from jail today" : "e.g. Witness available only after lunch"} className="h-9" autoFocus />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <select value={who} onChange={(e) => setWho(e.target.value as (typeof ROLES)[number])} className="h-9 rounded-lg border border-input bg-white px-2 text-sm" aria-label="Who is making this change">
                          {ROLES.map((r) => <option key={r}>{r}</option>)}
                        </select>
                        <Button className="h-9 bg-navy" onClick={() => doOverride(mode)}>{mode === "pin" ? "Pin and re-plan" : "Move and re-plan"}</Button>
                        <Button variant="ghost" className="h-9" onClick={() => setMode(null)}>Cancel</Button>
                      </div>
                    </motion.div>
                  )}
                </section>
              )}

              <Link href={`/case/${caseSlug(c.id)}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline-offset-4 hover:underline">
                Open the litigant&apos;s view <ExternalLink className="size-3.5" aria-hidden />
              </Link>
              <p className="text-xs text-muted-foreground">Decision support only. The presiding judge decides the final list.</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="relative flex rounded-full bg-secondary p-0.5 text-xs" role="group" aria-label="SMS language">
      {(["od", "en"] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
          className={cn("relative z-10 rounded-full px-3 py-1 font-semibold transition-colors", lang === l ? "text-white" : "text-muted-foreground")}>
          {lang === l && <motion.span layoutId="sms-lang" className="absolute inset-0 -z-10 rounded-full bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
          {l === "od" ? <span className="font-odia">ଓଡ଼ିଆ</span> : "EN"}
        </button>
      ))}
    </div>
  );
}

/** Send the same notice by EMAIL (free, through SMTP). Real staff only: the server checks the role too. */
function EmailNotice({ caseId, od, en, canSend }: { caseId: string; od: string; en: string; canSend: boolean }) {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    const addr = to.trim();
    if (!isValidEmail(addr)) { toast.error("Please enter one valid email address."); return; }
    setBusy(true);
    const r = await emailNotice(addr, caseId, od, en);
    setBusy(false);
    if (r.ok) { toast.success(`Notice emailed to ${addr} (Odia + English).`); setTo(""); }
    else toast.error(r.error ?? "Email failed.");
  }

  return (
    <div className="mt-3 rounded-2xl border border-border p-3">
      <h4 className="flex items-center gap-1.5 text-sm font-bold"><Mail className="size-4" aria-hidden /> Email this notice</h4>
      {canSend ? (
        <>
          <div className="mt-2 flex gap-2">
            <Input type="email" inputMode="email" autoComplete="off" placeholder="family@example.com" value={to}
              onChange={(e) => setTo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void send(); }}
              className="h-9" aria-label="Recipient email" />
            <Button size="sm" className="h-9" onClick={() => void send()} disabled={busy || !to.trim()}>{busy ? "Sending…" : "Send"}</Button>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Sends a real email (Odia + English) through SMTP. Only send to someone who agreed to receive it. The case is simulated.</p>
        </>
      ) : (
        <p className="mt-1 text-[11px] text-muted-foreground">Real emails can be sent by the legal-aid desk or registrar, signed in on Live mode.</p>
      )}
    </div>
  );
}

/**
 * The party has arrived: the staff member types the real arrival time, sees what DocketIQ would do
 * (a free slot, back by urgency, or moved to the end: the next working day), and only then confirms.
 */
function ArrivalPanel({ caseId }: { caseId: string }) {
  const { day, clock, outcome, partyArrived } = useDemo();
  const c = day.cases.find((x) => x.id === caseId)!;
  const calledAt = c.absentAt ?? clock;
  const [arrived, setArrived] = useState(toHHMM(Math.max(clock, calledAt + 15)));
  const at = toMinutes(arrived);

  // Run the real engine on a copy of the day: nothing changes until "Confirm".
  let preview: { kind: "gap" | "urgent" | "later"; text: string; detail: string } | { kind: "error"; text: string };
  if (!Number.isFinite(at)) preview = { kind: "error", text: "Enter the time the party arrived." };
  else {
    try {
      const after = previewArrival(day, caseId, at);
      const placed = after.scheduled.find((x) => x.caseId === caseId);
      const entry = after.log[0];
      const moved = summarise(entry.changes.filter((x) => x.caseId !== caseId)).retimed;
      if (placed && entry.what.includes("free gap")) {
        preview = { kind: "gap", text: `Slot available: ${formatTime(placed.start)} – ${formatTime(placed.end)} · ${COURTS[day.court].rooms[placed.room].name} · ${placed.advocate}`,
          detail: `${placed.skillMatch ? "Skill-matched advocate. " : "Nearest free advocate. "}No other hearing moves.` };
      } else if (placed) {
        preview = { kind: "urgent", text: `No free slot, but this case is urgent (score ${c.triage.score}, 55 or more): back by urgency at ${formatTime(placed.start)} · ${COURTS[day.court].rooms[placed.room].name}`,
          detail: `${moved} other hearing${moved === 1 ? "" : "s"} will shift a little (logged).` };
      } else {
        preview = { kind: "later", text: "No free slot today: the case moves to the end, the next working day",
          detail: `Its urgency score (${c.triage.score}) is kept, so it is near the top of that day's list.` };
      }
    } catch (err) {
      preview = { kind: "error", text: (err as Error).message };
    }
  }

  return (
    <section className="rounded-2xl border border-md/40 bg-md-soft/40 p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-bold"><UserX className="size-4" aria-hidden /> Party absent when called ({formatTime(calledAt)})</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">When the party arrives, enter the time. DocketIQ shows whether a slot is free before anything changes.</p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs font-medium">
          1. Party arrived at
          <Input type="time" step={300} min={toHHMM(calledAt)} max="16:30" className="h-9 w-32" value={arrived}
            onChange={(e) => setArrived(e.target.value)} aria-label="Time the party arrived" />
        </label>
      </div>
      <div className={cn("mt-3 rounded-xl p-3 text-sm",
        preview.kind === "gap" ? "bg-ok-soft text-ok" : preview.kind === "error" ? "bg-hi-soft text-hi" : "bg-white text-md ring-1 ring-md/40")} aria-live="polite">
        <p className="text-xs font-medium text-muted-foreground">2. What DocketIQ will do</p>
        <p className="mt-0.5 font-bold">{preview.text}</p>
        {"detail" in preview && <p className="mt-0.5 text-xs">{preview.detail}</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className="h-9 bg-navy" disabled={preview.kind === "error"} onClick={() => {
          try {
            const e = partyArrived(caseId, at);
            if (e) toast.success(e.what.replace(`${c.id} (${c.name}): `, `${c.name}: `));
          } catch (err) { toast.error((err as Error).message); }
        }}><UserCheck aria-hidden /> 3. Confirm</Button>
        <Button variant="outline" className="h-9" onClick={() => { outcome(caseId, "adjourned", "Party absent"); toast(`${c.name}: adjourned (party absent). Logged.`); }}>
          <PauseCircle aria-hidden /> Adjourn (didn&apos;t come)
        </Button>
      </div>
    </section>
  );
}
