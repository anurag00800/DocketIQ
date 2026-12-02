// present.ts — small helpers that turn engine data into words for the screen:
// dates, SMS text in English and Odia, and "what to bring" lists.

import { COURTS, addWorkdays, caseType, courtDay, formatTime } from "@/lib/engine";
import type { CaseRecord, CaseTypeId, CourtId, DayState, Hearing, Level, Overflow } from "@/lib/engine";

export type Lang = "en" | "od";

/** Case ids contain "/", which doesn't work in a web address, so we use "-" there. */
export const caseSlug = (id: string) => id.replaceAll("/", "-");
export const findBySlug = (day: DayState, slug: string) => day.cases.find((c) => caseSlug(c.id) === slug);

export function hearingOf(day: DayState, id: string): Hearing | undefined {
  return day.scheduled.find((h) => h.caseId === id);
}
export function overflowOf(day: DayState, id: string): Overflow | undefined {
  return day.overflow.find((o) => o.caseId === id);
}

/** Today's court date (Monday if today is Sunday). Call only in the browser. */
export const today = () => courtDay(new Date());

const OD_DAYS = ["ରବିବାର", "ସୋମବାର", "ମଙ୍ଗଳବାର", "ବୁଧବାର", "ଗୁରୁବାର", "ଶୁକ୍ରବାର", "ଶନିବାର"];
const OD_MONTHS = ["ଜାନୁଆରୀ", "ଫେବୃଆରୀ", "ମାର୍ଚ୍ଚ", "ଅପ୍ରେଲ", "ମେ", "ଜୁନ୍", "ଜୁଲାଇ", "ଅଗଷ୍ଟ", "ସେପ୍ଟେମ୍ବର", "ଅକ୍ଟୋବର", "ନଭେମ୍ବର", "ଡିସେମ୍ବର"];

/** "Thu, 3 Dec" in English, "ଗୁରୁବାର, 3 ଡିସେମ୍ବର" in Odia (browsers lack a reliable Odia date format). */
export function fmtDate(d: Date, lang: Lang = "en"): string {
  if (lang === "od") return `${OD_DAYS[d.getDay()]}, ${d.getDate()} ${OD_MONTHS[d.getMonth()]}`;
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** The date a case will be heard: today, or N working days later. */
export function hearingDate(day: DayState, id: string): Date {
  const o = overflowOf(day, id);
  return o ? addWorkdays(today(), o.workdaysAhead) : today();
}

export const levelLabel: Record<Level, string> = { high: "High urgency", medium: "Medium urgency", low: "Routine" };
export const levelShort: Record<Level, string> = { high: "High", medium: "Medium", low: "Low" };

/** Tailwind classes for each urgency level (one colour code everywhere). */
export const levelStyle: Record<Level, { chip: string; block: string; ring: string; text: string }> = {
  high: { chip: "bg-hi-soft text-hi", block: "bg-hi-soft border-hi-edge text-[#7C2D12]", ring: "#EA580C", text: "text-hi" },
  medium: { chip: "bg-md-soft text-md", block: "bg-md-soft border-md-edge text-[#78350F]", ring: "#D97706", text: "text-md" },
  low: { chip: "bg-lo-soft text-lo", block: "bg-lo-soft border-lo-edge text-[#0C4A6E]", ring: "#0284C7", text: "text-lo" },
};

export const shortTypeName = (t: CaseTypeId) => caseType(t).name.split(" (")[0];
export const roomName = (court: CourtId, room: number) => COURTS[court].rooms[room]?.name ?? "–";
export const roomShort = (court: CourtId, room: number) => roomName(court, room).split(" ·")[0];

export interface HearingView {
  room: number;
  start: number;
  end: number;
  advocate: string;
}

/** The SMS the litigant would receive (simulated preview only). */
export function smsFor(court: CourtId, c: CaseRecord, h: HearingView | undefined, date: Date, lang: Lang): string {
  const cx = COURTS[court];
  const when = h ? `${fmtDate(date, lang)}, ${formatTime(h.start)}` : fmtDate(date, lang);
  if (lang === "od") {
    const room = h ? roomShort(court, h.room).replace("Court", "କୋର୍ଟ") : "ପରେ ଜଣାଯିବ";
    return `ପ୍ରିୟ ${c.name}, ଆପଣଙ୍କ ମାମଲା ${c.id} ର ଶୁଣାଣି ${when} ରେ ${cx.odia} କୋର୍ଟ (${room}) ରେ ହେବ। ଆଇନଗତ ସହାୟତା ଓକିଲ: ${h?.advocate ?? "ଶୀଘ୍ର ଜଣାଯିବ"}। – DLSA`;
  }
  const room = h ? roomShort(court, h.room) : "to be listed";
  return `Dear ${c.name}, your case ${c.id} will be heard on ${when} at ${cx.name.split(" District")[0]} (${room}). Legal-aid advocate: ${h?.advocate ?? "to be assigned"}. – DLSA`;
}

export function smsText(day: DayState, c: CaseRecord, lang: Lang): string {
  return smsFor(day.court, c, hearingOf(day, c.id), hearingDate(day, c.id), lang);
}

const BRING: Record<CaseTypeId, { en: string; od: string }[]> = {
  bail: [
    { en: "Copy of the FIR or charge-sheet", od: "FIR ବା ଚାର୍ଜସିଟ୍ ର କପି" },
    { en: "Jail custody certificate", od: "ଜେଲ୍ ହାଜତ ପ୍ରମାଣପତ୍ର" },
  ],
  undertrial: [
    { en: "Copy of the FIR or charge-sheet", od: "FIR ବା ଚାର୍ଜସିଟ୍ ର କପି" },
    { en: "Jail custody certificate (days in custody)", od: "ଜେଲ୍ ହାଜତ ପ୍ରମାଣପତ୍ର (କେତେ ଦିନ)" },
  ],
  maint: [
    { en: "Marriage proof (photo, card or certificate)", od: "ବିବାହ ପ୍ରମାଣ (ଫଟୋ, କାର୍ଡ ବା ପ୍ରମାଣପତ୍ର)" },
    { en: "Children's birth certificates, if any", od: "ପିଲାଙ୍କ ଜନ୍ମ ପ୍ରମାଣପତ୍ର (ଯଦି ଥାଏ)" },
  ],
  dv: [
    { en: "Any medical report or police complaint", od: "ଡାକ୍ତରୀ ରିପୋର୍ଟ ବା ପୋଲିସ୍ ଅଭିଯୋଗ (ଯଦି ଥାଏ)" },
    { en: "Names of witnesses, if any", od: "ସାକ୍ଷୀଙ୍କ ନାମ (ଯଦି ଥାଏ)" },
  ],
  mact: [
    { en: "Accident FIR and medical reports", od: "ଦୁର୍ଘଟଣା FIR ଓ ଡାକ୍ତରୀ ରିପୋର୍ଟ" },
    { en: "Bills for treatment", od: "ଚିକିତ୍ସା ବିଲ୍" },
  ],
  land: [
    { en: "Land records (patta / ROR)", od: "ଜମି ପଟ୍ଟା / ରେକର୍ଡ (ROR)" },
    { en: "Old court papers, if any", od: "ପୁରୁଣା କୋର୍ଟ କାଗଜପତ୍ର (ଯଦି ଥାଏ)" },
  ],
  ni: [
    { en: "The cheque and the bank return memo", od: "ଚେକ୍ ଓ ବ୍ୟାଙ୍କ ରିଟର୍ନ ମେମୋ" },
    { en: "Copy of the legal notice", od: "ଆଇନଗତ ନୋଟିସ୍ ର କପି" },
  ],
  labour: [
    { en: "Wage slips or attendance record", od: "ମଜୁରି ରସିଦ ବା ହାଜିରା ଖାତା" },
    { en: "Employer's name and address", od: "ମାଲିକଙ୍କ ନାମ ଓ ଠିକଣା" },
  ],
  juv: [
    { en: "Birth or school certificate (proof of age)", od: "ଜନ୍ମ ବା ସ୍କୁଲ ପ୍ରମାଣପତ୍ର (ବୟସ ପ୍ରମାଣ)" },
    { en: "A parent or guardian must come", od: "ବାପା-ମା ବା ଅଭିଭାବକ ଆସିବା ଜରୁରୀ" },
  ],
};

/** What the litigant should bring: case-specific papers + ID + certificates. */
export function whatToBring(c: CaseRecord): { en: string; od: string }[] {
  const items = [...BRING[c.type], { en: "Aadhaar card or any photo ID", od: "ଆଧାର କାର୍ଡ ବା ଯେକୌଣସି ଫଟୋ ପରିଚୟ ପତ୍ର" }];
  if (c.flags.scst) items.push({ en: "Caste certificate (SC/ST)", od: "ଜାତି ପ୍ରମାଣପତ୍ର (SC/ST)" });
  if (c.flags.bpl) items.push({ en: "BPL card", od: "BPL କାର୍ଡ" });
  return items;
}

export const ADJOURN_REASONS = [
  "Party absent",
  "Advocate absent",
  "Documents pending",
  "Witness absent",
  "Court time over",
  "Other",
] as const;
