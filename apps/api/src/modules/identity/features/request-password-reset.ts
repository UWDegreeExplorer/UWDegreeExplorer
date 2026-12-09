import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requestVerificationCode } from "../application/verification-codes";

const router: IRouter = Router();

const RequestPasswordResetBody = z.object({
  email: z.string().email(),
});

router.post("/auth/reset-password/send-code", async (req, res) => {
  const parsed = RequestPasswordResetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid email" });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, normalizedEmail))
    .limit(1);
  if (!user) {
    res.status(404).json({ message: "Not found" });
    return;
  }

  const result = await requestVerificationCode(normalizedEmail, "reset_password");
  if (!result.success) {
    res.status(429).json({ message: result.message });
    return;
  }
  res.json({ message: "Sent" });
});

export default router;
