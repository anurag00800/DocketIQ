// detect.ts — read the plain-words description and guess the case type.
//
// How it works, in plain English:
// 1. For each case type, count how many of its keywords appear in the text.
// 2. The type with the most matching words wins (ties go to the type listed first).
// 3. Confidence goes up with more matching words and down if two types tie.
// 4. Separately, find numbers like "14 months", "300 days" or "3 years" and decide
//    what they mean from the nearest clue word in the same sentence:
//      jail / custody / prison  -> custody days
//      maximum / punishment     -> maximum sentence (years)
//      pending / filed / since  -> case age (months)

import { CASE_TYPES } from "./reference";
import type { CaseTypeId } from "./types";

export interface Detection {
  type: CaseTypeId | null;
  /** 0 to 1. */
  confidence: number;
  confidenceLabel: "high" | "medium" | "low" | "none";
  /** The keywords that matched for the winning type. */
  matched: string[];
  /** Hit counts for every type that matched at least once (biggest first). */
  candidates: { type: CaseTypeId; hits: number }[];
  /** Numbers found in the text (only the ones we could understand). */
  extracted: {
    custodyDays?: number;
    maxSentenceYears?: number;
    ageMonths?: number;
  };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True if the word appears at the start of a word ("bail" matches "bailed", not "obtain"). */
function hasWord(text: string, word: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(word)}`, "i").test(text);
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, a: 1, an: 1,
};

// "14 months", "2.5 years", "two years", "300 din"
const AMOUNT =
  /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|an?)\s*(days?|din|weeks?|months?|mahina|years?|yrs?|saal|barsa)\b/gi;

type Meaning = "max" | "custody" | "age";

// Clue words for each meaning.
const CLUES: { meaning: Meaning; re: RegExp }[] = [
  { meaning: "max", re: /\b(maximum|max|punish\w*|sentence|saja|imprisonment|up\s*to|upto)\b/gi },
  { meaning: "custody", re: /\b(jail|custody|prison|remand|lock-?up|detain\w*|detention|arrest\w*|inside)\b/gi },
  { meaning: "age", re: /\b(pending|filed|since|ago|waiting|going on|old case)\b/gi },
];

function toDays(n: number, unit: string): number {
  const u = unit.toLowerCase();
  if (u.startsWith("d")) return n;
  if (u.startsWith("w")) return n * 7;
  if (u.startsWith("m")) return n * 30;
  return n * 365; // years / saal / barsa
}

function extractNumbers(text: string): Detection["extracted"] {
  const out: Detection["extracted"] = {};
  // Work sentence by sentence so a clue in one sentence doesn't affect another.
  for (const sentence of text.split(/[.!?\n;]+/)) {
    const clues: { meaning: Meaning; at: number }[] = [];
    for (const c of CLUES) {
      for (const m of sentence.matchAll(c.re)) clues.push({ meaning: c.meaning, at: m.index ?? 0 });
    }
    if (!clues.length) continue;
    for (const m of sentence.matchAll(AMOUNT)) {
      const raw = m[1].toLowerCase();
      const n = NUMBER_WORDS[raw] ?? parseFloat(raw);
      if (!Number.isFinite(n) || n <= 0) continue;
      const at = m.index ?? 0;
      // The nearest clue word decides what the number means.
      // A clue just BEFORE the number counts as a bit nearer than one after it.
      let best = clues[0];
      let bestDist = Infinity;
      for (const c of clues) {
        const d = c.at <= at ? at - c.at : (c.at - at) * 1.5;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      const days = toDays(n, m[2]);
      if (best.meaning === "custody" && out.custodyDays === undefined) out.custodyDays = Math.round(days);
      if (best.meaning === "max" && out.maxSentenceYears === undefined)
        out.maxSentenceYears = Math.round((days / 365) * 10) / 10;
      if (best.meaning === "age" && out.ageMonths === undefined) out.ageMonths = Math.round(days / 30);
    }
  }
  return out;
}

export function detect(text: string): Detection {
  const s = text.toLowerCase();
  const candidates = CASE_TYPES.map((t) => {
    const words = t.keywords.filter((w) => hasWord(s, w));
    return { type: t.id, words, hits: words.length };
  }).filter((c) => c.hits > 0);

  // Most hits first; for equal hits keep the original type order (sort is stable).
  const ranked = [...candidates].sort((a, b) => b.hits - a.hits);
  const extracted = extractNumbers(text);

  if (!ranked.length) {
    return { type: null, confidence: 0, confidenceLabel: "none", matched: [], candidates: [], extracted };
  }
  const best = ranked[0];
  const second = ranked[1]?.hits ?? 0;
  // 1 word -> 0.6, 2 words -> 0.8, 3+ words -> 1.0; a tie with another type cuts it by 40%.
  let confidence = Math.min(1, 0.4 + 0.2 * best.hits);
  if (second === best.hits) confidence *= 0.6;
  confidence = Math.round(confidence * 100) / 100;
  const confidenceLabel = confidence >= 0.75 ? "high" : confidence >= 0.5 ? "medium" : "low";

  return {
    type: best.type,
    confidence,
    confidenceLabel,
    matched: best.words,
    candidates: ranked.map(({ type, hits }) => ({ type, hits })),
    extracted,
  };
}
