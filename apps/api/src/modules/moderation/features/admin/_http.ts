import type { Response } from "express";
import { ModerationRuleViolation } from "../../domain/moderation-policy";
import { NotFound } from "../../application/errors";

/** Parses a positive integer route/query parameter. */
export function intParam(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Maps moderation errors to HTTP responses; rethrows anything else. */
export function sendModerationError(res: Response, err: unknown): void {
  if (err instanceof NotFound) {
    res.status(404).json({ message: err.message });
    return;
  }
  if (err instanceof ModerationRuleViolation) {
    res.status(409).json({ message: err.message });
    return;
  }
  throw err;
}
