import type { Request, Response, NextFunction } from "express";
import { logger } from "../infrastructure/logger";
import { HttpError } from "./errors";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
  res.status(500).json({ message: "Internal Server Error" });
}
