import { describe, expect, it } from "vitest";
import { canDo, withTimeout } from "./live";

describe("roles (same rule as the database's sync_day)", () => {
  it("viewer can't change anything", () => {
    for (const k of ["register", "simulate", "overrun", "absent", "outcome", "override", "setting", "reset"] as const) {
      expect(canDo("viewer", k)).toBe(false);
    }
  });
  it("desk can only register", () => {
    expect(canDo("desk", "register")).toBe(true);
    expect(canDo("desk", "overrun")).toBe(false);
    expect(canDo("desk", "override")).toBe(false);
    expect(canDo("desk", "reset")).toBe(false);
  });
  it("registrar and demo mode can do everything", () => {
    for (const k of ["register", "overrun", "absent", "outcome", "override", "reset"] as const) {
      expect(canDo("registrar", k)).toBe(true);
      expect(canDo("demo", k)).toBe(true);
    }
  });
});

describe("offline fallback timer", () => {
  it("rejects when the network is too slow", async () => {
    await expect(withTimeout(new Promise(() => {}), 20, "load")).rejects.toThrow(/timed out/);
  });
  it("passes through a fast answer", async () => {
    await expect(withTimeout(Promise.resolve(7), 50)).resolves.toBe(7);
  });
});
