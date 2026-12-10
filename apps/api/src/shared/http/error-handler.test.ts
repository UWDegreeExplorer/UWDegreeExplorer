import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import { errorHandler } from "./error-handler";

function respond(err: unknown) {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  errorHandler(err, { method: "POST", originalUrl: "/x" } as Request, res as unknown as Response, () => {});
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}

describe("errorHandler", () => {
  it("answers 409 when a unique constraint stopped a racing insert", () => {
    expect(respond(Object.assign(new Error("dup"), { code: "23505" }))).toEqual({ status: 409, body: { message: "Already exists" } });
    // drizzle wraps the pg error
    expect(respond(Object.assign(new Error("Failed query"), { cause: { code: "23505" } })).status).toBe(409);
  });

  it("hides other database errors behind a 500", () => {
    expect(respond(Object.assign(new Error("boom"), { code: "42P01" }))).toEqual({
      status: 500,
      body: { message: "Internal Server Error" },
    });
  });
});
