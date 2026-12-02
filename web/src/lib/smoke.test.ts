// A tiny "is the test tool working?" check. Real engine tests arrive in Phase 1.
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("setup", () => {
  it("runs tests and resolves the @/ shortcut", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});
