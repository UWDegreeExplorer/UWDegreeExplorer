import type { NextFunction, Request, Response } from "express";
import { isAllowedOrigin } from "./cors";
import { forbidden } from "./errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF guard. The session cookie is sent cross-site (SameSite=None in
 * production), so a page on another site could submit a form to the API
 * with the user's cookie. Browsers name the page's origin on every
 * cross-site write, so writes from an origin we do not serve are refused.
 * Requests without Origin and Sec-Fetch-Site come from non-browser clients,
 * which have no victim's cookie to borrow.
 */
export function sameOriginWrites(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  if (origin ? !isAllowedOrigin(origin) : req.get("sec-fetch-site") === "cross-site") {
    throw forbidden("Cross-site request refused");
  }
  next();
}
