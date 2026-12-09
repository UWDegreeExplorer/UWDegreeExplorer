import { rateLimit } from "express-rate-limit";

const isTest = () => process.env.NODE_ENV === "test" || process.env.VITEST === "true";

/** General API limit; generous to allow notification polling. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  skip: isTest,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

/** Brute-force protection for credential and verification-code endpoints. */
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  skip: isTest,
  message: { message: "Too many authentication attempts, please try again after a minute" },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
