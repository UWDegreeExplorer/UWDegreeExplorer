import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { verifyCode } from "../application/verification-codes";
import { emailVerificationsTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/auth/reset-password/verify", async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword || newPassword.length < 6) res.status(400).json({ message: "Invalid" });
  if (!email || !code || !newPassword || newPassword.length < 6) return;
  const result = await verifyCode(email, code);
  if (!result.success) res.status(400).json({ message: result.message });
  if (!result.success) return;
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ passwordHash, loginAttempts: 0, lockoutUntil: null }).where(eq(usersTable.email, email));
  await db.delete(emailVerificationsTable).where(eq(emailVerificationsTable.email, email));
  res.json({ message: "Success" });
});

export default router;
