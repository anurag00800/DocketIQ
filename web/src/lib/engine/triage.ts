// triage.ts — give every case an urgency score from 0 to 100, with reasons.
//
// Each rule adds points and writes one line in the "why" list, so anyone can
// check the score by adding the points up. Rules (same as the prototype):
//   custody days ÷ 12 (max 25)
//   BNSS 479 (bail / undertrial only): eligible now +25, within 60 days +18, within 180 days +8
//   criminal case with the accused in custody +8
//   juvenile +10 · domestic violence +8 · SC/ST +6 · BPL +6
//   woman / child / senior / disability +5 (once, even if several apply)
//   pending 12+ months: months ÷ 6 (max 12)
//   base +6 for every legal-aid case
// Score is capped at 100. Level: 45+ high, 25+ medium, otherwise low.
//
// NEW compared with the prototype (BNSS 2023, Section 479):
//   • A first-time offender becomes eligible after ONE-THIRD of the maximum sentence
//     (instead of one-half).
//   • Section 479 does not apply to offences punishable by death or life imprisonment.

import { caseType } from "./reference";
import type { Bnss479, CaseInput, Level, Reason, Triage } from "./types";

export const HIGH_AT = 45;
export const MEDIUM_AT = 25;

export function levelFor(score: number): Level {
  return score >= HIGH_AT ? "high" : score >= MEDIUM_AT ? "medium" : "low";
}

/**
 * Work out BNSS 479 eligibility for a bail / undertrial case.
 * Returns null when the rule doesn't apply (not bail/undertrial, no custody, no sentence known).
 */
export function bnss479For(c: CaseInput): Bnss479 | null {
  if (c.type !== "bail" && c.type !== "undertrial") return null;
  if (!(c.maxSentenceYears > 0) || !(c.custodyDays > 0)) return null;
  const rule = c.firstTimeOffender ? "one-third" : "half";
  // Days of custody needed: max years × 365, then ÷ 3 (first-time) or ÷ 2 (everyone else).
  const eligibleAfterDays = (c.maxSentenceYears * 365) / (rule === "one-third" ? 3 : 2);
  const daysLeft = Math.round(eligibleAfterDays - c.custodyDays);
  return { rule, eligibleAfterDays: Math.round(eligibleAfterDays), daysLeft };
}

export function triage(c: CaseInput): Triage {
  const t = caseType(c.type);
  const reasons: Reason[] = [];
  const add = (text: string, points: number) => reasons.push({ text, points });

  // 1. Time already spent in custody.
  if (c.custodyDays > 0) {
    add(`${c.custodyDays} days in custody`, Math.min(25, Math.round(c.custodyDays / 12)));
  }

  // 2. BNSS 479: can the undertrial be released on bond?
  let bnss479: Bnss479 | null = null;
  let bnss479Excluded = false;
  const candidate = bnss479For(c);
  if (candidate && c.punishableByDeathOrLife) {
    // The law excludes these offences, so no points, but we say so clearly.
    bnss479Excluded = true;
    add("BNSS 479 does not apply: offence punishable by death or life imprisonment", 0);
  } else if (candidate) {
    bnss479 = candidate;
    const which = candidate.rule === "one-third" ? "first-time offender, one-third" : "half";
    const left = candidate.daysLeft;
    if (left <= 0) add(`BNSS 479: eligible for release now (${which} of max sentence served)`, 25);
    else if (left <= 60) add(`BNSS 479 in ${left} days (${which} of max sentence)`, 18);
    else if (left <= 180) add(`BNSS 479 in ${left} days (${which} of max sentence)`, 8);
  }

  // 3. Criminal case and the accused is locked up.
  if (t.skill === "criminal" && c.custodyDays > 0) add("accused in custody (criminal case)", 8);

  // 4. Case types that need protection quickly.
  if (c.type === "juv") add("juvenile", 10);
  if (c.type === "dv") add("protection needed (domestic violence)", 8);

  // 5. Groups that face access gaps.
  if (c.flags.scst) add("SC/ST", 6);
  if (c.flags.bpl) add("BPL", 6);
  const vulnerable = [
    c.flags.woman && "woman",
    c.flags.child && "child",
    c.flags.senior && "senior citizen",
    c.flags.disability && "disability",
  ].filter(Boolean) as string[];
  if (vulnerable.length) add(vulnerable.join(", "), 5);

  // 6. Old cases.
  if (c.ageMonths >= 12) add(`pending ${c.ageMonths} months`, Math.min(12, Math.round(c.ageMonths / 6)));

  // 7. Every legal-aid case gets a small base score.
  add("legal-aid case (base)", 6);

  const raw = reasons.reduce((s, r) => s + r.points, 0);
  const score = Math.min(100, raw);
  if (raw > 100) add(`capped at 100 (raw total ${raw})`, 0);

  return { score, level: levelFor(score), reasons, bnss479, bnss479Excluded };
}

/** Planned minutes for a hearing: the type's normal or long time, plus any overrun. */
export function plannedMinutes(c: Pick<CaseInput, "type" | "longHearing"> & { extraMinutes?: number }): number {
  const t = caseType(c.type);
  return (c.longHearing ? t.longMin : t.shortMin) + (c.extraMinutes ?? 0);
}
