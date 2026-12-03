import { describe, expect, it } from "vitest";
import { caseNumberToPath } from "./case-number";

describe("caseNumberToPath (landing page 'Find my hearing')", () => {
  it("accepts slashes, spaces, dashes and lower case", () => {
    for (const s of ["DLSA/KHD/26/1418", "dlsa khd 26 1418", "DLSA-KHD-26-1418", "  dlsa / khd / 26 / 1418 "]) {
      expect(caseNumberToPath(s)).toBe("DLSA-KHD-26-1418");
    }
  });
  it("gives an empty string for blank input", () => {
    expect(caseNumberToPath("   ")).toBe("");
  });
});
