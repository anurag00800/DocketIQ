// gravity.ts — tell apart two cases of the SAME domain (e.g. POCSO vs child labour).
//
// Plain English:
//  • GRAVITY (0–20 points) comes from the LAW, not from us: the maximum (and minimum)
//    punishment Parliament set for the offence. A worse offence carries a heavier punishment,
//    so it gets more points.
//  • HARM (0–12 points) comes from the FACTS that courts treat as aggravating, found by
//    reading real judgments (see docs/SCORING_STUDY.md): a very young victim, an accused in a
//    position of trust, a death, a destitute dependant, wages unpaid for months…
//  • WHO the victim is (rich, poor, officer, VIP) is NEVER a factor: Article 14, equality
//    before the law. Only what happened counts.
//  • Each factor needs proof (a document) recorded by the desk. A factor without proof is
//    shown as "unverified" so nobody can quietly raise a score.

import type { CaseTypeId } from "./types";

/** 99 = life imprisonment, 100 = death. */
export interface Offence {
  id: string;
  act: string;
  section: string;
  label: string;
  minYears: number;
  maxYears: number;
}

export const OFFENCES: Offence[] = [
  // Child protection
  { id: "pocso-6", act: "POCSO", section: "6", label: "Aggravated penetrative sexual assault on a child", minYears: 20, maxYears: 100 },
  { id: "pocso-4", act: "POCSO", section: "4", label: "Penetrative sexual assault on a child", minYears: 10, maxYears: 99 },
  { id: "pocso-10", act: "POCSO", section: "10", label: "Aggravated sexual assault on a child", minYears: 5, maxYears: 7 },
  { id: "pocso-8", act: "POCSO", section: "8", label: "Sexual assault on a child (touch)", minYears: 3, maxYears: 5 },
  { id: "pocso-12", act: "POCSO", section: "12", label: "Sexual harassment of a child", minYears: 0, maxYears: 3 },
  { id: "jj-79", act: "JJ Act", section: "79", label: "Exploiting a child employee (wages withheld, bonded)", minYears: 0, maxYears: 5 },
  { id: "jj-75", act: "JJ Act", section: "75", label: "Cruelty to a child by a person in charge", minYears: 0, maxYears: 3 },
  { id: "cla-14", act: "Child Labour Act", section: "14(1)", label: "Employing a child (child labour)", minYears: 0.5, maxYears: 2 },
  // Body and life
  { id: "bns-103", act: "BNS", section: "103 (IPC 302)", label: "Murder", minYears: 99, maxYears: 100 },
  { id: "bns-109", act: "BNS", section: "109 (IPC 307)", label: "Attempt to murder", minYears: 0, maxYears: 99 },
  { id: "bns-64", act: "BNS", section: "64 (IPC 376)", label: "Rape", minYears: 10, maxYears: 99 },
  { id: "bns-80", act: "BNS", section: "80 (IPC 304B)", label: "Dowry death", minYears: 7, maxYears: 99 },
  { id: "bns-85", act: "BNS", section: "85 (IPC 498A)", label: "Cruelty by husband or relatives", minYears: 0, maxYears: 3 },
  { id: "bns-74", act: "BNS", section: "74 (IPC 354)", label: "Assault to outrage a woman's modesty", minYears: 1, maxYears: 5 },
  { id: "bns-117", act: "BNS", section: "117 (IPC 325)", label: "Grievous hurt", minYears: 0, maxYears: 7 },
  { id: "bns-106-2", act: "BNS", section: "106(2)", label: "Death by rash driving, then running away (hit-and-run)", minYears: 0, maxYears: 10 },
  { id: "bns-106-1", act: "BNS", section: "106(1) (IPC 304A)", label: "Death by rash or negligent act", minYears: 0, maxYears: 5 },
  // Property, drugs, money
  { id: "ndps-commercial", act: "NDPS", section: "20/21/22 (commercial qty)", label: "Drugs, commercial quantity", minYears: 10, maxYears: 20 },
  { id: "ndps-small", act: "NDPS", section: "20/21/22 (small qty)", label: "Drugs, small quantity", minYears: 0, maxYears: 1 },
  { id: "bns-137", act: "BNS", section: "137 (IPC 363)", label: "Kidnapping", minYears: 0, maxYears: 7 },
  { id: "bns-318", act: "BNS", section: "318(4) (IPC 420)", label: "Cheating", minYears: 0, maxYears: 7 },
  { id: "bns-303", act: "BNS", section: "303 (IPC 379)", label: "Theft", minYears: 0, maxYears: 3 },
  { id: "bla-16", act: "Bonded Labour Act", section: "16", label: "Forcing bonded labour", minYears: 0, maxYears: 3 },
  { id: "dv-31", act: "DV Act", section: "31", label: "Breaking a domestic-violence protection order", minYears: 0, maxYears: 1 },
  { id: "ni-138", act: "NI Act", section: "138", label: "Cheque bounce", minYears: 0, maxYears: 2 },
];

export function offence(id: string | undefined): Offence | undefined {
  return id ? OFFENCES.find((o) => o.id === id) : undefined;
}

/** Which offences make sense for each case type (for the picker on the register form). */
export const OFFENCES_FOR: Record<CaseTypeId, string[]> = {
  bail: OFFENCES.filter((o) => o.maxYears > 0 && o.id !== "ni-138" && o.id !== "dv-31").map((o) => o.id),
  undertrial: OFFENCES.filter((o) => o.maxYears > 0 && o.id !== "ni-138" && o.id !== "dv-31").map((o) => o.id),
  juv: ["pocso-6", "pocso-4", "pocso-10", "pocso-8", "pocso-12", "jj-79", "jj-75", "cla-14", "bns-137"],
  dv: ["bns-80", "bns-109", "bns-85", "bns-74", "bns-117", "dv-31"],
  mact: ["bns-106-2", "bns-106-1", "bns-117"],
  labour: ["bla-16", "jj-79", "cla-14"],
  ni: ["ni-138"],
  maint: [],
  land: [],
};

/** "life" / "death" / "7 years" for showing a punishment. */
export function termLabel(y: number): string {
  if (y >= 100) return "death";
  if (y >= 99) return "life";
  if (y < 1) return `${Math.round(y * 12)} months`;
  return `${y} years`;
}

/**
 * Gravity points from the punishment the law sets.
 *   maximum death or life → 17 · more than 7 years → 12 · more than 3 → 8 · up to 3 years → 4
 *   + 3 when the law also sets a high MINIMUM (10 years or more): Parliament said "never less".
 * Capped at 20.
 */
export function gravityPoints(o: Offence): number {
  const base = o.maxYears >= 99 ? 17 : o.maxYears > 7 ? 12 : o.maxYears > 3 ? 8 : 4;
  return Math.min(20, base + (o.minYears >= 10 ? 3 : 0));
}

/** One fact that courts treat as making a case more serious or more urgent. */
export interface HarmFactor {
  id: string;
  label: string;
  points: number;
  /** The proof the desk must record for this factor. */
  proof: string;
  /** The case types where this factor is offered. */
  types: CaseTypeId[];
}

const CRIM: CaseTypeId[] = ["bail", "undertrial", "juv"];

export const HARM_FACTORS: HarmFactor[] = [
  // Child protection (from the POCSO / JJ / child labour judgments)
  { id: "victim-under-12", label: "Victim is under 12 years old", points: 6, proof: "Birth or school certificate", types: [...CRIM] },
  { id: "position-of-trust", label: "Accused is a family member, teacher or guardian of the victim", points: 4, proof: "FIR / statement", types: [...CRIM, "dv"] },
  { id: "victim-injured", label: "Victim was injured or became pregnant", points: 4, proof: "Medical report", types: [...CRIM, "dv"] },
  { id: "repeat-offence", label: "Accused has done this before (earlier case or conviction)", points: 3, proof: "Earlier case number", types: [...CRIM, "dv"] },
  // Domestic violence (from DV Act / 498A / 304B judgments)
  { id: "threat-to-life", label: "Threat to life: burns, weapon, attempted murder or suicide attempt", points: 6, proof: "Medical report / FIR", types: ["dv", ...CRIM] },
  { id: "thrown-out", label: "Thrown out of the shared home (no place to live)", points: 4, proof: "Statement / DIR from protection officer", types: ["dv", "maint"] },
  { id: "dowry-demand", label: "Dowry demand", points: 2, proof: "FIR / statement", types: ["dv"] },
  // Maintenance (from section 125 CrPC / 144 BNSS judgments)
  { id: "no-income", label: "Claimant has no income at all (destitute)", points: 5, proof: "Affidavit of income", types: ["maint", "dv"] },
  { id: "child-dependant", label: "A minor child depends on this money", points: 3, proof: "Birth certificate", types: ["maint", "dv"] },
  { id: "ill-or-disabled", label: "Claimant or dependant is seriously ill or disabled", points: 3, proof: "Medical / disability certificate", types: ["maint", "mact", "bail", "undertrial"] },
  // Motor accident (from MACT and 304A judgments)
  // Learned from 26 motor-accident judgments: a death raised the award about 18 times (80% range 9 to 34 times), the
  // clearest effect in the study, so it gets the per-fact maximum of 8 (docs/SCORING_STUDY.md, part 4).
  { id: "death", label: "The accident victim died", points: 8, proof: "Death certificate / post-mortem", types: ["mact"] },
  { id: "permanent-disability", label: "Permanent disability", points: 5, proof: "Disability certificate", types: ["mact", "labour"] },
  { id: "sole-earner", label: "Victim was the family's only earner", points: 4, proof: "Income proof / affidavit", types: ["mact", "labour"] },
  // Labour (from wages / bonded labour judgments)
  { id: "bonded", label: "Forced or bonded labour", points: 8, proof: "Release certificate / FIR", types: ["labour"] },
  { id: "wages-3-months", label: "Wages unpaid for 3 months or more", points: 4, proof: "Wage slips / muster roll", types: ["labour"] },
  // Land (from land restoration / eviction judgments)
  { id: "eviction-soon", label: "Eviction or loss of the only home is imminent", points: 5, proof: "Eviction notice", types: ["land"] },
  { id: "tribal-land", label: "Tribal land taken by a non-tribal (protected by law)", points: 5, proof: "Record of rights", types: ["land"] },
  // Bail (from long-custody bail judgments)
  { id: "co-accused-bailed", label: "Co-accused in the same case already got bail", points: 4, proof: "Bail order number", types: ["bail", "undertrial"] },
  { id: "trial-not-started", label: "Charge-sheet filed but trial not started for over a year", points: 3, proof: "Order sheet", types: ["bail", "undertrial"] },
];

export const HARM_CAP = 12;

export function harmFactor(id: string): HarmFactor | undefined {
  return HARM_FACTORS.find((f) => f.id === id);
}

export function factorsFor(type: CaseTypeId): HarmFactor[] {
  return HARM_FACTORS.filter((f) => f.types.includes(type));
}
