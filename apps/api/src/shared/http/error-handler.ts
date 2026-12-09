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
  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
  res.status(500).json({ message: "Internal Server Error" });
}
