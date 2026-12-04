import { describe, expect, it } from "vitest";
import { MAX_NOTICE_CHARS, buildNotice, isValidEmail } from "./email";

describe("email notice", () => {
  it("accepts normal addresses and rejects bad or multiple ones", () => {
    expect(isValidEmail("family@example.com")).toBe(true);
    expect(isValidEmail("a.b+c@soa.ac.in")).toBe(true);
    expect(isValidEmail("no-at-sign.com")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a@b.com, c@d.com")).toBe(false);
    expect(isValidEmail("a@b.com\nBcc: x@y.com")).toBe(false);
  });

  it("puts Odia first, English second, and says the case is simulated", () => {
    const n = buildNotice({ caseId: "DLSA-KHD-26-1418", od: "ପ୍ରିୟ ସୁଶୀଳା", en: "Dear Sushila" });
    expect(n.subject).toContain("DLSA-KHD-26-1418");
    expect(n.text.indexOf("ପ୍ରିୟ")).toBeLessThan(n.text.indexOf("Dear"));
    expect(n.text).toContain("simulated");
  });

  it("removes line breaks, escapes HTML and cuts long text", () => {
    const n = buildNotice({ caseId: "X\r\nBcc: evil@x.com", od: "<b>hi</b>", en: "y".repeat(5000) });
    expect(n.subject).not.toMatch(/[\r\n]/);
    expect(n.html).toContain("&lt;b&gt;hi&lt;/b&gt;");
    expect(n.text).not.toContain("y".repeat(MAX_NOTICE_CHARS + 1));
  });
});
