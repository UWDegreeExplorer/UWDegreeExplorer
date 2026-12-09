import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { RegisterUserBody } from "@workspace/api-zod";
import { requestVerificationCode } from "../application/verification-codes";
import { verifyRecaptcha } from "../infrastructure/recaptcha";

const router: IRouter = Router();

router.post("/auth/register/send-code", async (req, res) => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid data" });
    return;
  }
  const { username, email, password, recaptchaToken } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  const isHuman = await verifyRecaptcha(recaptchaToken);
  if (!isHuman) {
    res.status(400).json({ message: "Please complete the CAPTCHA" });
    return;
  }

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, normalizedEmail)))
    .limit(1);
  if (existing.length > 0) {
    res.status(409).json({ message: "You already have an account. Please sign in or reset your password." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await requestVerificationCode(normalizedEmail, "register", {
    ...parsed.data,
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
