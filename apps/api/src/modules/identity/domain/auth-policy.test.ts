import { describe, expect, it } from "vitest";
import { computeFailedLoginState, isAccountLocked, LOCKOUT_DURATION_MS, MAX_LOGIN_ATTEMPTS } from "./auth-policy";

describe("auth policy", () => {
  it("reports locked only when lockoutUntil is in the future", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    expect(isAccountLocked({ lockoutUntil: null }, now)).toBe(false);
    expect(isAccountLocked({ lockoutUntil: new Date("2026-01-01T11:59:59Z") }, now)).toBe(false);
    expect(isAccountLocked({ lockoutUntil: new Date("2026-01-01T12:05:00Z") }, now)).toBe(true);
  });

  it("locks account on reaching MAX_LOGIN_ATTEMPTS", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    const before = computeFailedLoginState(MAX_LOGIN_ATTEMPTS - 2, now);
    expect(before.locked).toBe(false);
    expect(before.lockoutUntil).toBeNull();

    const atLimit = computeFailedLoginState(MAX_LOGIN_ATTEMPTS - 1, now);
    expect(atLimit.locked).toBe(true);
    expect(atLimit.lockoutUntil?.getTime()).toBe(now.getTime() + LOCKOUT_DURATION_MS);
  });
});
