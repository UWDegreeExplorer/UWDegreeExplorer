import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, emailVerificationsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { verifyCode } from "../application/verification-codes";
import { endAllSessions } from "../application/accounts";

const router: IRouter = Router();

const ResetPasswordBody = z.object({
  email: z.string().email(),
  code: z.string().trim().min(1),
  newPassword: z.string().min(6),
});

router.post("/auth/reset-password/verify", async (req, res) => {
  const parsed = ResetPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid" });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const result = await verifyCode(normalizedEmail, parsed.data.code, "reset_password");
  if (!result.success) {
    res.status(400).json({ message: result.message });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  const [updated] = await db
    .update(usersTable)
    .set({ passwordHash, loginAttempts: 0, lockoutUntil: null })
    .where(eq(usersTable.email, normalizedEmail))
    .returning({ id: usersTable.id });

  await db.delete(emailVerificationsTable).where(eq(emailVerificationsTable.email, normalizedEmail));
  if (updated) {
    await endAllSessions(updated.id);
  }
  res.json({ message: "Success" });
});

export default router;
