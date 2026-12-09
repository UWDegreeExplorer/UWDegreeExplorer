import { describe, expect, it } from "vitest";
import { resolveViewer } from "./viewer";

describe("resolveViewer", () => {
  it("treats a request without a session as anonymous", () => {
    expect(resolveViewer(undefined, null)).toEqual({ kind: "anonymous" });
  });

  it("treats a session whose account no longer exists as anonymous", () => {
    expect(resolveViewer(7, null)).toEqual({ kind: "anonymous" });
  });

  it("rejects blocked accounts, administrators included", () => {
    expect(resolveViewer(7, { isAdmin: true, status: "blocked" })).toEqual({ kind: "blocked" });
  });

  it("carries the administrator flag", () => {
    expect(resolveViewer(7, { isAdmin: true, status: "active" })).toEqual({
      kind: "signed-in",
      viewer: { id: 7, isAdmin: true },
    });
  });
});
