import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { RegisterUserBody } from "@workspace/api-zod";
import { requestVerificationCode } from "../application/verification-codes";
import { verifyRecaptcha } from "../infrastructure/recaptcha";
import { parseBody } from "../../../shared/http/request";
import { HttpError, badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/auth/register/send-code", async (req, res) => {
  const input = parseBody(RegisterUserBody, req, "Invalid data");
  const { username, email, password, recaptchaToken } = input;
  const normalizedEmail = email.trim().toLowerCase();

  const isHuman = await verifyRecaptcha(recaptchaToken);
  if (!isHuman) throw badRequest("Please complete the CAPTCHA");

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, normalizedEmail)))
    .limit(1);
  if (existing.length > 0) throw new HttpError(409, "You already have an account. Please sign in or reset your password.");

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await requestVerificationCode(normalizedEmail, "register", {
    ...input,
    email: normalizedEmail,
    password: passwordHash,
  });
  if (!result.success) {
    res.status(429).json({ message: result.message });
    return;
  }
  res.json({ message: result.message });
});

export default router;
