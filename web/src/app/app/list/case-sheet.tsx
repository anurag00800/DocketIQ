"use client";
// case-sheet.tsx — the slide-over panel when you click a hearing.
import { useState } from "react";
import Link from "next/link";
import { CircleCheck, ExternalLink, MessageSquareText, PauseCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ReasonList, ScoreRing, UrgencyChip } from "@/components/urgency";
import { BUFFER, caseType, formatTime, plannedMinutes } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { ADJOURN_REASONS, caseSlug, fmtDate, hearingDate, hearingOf, levelLabel, overflowOf, roomName, smsText } from "@/lib/present";
import type { Lang } from "@/lib/present";
import { cn } from "@/lib/utils";

export function CaseSheet({ caseId, onClose }: { caseId: string | null; onClose: () => void }) {
  const { day, outcome } = useDemo();
  const c = caseId ? day.cases.find((x) => x.id === caseId) : undefined;
  const [lang, setLang] = useState<Lang>("od");
  const [adjourning, setAdjourning] = useState(false);
  const [reason, setReason] = useState<string>(ADJOURN_REASONS[0]);

  const h = c ? hearingOf(day, c.id) : undefined;
  const o = c ? overflowOf(day, c.id) : undefined;

  return (
    <Sheet open={!!c} onOpenChange={(open) => { if (!open) { setAdjourning(false); onClose(); } }}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {c && (
          <>
            <SheetHeader className="bg-navy p-5 text-white">
              <span className="text-xs text-white/60">{c.id}</span>
              <SheetTitle className="text-xl font-bold text-white">{c.name}</SheetTitle>
              <SheetDescription className="text-white/80">
                {caseType(c.type).name} · <span className="font-odia">{caseType(c.type).odia}</span>
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 p-5">
              <div className="flex items-center gap-4">
                <ScoreRing score={c.triage.score} level={c.triage.level} />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-bold">
                    {levelLabel[c.triage.level]} <UrgencyChip level={c.triage.level} />
                  </div>
                  <ReasonList reasons={c.triage.reasons} />
                </div>
              </div>

              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-border p-4 text-sm">
                <dt className="text-muted-foreground">Hearing</dt>
                <dd className="font-semibold">
                  {h ? `${formatTime(h.start)} – ${formatTime(h.end)} today` : `Rolled to ${fmtDate(hearingDate(day, c.id))} (+${o?.workdaysAhead ?? 1} working day${(o?.workdaysAhead ?? 1) > 1 ? "s" : ""})`}
                </dd>
                <dt className="text-muted-foreground">Courtroom</dt>
                <dd className="font-semibold">{h ? roomName(day.court, h.room) : "–"}</dd>
                <dt className="text-muted-foreground">Advocate</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-semibold">
                  {h?.advocate ?? "Assigned on the hearing date"}
                  {h && (h.skillMatch ? (
                    <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">skill match</span>
                  ) : (
                    <span className="rounded-full bg-md-soft px-2 py-0.5 text-xs font-bold text-md">nearest free</span>
                  ))}
                </dd>
                <dt className="text-muted-foreground">Planned time</dt>
                <dd className="font-semibold">
                  {plannedMinutes(c)} min + {BUFFER} min buffer
                  {c.extraMinutes > 0 && <span className="text-muted-foreground"> (incl. +{c.extraMinutes} overrun)</span>}
                </dd>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-semibold capitalize">{c.status === "listed" ? "Listed" : c.status}</dd>
              </dl>

              {/* SMS preview */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold">
                    <MessageSquareText className="size-4" aria-hidden /> SMS preview
                  </h3>
                  <div className="flex rounded-lg border border-border p-0.5 text-xs" role="group" aria-label="SMS language">
                    {(["od", "en"] as Lang[]).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLang(l)}
                        aria-pressed={lang === l}
                        className={cn("rounded-md px-2.5 py-1 font-semibold", lang === l ? "bg-navy text-white" : "text-muted-foreground")}
                      >
                        {l === "od" ? <span className="font-odia">ଓଡ଼ିଆ</span> : "EN"}
                      </button>
                    ))}
                  </div>
                </div>
                <p className={cn("rounded-xl bg-secondary p-3 text-sm leading-relaxed", lang === "od" && "font-odia")}>{smsText(day, c, lang)}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Preview only. Real SMS in India needs DLT registration (planned).</p>
              </div>

              {/* Outcome */}
              {h && (
                <div>
                  <h3 className="mb-2 text-sm font-bold">Record outcome</h3>
                  {c.status !== "listed" ? (
                    <p className="text-sm text-muted-foreground">Outcome recorded: {c.status}. This hearing is now fixed.</p>
                  ) : adjourning ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2 text-sm" aria-label="Reason for adjournment">
                        {ADJOURN_REASONS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                      <Button
                        variant="outline"
                        onClick={() => { outcome(c.id, "adjourned", reason); setAdjourning(false); toast(`${c.name}: adjourned (${reason}). Logged.`); }}
                      >
                        Confirm adjournment
                      </Button>
                      <Button variant="ghost" onClick={() => setAdjourning(false)}>Cancel</Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button className="bg-ok hover:bg-ok/90" onClick={() => { outcome(c.id, "held"); toast.success(`${c.name}: hearing held. Logged.`); }}>
                        <CircleCheck aria-hidden /> Hearing held
                      </Button>
                      <Button variant="outline" onClick={() => setAdjourning(true)}>
                        <PauseCircle aria-hidden /> Adjourned…
                      </Button>
                    </div>
                  )}
                </div>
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
