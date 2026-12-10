import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const isTest = () => process.env.NODE_ENV === "test" || process.env.VITEST === "true";

/**
 * Signed-in requests are counted per account, others per IP. Students on
 * campus Wi-Fi can share a few public IPs, so counting signed-in users by
 * IP would let one building exhaust everybody's allowance.
 */
const accountOrIp = (req: Request) =>
  req.session?.userId ? `user:${req.session.userId}` : `ip:${ipKeyGenerator(req.ip ?? "")}`;

/** General API limit; generous to allow notification polling. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  keyGenerator: accountOrIp,
  skip: isTest,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

/** Brute-force protection for credential and verification-code endpoints; counted per IP. */
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  skip: isTest,
  message: { message: "Too many authentication attempts, please try again after a minute" },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
