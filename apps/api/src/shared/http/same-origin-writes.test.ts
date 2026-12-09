import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import { sameOriginWrites } from "./same-origin-writes";

function run(method: string, headers: Record<string, string>) {
  const req = { method, get: (name: string) => headers[name.toLowerCase()] } as unknown as Request;
  const next = vi.fn();
  sameOriginWrites(req, {} as Response, next);
  return next;
}

describe("sameOriginWrites", () => {
  it("lets reads through from anywhere", () => {
    expect(run("GET", { origin: "https://evil.example" })).toHaveBeenCalled();
  });

  it("lets writes through from our own sites", () => {
    expect(run("POST", { origin: "https://uwdegree.org" })).toHaveBeenCalled();
    expect(run("DELETE", { origin: "https://admin.uwdegree.org" })).toHaveBeenCalled();
    expect(run("POST", { origin: "http://localhost:5173" })).toHaveBeenCalled();
  });

  it("refuses writes from another site", () => {
    expect(() => run("POST", { origin: "https://evil.example" })).toThrow("Cross-site request refused");
    expect(() => run("POST", { origin: "https://uwdegree.org.evil.example" })).toThrow();
    expect(() => run("POST", { "sec-fetch-site": "cross-site" })).toThrow();
  });

  it("lets non-browser clients through", () => {
    expect(run("POST", {})).toHaveBeenCalled();
  });
});
