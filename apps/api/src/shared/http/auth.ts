import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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
 * Rejects the request unless the signed-in user is an administrator.
 * Admin status is read from the database on every request so revoking it
 * takes effect immediately.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  const [user] = await db
    .select({ isAdmin: usersTable.isAdmin, status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (!user?.isAdmin || user.status === "blocked") {
    res.status(403).json({ message: "Administrator access required" });
    return;
  }
  next();
}

/** The signed-in user's id. Only call behind `requireAuth`. */
export function currentUserId(req: Request): number {
  const id = req.session.userId;
  if (!id) throw new Error("currentUserId() called on an unauthenticated request");
  return id;
}

export function publicAuthorName(opts: { isAnonymous: boolean; realName: string | null }): string {
  if (opts.isAnonymous || !opts.realName) return "Anonymous";
  return opts.realName;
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
