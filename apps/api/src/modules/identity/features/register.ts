import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { RegisterUserBody } from "@workspace/api-zod";
import { establishSession } from "../../../shared/http/session";
import { verifyRecaptcha } from "../infrastructure/recaptcha";
import { toPublicUser } from "../domain/public-user";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_UNVERIFIED_REGISTER !== "true") {
    res.status(403).json({ message: "Email verification is required for registration" });
    return;
  }

  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid registration data" });
    return;
  }
  const { username, displayName, email, password, recaptchaToken } = parsed.data;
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
  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      displayName,
      email: normalizedEmail,
      passwordHash,
    })
    .returning();

  if (!user) {
    res.status(500).json({ message: "Failed to create user" });
    return;
  }

  await establishSession(req, user.id);
  res.json(toPublicUser(user));
});

export default router;
