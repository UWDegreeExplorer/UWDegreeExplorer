import { describe, expect, it } from "vitest";
import { toPublicUser } from "./public-user";

describe("toPublicUser", () => {
  it("strips sensitive fields and applies avatar fallback/override", () => {
    const dbRow = {
      id: 1,
      username: "alice",
      displayName: "Alice",
      email: "alice@example.com",
      passwordHash: "secret-hash",
      isAdmin: false,
      isStudentVerified: true,
      studentEmail: "alice@uwaterloo.ca",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      avatarUrl: null,
      status: "active",
    };

    const pub = toPublicUser(dbRow);
    expect(pub).not.toHaveProperty("passwordHash");
    expect(pub.avatarUrl).toBeNull();
    expect(pub.status).toBe("active");

    const withOverride = toPublicUser(dbRow, { avatarUrl: "https://example.com/a.png" });
    expect(withOverride.avatarUrl).toBe("https://example.com/a.png");
  });
});
