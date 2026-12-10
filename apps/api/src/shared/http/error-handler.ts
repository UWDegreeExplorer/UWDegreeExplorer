import type { Request, Response, NextFunction } from "express";
import { logger } from "../infrastructure/logger";
import { HttpError } from "./errors";
import { NotFoundError, RuleViolationError } from "../errors";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof NotFoundError || err instanceof RuleViolationError) {
    res.status(err instanceof NotFoundError ? 404 : 409).json({ message: err.message });
    return;
  }
  if (isUniqueViolation(err)) {
    // Two requests raced to create the same thing (e.g. the same username);
    // the database's unique constraint kept one of them.
    res.status(409).json({ message: "Already exists" });
    return;
  }
  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
  res.status(500).json({ message: "Internal Server Error" });
}

/** Postgres 23505, raised directly by pg or wrapped by drizzle as the error's cause. */
function isUniqueViolation(err: unknown): boolean {
  const code = (e: unknown) => (e as { code?: unknown } | null)?.code;
  return code(err) === "23505" || code((err as { cause?: unknown } | null)?.cause) === "23505";
}
