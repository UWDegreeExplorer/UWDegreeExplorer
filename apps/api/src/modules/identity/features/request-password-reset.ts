import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requestVerificationCode } from "../application/verification-codes";
import { parseBody } from "../../../shared/http/request";
import { notFound } from "../../../shared/http/errors";
import { normalizeEmail } from "../domain/student-email";

const router: IRouter = Router();

const RequestPasswordResetBody = z.object({
  email: z.string().email(),
});

router.post("/auth/reset-password/send-code", async (req, res) => {
  const input = parseBody(RequestPasswordResetBody, req, "Invalid email");

  const normalizedEmail = normalizeEmail(input.email);
  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, normalizedEmail))
    .limit(1);
  if (!user) throw notFound("Not found");

  const result = await requestVerificationCode(normalizedEmail, "reset_password");
  if (!result.success) {
    res.status(429).json({ message: result.message });
    return;
  }
  res.json({ message: "Sent" });
});

export default router;
