import { rateLimit } from "express-rate-limit";

/** General API limit; generous to allow notification polling. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

/** Brute-force protection for credential endpoints. */
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  message: { message: "Too many login attempts, please try again after a minute" },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
