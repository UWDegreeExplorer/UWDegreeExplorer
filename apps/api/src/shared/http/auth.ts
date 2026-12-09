import type { Request, Response, NextFunction } from "express";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

/** Rejects the request with 401 unless a user is signed in. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  next();
}

/**
 * Factory for an administrator guard middleware. The caller injects the
 * identity check so `shared/http` stays decoupled from `identity`'s tables.
 */
export function createRequireAdmin(isActiveAdmin: (userId: number) => Promise<boolean>) {
  return async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    const userId = req.session.userId;
    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    if (!(await isActiveAdmin(userId))) {
      res.status(403).json({ message: "Administrator access required" });
      return;
    }
    next();
  };
}

/** The signed-in user's id. Only call behind `requireAuth`. */
export function currentUserId(req: Request): number {
  const id = req.session.userId;
  if (!id) throw new Error("currentUserId() called on an unauthenticated request");
  return id;
}

/**
 * Same as `requireAuth`, but answers with `{ error }` — the response shape
 * used by the planner/degree endpoints.
 */
export function requireAuthJson(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
