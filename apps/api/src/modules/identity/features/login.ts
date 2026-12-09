import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { LoginUserBody } from "@workspace/api-zod";
import { establishSession } from "../../../shared/http/session";
import { verifyRecaptcha } from "../infrastructure/recaptcha";
import { toPublicUser } from "../domain/public-user";
import { computeFailedLoginState, isAccountLocked } from "../domain/auth-policy";

const router: IRouter = Router();

router.post("/auth/login", async (req, res) => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }
  const { identifier, password, recaptchaToken } = parsed.data;

  const isHuman = await verifyRecaptcha(recaptchaToken);
  if (!isHuman) {
    res.status(400).json({ message: "Please complete the CAPTCHA" });
    return;
  }

  const normalized = identifier.trim();
  const [user] = await db
    .select()
    .from(usersTable)
    .where(or(eq(usersTable.username, normalized), eq(usersTable.email, normalized.toLowerCase())))
    .limit(1);

  if (!user) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  if (isAccountLocked(user)) {
    res.status(401).json({ message: "Account locked for 15 minutes." });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const next = computeFailedLoginState(user.loginAttempts);
    await db
      .update(usersTable)
      .set({ loginAttempts: next.loginAttempts, lockoutUntil: next.lockoutUntil })
      .where(eq(usersTable.id, user.id));
    res.status(401).json({
      message: next.locked ? "Account locked for 15 minutes." : "Invalid credentials",
    });
    return;
  }

  if (user.loginAttempts > 0 || user.lockoutUntil) {
    await db
      .update(usersTable)
      .set({ loginAttempts: 0, lockoutUntil: null })
      .where(eq(usersTable.id, user.id));
  }

  if (user.status === "blocked") {
    res.status(403).json({
      message: "Your account has been blocked. Reason: " + (user.blockedReason || "No reason provided"),
    });
    return;
  }

  await establishSession(req, user.id);
  res.json(toPublicUser(user));
});

export default router;
