import { describe, expect, it } from "vitest";
import { isAccountLocked } from "./auth-policy";

describe("auth policy", () => {
  it("reports locked only when lockoutUntil is in the future", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    expect(isAccountLocked({ lockoutUntil: null }, now)).toBe(false);
    expect(isAccountLocked({ lockoutUntil: new Date("2026-01-01T11:59:59Z") }, now)).toBe(false);
    expect(isAccountLocked({ lockoutUntil: new Date("2026-01-01T12:05:00Z") }, now)).toBe(true);
  });
});
