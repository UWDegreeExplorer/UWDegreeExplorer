import type { Request, Response, NextFunction } from "express";

/**
 * Factory for a middleware that rejects blocked accounts and destroys their
 * session. The caller injects the account-status check so `shared/http` stays
 * decoupled from `identity`'s tables.
 */
export function createStatusCheck(isBlocked: (userId: number) => Promise<boolean>) {
  return async function statusCheck(req: Request, res: Response, next: NextFunction) {
    if (req.session?.userId) {
      try {
        if (await isBlocked(req.session.userId)) {
          req.session.destroy((err) => {
            if (err) {
              console.error("Error destroying session for blocked user:", err);
            }
            res.status(403).json({
              message: "Your account has been blocked by an administrator.",
            });
          });
          return;
        }
      } catch (error) {
        console.error("Status check middleware error:", error);
      }
    }
    next();
  };
}
