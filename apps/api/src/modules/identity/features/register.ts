import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { RegisterUserBody } from "@workspace/api-zod";
import { establishSession } from "../../../shared/http/session";
import { verifyRecaptcha } from "../infrastructure/recaptcha";
import { toPublicUser } from "../domain/public-user";
import { parseBody } from "../../../shared/http/request";
import { HttpError, badRequest, forbidden } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_UNVERIFIED_REGISTER !== "true") throw forbidden("Email verification is required for registration");

  const input = parseBody(RegisterUserBody, req, "Invalid registration data");
  const { username, displayName, email, password, recaptchaToken } = input;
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
