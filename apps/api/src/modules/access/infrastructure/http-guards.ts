import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../../../shared/http/errors";
import { logger } from "../../../shared/infrastructure/logger";
import { findAccountStanding } from "../../identity/public";
import { resolveViewer, type Viewer } from "../domain/viewer";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by `identifyViewer` on every /api request; null when signed out. */
      viewer?: Viewer | null;
    }
  }
}

/**
 * Runs once per API request: looks up the session's account, signs out
 * blocked accounts and exposes the result as `req.viewer`.
 */
export async function identifyViewer(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = req.session?.userId;
  const resolution = resolveViewer(userId, userId ? await findAccountStanding(userId) : null);

  if (resolution.kind === "blocked") {
    req.session.destroy((err) => {
      if (err) logger.error({ err }, "Error destroying session for blocked user");
      res.status(403).json({ message: "Your account has been blocked by an administrator." });
    });
    return;
  }

  req.viewer = resolution.kind === "signed-in" ? resolution.viewer : null;
  next();
}

/** Rejects the request with 401 unless an active account is signed in. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.viewer) throw new HttpError(401, "Unauthorized");
  next();
}

/** Rejects the request unless the signed-in account is an administrator. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.viewer) throw new HttpError(401, "Unauthorized");
  if (!req.viewer.isAdmin) throw new HttpError(403, "Administrator access required");
  next();
}

/** The signed-in viewer, or null for anonymous requests. */
export function optionalViewer(req: Request): Viewer | null {
  return req.viewer ?? null;
}

/** The signed-in viewer. Only call behind `requireAuth`. */
export function currentViewer(req: Request): Viewer {
  if (!req.viewer) throw new Error("currentViewer() called on an unauthenticated request");
  return req.viewer;
}

/** The signed-in user's id. Only call behind `requireAuth`. */
export function currentUserId(req: Request): number {
  return currentViewer(req).id;
}
