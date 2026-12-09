import { describe, expect, it } from "vitest";
import { assertCanBlock, displayStatus, ModerationRuleViolation, roleOf } from "./moderation-policy";

describe("moderation policy", () => {
  it("computes display status from stored status and open report count", () => {
    expect(displayStatus("hidden", 5)).toBe("hidden");
    expect(displayStatus("visible", 2)).toBe("flagged");
    expect(displayStatus("visible", 0)).toBe("visible");
  });

  it("maps admin flag to role", () => {
    expect(roleOf({ isAdmin: true })).toBe("admin");
    expect(roleOf({ isAdmin: false })).toBe("member");
  });

  it("forbids blocking self or another administrator", () => {
    expect(() => assertCanBlock(1, { id: 1, isAdmin: false })).toThrow(ModerationRuleViolation);
    expect(() => assertCanBlock(1, { id: 2, isAdmin: true })).toThrow(ModerationRuleViolation);
    expect(() => assertCanBlock(1, { id: 2, isAdmin: false })).not.toThrow();
  });
});
