// case-number.ts — turn whatever a litigant types into the URL form of a case number.
// "DLSA/KHD/26/1418", "dlsa khd 26 1418" or "DLSA-KHD-26-1418" → "DLSA-KHD-26-1418".
// (The litigant page turns the dashes back into slashes.)
export function caseNumberToPath(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s/]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
