import { Router, type IRouter } from "express";
import { db, emailVerificationsTable, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { establishSession } from "../../../shared/http/session";
import { verifyCode } from "../application/verification-codes";
import { toPublicUser } from "../domain/public-user";
import { isUWaterlooEmail } from "../domain/student-email";

const router: IRouter = Router();

const CompleteRegistrationBody = z.object({
  email: z.string().email(),
  code: z.string().trim().min(1),
});

router.post("/auth/register/verify", async (req, res) => {
  const parsed = CompleteRegistrationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid" });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const result = await verifyCode(normalizedEmail, parsed.data.code, "register");
  if (!result.success || !result.pendingUserData) {
    res.status(400).json({ message: "Invalid" });
    return;
  }

  const { username, displayName, password: passwordHash } = result.pendingUserData;
  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, normalizedEmail)))
    .limit(1);
  if (existing.length > 0) {
    res.status(409).json({ message: "Account already exists" });
    return;
  }

  const isUWaterloo = isUWaterlooEmail(normalizedEmail);
  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      displayName,
      email: normalizedEmail,
      passwordHash,
      studentEmail: isUWaterloo ? normalizedEmail : null,
      isStudentVerified: isUWaterloo,
    })
    .returning();

  await db.delete(emailVerificationsTable).where(eq(emailVerificationsTable.email, normalizedEmail));
  await establishSession(req, user.id);
  res.json(toPublicUser(user));
});

export default router;
