import type { Request, Response, NextFunction } from "express";
import { logger } from "../infrastructure/logger";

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
              logger.error({ err }, "Error destroying session for blocked user");
            }
            res.status(403).json({
              message: "Your account has been blocked by an administrator.",
            });
          });
          return;
        }
      } catch (error) {
        logger.error({ error }, "Status check middleware error");
      }
    }
    next();
  };
}
