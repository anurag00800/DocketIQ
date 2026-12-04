// csv.ts — export today's cause list as a spreadsheet file, and import new cases from one.
//
// CSV = "comma-separated values": a plain text table that Excel and Google Sheets open.
// Import checks every row and explains each problem in plain English, so the desk can
// fix the file instead of guessing.

import { CASE_TYPES, COURTS, caseType, formatTime } from "./reference";
import { detect } from "./detect";
import type { CaseInput, CaseTypeId, CourtId, DayState } from "./types";

/** Put quotes around a value if it contains a comma, quote or new line. */
function cell(v: string | number | boolean): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Today's cause list as CSV text (one row per hearing, then the rolled-over cases). */
export function causeListCsv(day: DayState, dateLabel = ""): string {
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  const rows: (string | number | boolean)[][] = [
    ["date", "start", "end", "courtroom", "building", "case_id", "litigant", "case_type", "urgency_score", "urgency_level", "advocate", "skill_match", "status"],
  ];
  const court = COURTS[day.court];
  for (const h of day.scheduled.slice().sort((a, b) => a.start - b.start || a.room - b.room)) {
    const c = byId.get(h.caseId)!;
    rows.push([
      dateLabel, formatTime(h.start), formatTime(h.end), court.rooms[h.room].name, court.rooms[h.room].building,
      c.id, c.name, caseType(c.type).name, c.triage.score, c.triage.level, h.advocate, h.skillMatch ? "yes" : "no", c.status,
    ]);
  }
  for (const o of day.overflow) {
    const c = byId.get(o.caseId)!;
    rows.push([
      `+${o.workdaysAhead} working day(s)`, "", "", "", "", c.id, c.name, caseType(c.type).name,
      c.triage.score, c.triage.level, "", "", "rolled over",
    ]);
  }
  return rows.map((r) => r.map(cell).join(",")).join("\n") + "\n";
}

/** Split CSV text into rows of cells (handles quotes and commas inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  const src = text.replace(/^﻿/, ""); // drop Excel's invisible marker at the start
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

/** The columns the import understands. Only `name` is required. */
export const IMPORT_COLUMNS: { name: string; meaning: string; example: string }[] = [
  { name: "name", meaning: "Litigant's name (required)", example: "Ramesh Majhi" },
  { name: "type", meaning: `Case type: ${CASE_TYPES.map((t) => t.id).join(", ")}. Leave empty to detect it from the description.`, example: "bail" },
  { name: "description", meaning: "What happened, in plain words", example: "In jail for 14 months, theft case" },
  { name: "custody_days", meaning: "Days already in custody (number)", example: "420" },
  { name: "max_sentence_years", meaning: "Maximum sentence in years (number)", example: "3" },
  { name: "pending_months", meaning: "Months the case has been pending (number)", example: "14" },
  { name: "first_time", meaning: "First-time offender: yes / no", example: "no" },
  { name: "death_or_life", meaning: "Punishable by death or life imprisonment: yes / no", example: "no" },
  { name: "long_hearing", meaning: "Long hearing expected: yes / no", example: "no" },
  { name: "scst", meaning: "SC/ST: yes / no", example: "yes" },
  { name: "bpl", meaning: "BPL card: yes / no", example: "yes" },
  { name: "woman", meaning: "Woman: yes / no", example: "no" },
  { name: "child", meaning: "Child: yes / no", example: "no" },
  { name: "senior", meaning: "Senior citizen (60+): yes / no", example: "no" },
  { name: "disability", meaning: "Disability: yes / no", example: "no" },
];

export interface ImportResult {
  inputs: CaseInput[];
  errors: { row: number; message: string }[];
}

const YES = new Set(["yes", "y", "true", "1", "haan", "ha"]);
const NO = new Set(["no", "n", "false", "0", "", "na"]);

/**
 * Turn CSV text into new cases for `court`. Case numbers continue from `nextIndex`.
 * Row numbers in errors match the spreadsheet (row 1 = the header).
 */
export function parseCasesCsv(text: string, court: CourtId, nextIndex: number): ImportResult {
  const rows = parseCsv(text);
  const errors: ImportResult["errors"] = [];
  const inputs: CaseInput[] = [];
  if (!rows.length) return { inputs, errors: [{ row: 1, message: "The file is empty." }] };

  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const known = new Set(IMPORT_COLUMNS.map((c) => c.name));
  if (!header.includes("name")) errors.push({ row: 1, message: 'The header row needs a "name" column.' });
  const unknown = header.filter((h) => h && !known.has(h));
  if (unknown.length) errors.push({ row: 1, message: `Unknown column(s) ignored: ${unknown.join(", ")}.` });
  if (!header.includes("name")) return { inputs, errors };

  rows.slice(1).forEach((r, i) => {
    const rowNo = i + 2;
    const get = (col: string) => (header.indexOf(col) >= 0 ? (r[header.indexOf(col)] ?? "").trim() : "");
    const problems: string[] = [];
    const num = (col: string) => {
      const v = get(col);
      if (v === "") return 0;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) { problems.push(`"${col}" must be a number ≥ 0 (got "${v}")`); return 0; }
      return n;
    };
    const yes = (col: string) => {
      const v = get(col).toLowerCase();
      if (YES.has(v)) return true;
      if (!NO.has(v)) problems.push(`"${col}" must be yes or no (got "${get(col)}")`);
      return false;
    };

    const name = get("name").slice(0, 80);
    if (!name) problems.push('"name" is empty');
    const description = get("description").slice(0, 2000);
    let type = get("type").toLowerCase() as CaseTypeId;
    if (type && !CASE_TYPES.some((t) => t.id === type)) {
      problems.push(`unknown type "${get("type")}" (use one of: ${CASE_TYPES.map((t) => t.id).join(", ")})`);
    }
    if (!type) {
      const d = detect(description);
      if (d.type) type = d.type;
      else problems.push('no "type" given and none could be detected from the description');
    }
    const flags = { scst: yes("scst"), bpl: yes("bpl"), woman: yes("woman"), child: yes("child"), senior: yes("senior"), disability: yes("disability") };
    const input: CaseInput = {
      id: `DLSA/${COURTS[court].code}/26/${1400 + nextIndex + inputs.length}`,
      name,
      court,
      type,
      custodyDays: Math.round(num("custody_days")),
      maxSentenceYears: num("max_sentence_years"),
      firstTimeOffender: yes("first_time"),
      punishableByDeathOrLife: yes("death_or_life"),
      ageMonths: Math.round(num("pending_months")),
      longHearing: yes("long_hearing"),
      flags: { ...flags, child: flags.child || type === "juv" },
      filed: nextIndex + inputs.length,
      text: description,
      registeredDaysAgo: 0,
    };
    if (problems.length) errors.push({ row: rowNo, message: problems.join("; ") });
    else inputs.push(input);
  });
  return { inputs, errors };
}
