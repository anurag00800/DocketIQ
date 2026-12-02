// reference.ts — fixed facts: case types, courts, rooms, advocates, the court day.
// Copied from the prototype (index.html: TYPES, CX, ADV and the constants).

import type { Advocate, CaseType, CaseTypeId, Court, CourtId } from "./types";

export const CASE_TYPES: CaseType[] = [
  { id: "bail", name: "Bail application", odia: "ଜାମିନ ଆବେଦନ", shortMin: 15, longMin: 30, skill: "criminal",
    keywords: ["bail", "jail", "custody", "arrest", "jamin", "remand", "police"] },
  { id: "undertrial", name: "Undertrial review (BNSS 479)", odia: "ବିଚାରାଧୀନ ବନ୍ଦୀ ସମୀକ୍ଷା", shortMin: 15, longMin: 25, skill: "criminal",
    keywords: ["undertrial", "479", "half", "sentence", "under trial"] },
  { id: "maint", name: "Maintenance (BNSS 144)", odia: "ଭରଣପୋଷଣ", shortMin: 20, longMin: 40, skill: "family",
    keywords: ["maintenance", "husband", "wife", "kharcha", "support money", "alimony"] },
  { id: "dv", name: "Domestic violence", odia: "ଘରୋଇ ହିଂସା", shortMin: 20, longMin: 35, skill: "family",
    keywords: ["domestic", "beat", "violence", "abuse", "harass", "dowry"] },
  { id: "mact", name: "Motor accident claim", odia: "ମୋଟର ଦୁର୍ଘଟଣା କ୍ଷତିପୂରଣ", shortMin: 25, longMin: 45, skill: "civil",
    keywords: ["accident", "vehicle", "truck", "bike", "injured", "compensation"] },
  { id: "land", name: "Land / property dispute", odia: "ଜମି ବିବାଦ", shortMin: 30, longMin: 60, skill: "civil",
    keywords: ["land", "plot", "property", "patta", "mutation", "boundary", "house"] },
  { id: "ni", name: "Cheque bounce (NI 138)", odia: "ଚେକ୍ ବାଉନ୍ସ", shortMin: 15, longMin: 30, skill: "civil",
    keywords: ["cheque", "check", "bounce", "loan", "payment"] },
  { id: "labour", name: "Wages / labour", odia: "ମଜୁରି ବିବାଦ", shortMin: 20, longMin: 35, skill: "labour",
    keywords: ["wage", "salary", "labour", "labor", "employer", "factory"] },
  { id: "juv", name: "Juvenile matter", odia: "ନାବାଳକ ମାମଲା", shortMin: 15, longMin: 25, skill: "criminal",
    keywords: ["juvenile", "minor", "child", "boy", "girl", "school"] },
];

/** Look up a case type by its id. */
export function caseType(id: CaseTypeId): CaseType {
  const t = CASE_TYPES.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown case type: ${id}`);
  return t;
}

export const COURTS: Record<CourtId, Court> = {
  BBSR: {
    id: "BBSR",
    name: "Bhubaneswar (Khurda) District Court",
    odia: "ଭୁବନେଶ୍ୱର",
    code: "KHD",
    rooms: [
      { name: "Court 1 · ADJ", building: "Main block" },
      { name: "Court 2 · CJM", building: "Main block" },
      { name: "Court 3 · Family", building: "Family Court building" },
    ],
  },
  CTC: {
    id: "CTC",
    name: "Cuttack District Court",
    odia: "କଟକ",
    code: "CTC",
    rooms: [
      { name: "Court 1 · ADJ", building: "Main block" },
      { name: "Court 2 · JMFC", building: "Main block" },
      { name: "Court 3 · Family", building: "Family Court building" },
    ],
  },
};

export const ADVOCATES: Record<CourtId, Advocate[]> = {
  BBSR: [
    { name: "S. Das", skills: ["criminal", "family"] },
    { name: "P. Mohanty", skills: ["civil", "labour"] },
    { name: "R. Behera", skills: ["criminal"] },
    { name: "A. Sahu", skills: ["family", "civil"] },
    { name: "M. Panda", skills: ["criminal", "labour"] },
  ],
  CTC: [
    { name: "K. Mishra", skills: ["criminal", "civil"] },
    { name: "L. Rout", skills: ["family"] },
    { name: "B. Jena", skills: ["criminal", "labour"] },
    { name: "T. Swain", skills: ["civil", "family"] },
    { name: "N. Pradhan", skills: ["criminal"] },
  ],
};

// The court day, in "minutes after midnight" (10:30 AM = 10*60 + 30 = 630).
export const DAY_START = 630; // 10:30 AM
export const DAY_END = 990; // 4:30 PM
export const LUNCH_START = 810; // 1:30 PM
export const LUNCH_END = 840; // 2:00 PM
export const NOON = 720; // 12:00 PM (used for "idle morning" minutes)
/** Minutes kept free after every hearing (people leaving / next case called). */
export const BUFFER = 5;
/** Most minutes one advocate can be booked in a day. */
export const MAX_ADVOCATE_MINUTES = 330;
/** Minutes an advocate needs to walk between two different court buildings. */
export const TRAVEL_GAP = 30;
/** Cases rolled over per later working day. */
export const OVERFLOW_PER_DAY = 8;
/** Furthest a case can be rolled over, in working days. */
export const OVERFLOW_MAX_DAYS = 30;

/** 630 → "10:30 AM". */
export function formatTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** The given date, or Monday if it is a Sunday (courts don't sit on Sundays). */
export function courtDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return d;
}

/** Move forward n working days, skipping Sundays. */
export function addWorkdays(date: Date, n: number): Date {
  const d = new Date(date);
  let k = 0;
  while (k < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) k++;
  }
  return d;
}
