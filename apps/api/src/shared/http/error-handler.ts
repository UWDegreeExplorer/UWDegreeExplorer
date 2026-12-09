import type { Request, Response, NextFunction } from "express";
import { logger } from "../infrastructure/logger";

/** Thrown from a slice to end the request with a specific status. */
export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  logger.error({ err }, "Unhandled error");
  res.status(500).json({ message: err.message || "Internal Server Error" });
}
