// types.ts — the "shapes" of the data the engine works with.
// A type is like a form with fixed boxes: every case must fill the same boxes.

/** The 9 kinds of legal-aid case we handle. */
export type CaseTypeId =
  | "bail"
  | "undertrial"
  | "maint"
  | "dv"
  | "mact"
  | "land"
  | "ni"
  | "labour"
  | "juv";

/** The kind of lawyer a case needs. */
export type Skill = "criminal" | "family" | "civil" | "labour";

/** BBSR = Bhubaneswar (Khurda), CTC = Cuttack. */
export type CourtId = "BBSR" | "CTC";

/** Urgency level shown by colour: high = red/orange, medium = amber, low = blue. */
export type Level = "high" | "medium" | "low";

export interface CaseType {
  id: CaseTypeId;
  name: string;
  odia: string;
  /** Planned minutes for a normal hearing. */
  shortMin: number;
  /** Planned minutes when the hearing is marked "long". */
  longMin: number;
  /** Plain words that hint at this case type. */
  keywords: string[];
  skill: Skill;
}

export interface Room {
  name: string;
  /** The building the room is in. An advocate needs 30 minutes to move between buildings. */
  building: string;
}

export interface Court {
  id: CourtId;
  name: string;
  odia: string;
  /** Short code used in case numbers, e.g. KHD. */
  code: string;
  rooms: Room[];
}

export interface Advocate {
  name: string;
  skills: Skill[];
}

/** Yes/no facts about the litigant that affect fairness and urgency. */
export interface Flags {
  scst: boolean;
  bpl: boolean;
  woman: boolean;
  child: boolean;
  senior: boolean;
  disability: boolean;
}

/** What the legal-aid desk types in when registering a case. */
export interface CaseInput {
  id: string;
  name: string;
  court: CourtId;
  type: CaseTypeId;
  /** Days the accused has already spent in custody (0 if not in custody). */
  custodyDays: number;
  /** Maximum sentence for the offence, in years (0 if not criminal / unknown). */
  maxSentenceYears: number;
  /** BNSS 479 proviso: first-time offenders become eligible after one-third. */
  firstTimeOffender: boolean;
  /** BNSS 479 does not apply to offences punishable by death or life imprisonment. */
  punishableByDeathOrLife: boolean;
  /** How many months the case has been pending. */
  ageMonths: number;
  /** True if this hearing is expected to take the "long" time. */
  longHearing: boolean;
  flags: Flags;
  /** Filing order: smaller number = filed earlier. Used to break ties. */
  filed: number;
  /** The plain-words description typed at intake. */
  text: string;
  /** Days ago the case was registered with the legal-aid desk (0 = today). */
  registeredDaysAgo?: number;
  /** Litigant mobile number (10 digits). Litigants look up their case with the last 4 digits. */
  phone?: string;
  /** The offence charged (id from OFFENCES in gravity.ts). Gives Gravity points from the law's punishment. */
  offence?: string;
  /** Aggravating facts (ids from HARM_FACTORS in gravity.ts). */
  harm?: string[];
  /** Proof recorded for each fact, e.g. { "victim-under-12": "Birth cert. no. 2231/2014" }. */
  proofs?: Record<string, string>;
}

/** One line of the "why" list: a reason and the points it added. */
export interface Reason {
  text: string;
  points: number;
}

export interface Bnss479 {
  /** "half" = normal rule; "one-third" = first-time offender rule. */
  rule: "half" | "one-third";
  /** Days of custody needed to become eligible. */
  eligibleAfterDays: number;
  /** Days still to go (0 or less = eligible now). */
  daysLeft: number;
}

export interface Triage {
  score: number;
  level: Level;
  reasons: Reason[];
  /** null when BNSS 479 doesn't apply to this case. */
  bnss479: Bnss479 | null;
  /** True when BNSS 479 was blocked because of a death/life offence. */
  bnss479Excluded: boolean;
}

/** "absent" = the party was not present when the case was called (passed over); waiting to see if they arrive. */
export type CaseStatus = "listed" | "held" | "adjourned" | "absent";

/** A case as stored in the day: input + triage result + status. */
export interface CaseRecord extends CaseInput {
  status: CaseStatus;
  /** Pinned by the bench: goes before everything else. */
  pinned: boolean;
  /** Extra minutes added when a hearing overran. */
  extraMinutes: number;
  triage: Triage;
  /** Real minutes the hearing took (recorded when marked "held"). */
  actualMinutes?: number;
  /** Minutes that were planned when the outcome was recorded (for planned vs actual). */
  plannedAtOutcome?: number;
  /** Court minute when the party was marked absent (passed over). */
  absentAt?: number;
  /** Reason given when adjourned. */
  outcomeReason?: string;
  /** A slot fixed by the judge/registrar ("Move"). Re-plans keep it unless its advocate is absent. */
  manualSlot?: { room: number; start: number; advocate: string } | null;
}

/** One past hearing: how long it really took. The duration model learns from these. */
export interface DurationRecord {
  type: CaseTypeId;
  long: boolean;
  minutes: number;
  /** "history" = simulated past hearings; "recorded" = marked held in this demo. */
  source: "history" | "recorded";
}

/** One booked hearing on today's cause list. */
export interface Hearing {
  caseId: string;
  /** Index into the court's rooms list (0, 1, 2). */
  room: number;
  /** Minutes after midnight, e.g. 630 = 10:30 AM. */
  start: number;
  end: number;
  advocate: string;
  /** True when the advocate has the skill the case needs. */
  skillMatch: boolean;
}

/** A case that didn't fit today and was rolled to a later working day. */
export interface Overflow {
  caseId: string;
  /** 1 = next working day (Sundays skipped), max 30. */
  workdaysAhead: number;
}

export interface AdvocateLoad {
  name: string;
  skills: Skill[];
  /** Minutes of hearings booked today. */
  minutes: number;
  /** Number of hearings booked today. */
  hearings: number;
}

export interface PlanResult {
  scheduled: Hearing[];
  overflow: Overflow[];
  advocates: AdvocateLoad[];
  /** Plain-English notes on every decision the scheduler made. */
  log: string[];
}

/** Where a case sat before/after a change (for the change log). */
export type Slot =
  | { kind: "today"; room: number; start: number; advocate: string }
  | { kind: "later"; workdaysAhead: number };

export interface SlotChange {
  caseId: string;
  from: Slot | null;
  to: Slot | null;
}

export type ChangeKind =
  | "register"
  | "simulate"
  | "overrun"
  | "absent"
  | "outcome"
  | "override"
  | "setting"
  | "party"
  | "reset";

export interface ChangeLogEntry {
  /** 1, 2, 3… in the order things happened. */
  seq: number;
  kind: ChangeKind;
  /** Minute of the court day when it happened (e.g. 690 = 11:30 AM). */
  at: number;
  /** Real clock time, filled in by the website (optional). */
  timestamp?: string;
  /** Who did it, e.g. "Registrar" (optional, filled in by the website). */
  who?: string;
  /** One-line summary. */
  what: string;
  /** Why it happened. */
  why: string;
  /** Every case whose slot changed: from → to. */
  changes: SlotChange[];
}

/** Everything about one court's day. */
export interface DayState {
  court: CourtId;
  cases: CaseRecord[];
  /** Advocates marked absent today. */
  absent: string[];
  scheduled: Hearing[];
  overflow: Overflow[];
  advocates: AdvocateLoad[];
  log: ChangeLogEntry[];
  /** Random-number state, so "simulate" keeps going reproducibly. */
  rng: number;
  /** A second random stream for the newer fields (first-time offender), so adding
   *  them doesn't change the prototype's original simulated cases. */
  rngExtra: number;
  /** Share of criminal custody cases simulated as first-time offenders (0 to 1). */
  firstTimeRate: number;
  /** Past hearings with their real durations (the duration model learns from these). */
  history: DurationRecord[];
  /** true = plan with learned P50/P90 times; false = the fixed planning table. */
  useLearnedDurations: boolean;
  /** true = keep 30 minutes for advocates moving between buildings. */
  travelGap: boolean;
  /** Next case number to hand out. */
  nextIndex: number;
}
