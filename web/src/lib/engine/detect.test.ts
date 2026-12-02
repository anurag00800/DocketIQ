import { describe, expect, it } from "vitest";
import { detect } from "./detect";

describe("detect: case type from plain words", () => {
  it("finds a bail case and the numbers in the demo example", () => {
    const d = detect(
      "My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years. " +
        "We are tribal and have a BPL card, we cannot afford a lawyer.",
    );
    expect(d.type).toBe("bail");
    expect(d.matched).toContain("jail");
    expect(d.extracted.custodyDays).toBe(420);
    expect(d.extracted.maxSentenceYears).toBe(3);
  });
  it("recognises each type from typical words", () => {
    expect(detect("husband stopped giving kharcha to wife").type).toBe("maint");
    expect(detect("she is beaten for dowry, domestic violence").type).toBe("dv");
    expect(detect("truck accident, he was injured").type).toBe("mact");
    expect(detect("boundary dispute over our land plot").type).toBe("land");
    expect(detect("the cheque bounced").type).toBe("ni");
    expect(detect("factory employer did not pay wages").type).toBe("labour");
    expect(detect("a juvenile, minor boy").type).toBe("juv");
    expect(detect("undertrial for 2 years, half of sentence served, section 479").type).toBe("undertrial");
  });
  it("more matching words = higher confidence; nothing matched = none", () => {
    expect(detect("bail").confidence).toBeLessThan(detect("bail jail custody arrest").confidence);
    expect(detect("bail jail custody arrest").confidenceLabel).toBe("high");
    const none = detect("hello there");
    expect(none.type).toBeNull();
    expect(none.confidenceLabel).toBe("none");
  });
  it("matches whole-word starts only (no false hits inside other words)", () => {
    expect(detect("we want to obtain a copy").type).toBeNull(); // "obtain" must not match "bail"
  });
  it("extracts custody, sentence and case age from different units", () => {
    expect(detect("in custody for 300 days").extracted.custodyDays).toBe(300);
    expect(detect("arrested two years ago and still in jail for 2 years").extracted.custodyDays).toBe(730);
    expect(detect("the case is pending for 2 years").extracted.ageMonths).toBe(24);
    expect(detect("punishable with imprisonment up to 7 years").extracted.maxSentenceYears).toBe(7);
  });
});
