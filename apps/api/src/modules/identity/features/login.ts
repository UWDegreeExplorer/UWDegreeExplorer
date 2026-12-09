import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { LoginUserBody } from "@workspace/api-zod";
import { verifyRecaptcha } from "../infrastructure/recaptcha";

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

  const [user] = await db
    .select()
    .from(usersTable)
    .where(or(eq(usersTable.username, identifier), eq(usersTable.email, identifier)))
    .limit(1);

  if (!user) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const newAttempts = user.loginAttempts + 1;
    let lockoutUntil = user.lockoutUntil;
    if (newAttempts >= 5) {
      lockoutUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await db.update(usersTable).set({ loginAttempts: newAttempts, lockoutUntil }).where(eq(usersTable.id, user.id));
    res.status(401).json({ message: newAttempts >= 5 ? "Account locked for 15 minutes." : "Invalid credentials" });
    return;
  }

  if (user.loginAttempts > 0 || user.lockoutUntil) {
    await db.update(usersTable).set({ loginAttempts: 0, lockoutUntil: null }).where(eq(usersTable.id, user.id));
  }

  if (user.status === "blocked") {
    res.status(403).json({ message: "Your account has been blocked. Reason: " + (user.blockedReason || "No reason provided") });
    return;
  }

  req.session.userId = user.id;
  res.json({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    isAdmin: user.isAdmin,
    isStudentVerified: user.isStudentVerified,
    studentEmail: user.studentEmail,
    createdAt: user.createdAt,
    status: user.status,
  });
});

export default router;
