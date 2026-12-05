"use client";
// case-details.tsx — "What is this case about?": everything the legal-aid desk recorded at
// registration, shown to the judge in plain words. Read-only: nothing here changes the list.
import { FileText } from "lucide-react";
import { caseType, harmFactor, offence, termLabel } from "@/lib/engine";
import type { CaseRecord } from "@/lib/engine";

const FLAG_LABELS: [keyof CaseRecord["flags"], string][] = [
  ["scst", "SC/ST"],
  ["bpl", "BPL (below poverty line)"],
  ["woman", "Woman"],
  ["child", "Child"],
  ["senior", "Senior citizen"],
  ["disability", "Person with disability"],
];

/** The proof note for a fact: from the case record if we have it, else from the "why" list. */
function proofOf(c: CaseRecord, id: string, label: string): { proof?: string; unverified: boolean } {
  const direct = c.proofs?.[id]?.trim();
  if (direct) return { proof: direct, unverified: false };
  const start = `${label.charAt(0).toLowerCase()}${label.slice(1)}`;
  const r = c.triage.reasons.find((x) => x.text.startsWith(start));
  const m = r?.text.match(/\(proof: (.*)\)$/);
  if (m) return { proof: m[1], unverified: false };
  return { unverified: true };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function CaseDetails({ c }: { c: CaseRecord }) {
  const t = caseType(c.type);
  const off = offence(c.offence);
  const criminal = t.skill === "criminal";
  const flags = FLAG_LABELS.filter(([k]) => c.flags[k]).map(([, l]) => l);
  const ago = c.registeredDaysAgo;

  const rows: [string, string][] = [["Case type", t.name]];
  if (off) rows.push(["Offence charged", `${off.act} s.${off.section}: ${off.label} (law's maximum: ${termLabel(off.maxYears)})`]);
  if (criminal) {
    rows.push(["Custody", c.custodyDays > 0 ? `In custody for ${plural(c.custodyDays, "day")}` : "Not in custody"]);
    if (c.maxSentenceYears > 0) rows.push(["Maximum sentence", termLabel(c.maxSentenceYears)]);
    rows.push(["First-time offender", c.firstTimeOffender ? "Yes" : "No"]);
    if (c.punishableByDeathOrLife) rows.push(["Death / life offence", "Yes (BNSS 479 does not apply)"]);
  }
  rows.push(["Pending for", c.ageMonths > 0 ? plural(c.ageMonths, "month") : "Less than a month"]);
  rows.push(["Hearing expected", c.longHearing ? "Long" : "Normal length"]);
  rows.push(["Litigant", flags.length ? flags.join(" · ") : "No special category recorded"]);
  if (ago !== undefined) rows.push(["Registered at the desk", ago === 0 ? "Today" : `${plural(ago, "day")} ago`]);

  return (
    <section className="rounded-2xl border border-border p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-bold"><FileText className="size-4" aria-hidden /> Case details</h3>

      <p className="mt-3 text-xs font-medium text-muted-foreground">What happened (as told to the legal-aid desk)</p>
      {c.text.trim() ? (
        <blockquote className="mt-1 max-h-60 overflow-y-auto rounded-xl border-l-4 border-gold bg-secondary/60 p-3 text-sm leading-relaxed break-words whitespace-pre-wrap">
          {c.text}
        </blockquote>
      ) : (
        <p className="mt-1 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          No description was typed for this case (it is part of the simulated day). The facts below are what was recorded.
        </p>
      )}

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      {(c.harm?.length ?? 0) > 0 && (
        <>
          <p className="mt-3 text-xs font-medium text-muted-foreground">Facts recorded at registration</p>
          <ul className="mt-1 space-y-1.5 text-sm">
            {c.harm!.map((id) => {
              const f = harmFactor(id);
              if (!f) return null;
              const p = proofOf(c, id, f.label);
              return (
                <li key={id} className="rounded-lg bg-secondary/60 px-3 py-2">
                  <span className="font-semibold">{f.label}</span>
                  <span className={p.unverified ? "block text-xs text-md" : "block text-xs text-muted-foreground"}>
                    {p.unverified ? `Unverified: no proof recorded (needs: ${f.proof})` : `Proof: ${p.proof}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">Recorded by the legal-aid desk. All cases in this demo are simulated.</p>
    </section>
  );
}
