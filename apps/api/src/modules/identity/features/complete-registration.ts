import { Router, type IRouter } from "express";
import { db, emailVerificationsTable, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { establishSession } from "../../../shared/http/session";
import { verifyCode } from "../application/verification-codes";
import { toPublicUser } from "../domain/public-user";
import { isUWaterlooEmail } from "../domain/student-email";
import { parseBody } from "../../../shared/http/request";
import { HttpError, badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();

const CompleteRegistrationBody = z.object({
  email: z.string().email(),
  code: z.string().trim().min(1),
});

router.post("/auth/register/verify", async (req, res) => {
  const input = parseBody(CompleteRegistrationBody, req, "Invalid");

  const normalizedEmail = input.email.trim().toLowerCase();
  const result = await verifyCode(normalizedEmail, input.code, "register");
  if (!result.success || !result.pendingUserData) throw badRequest("Invalid");

  const { username, displayName, password: passwordHash } = result.pendingUserData;
  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, normalizedEmail)))
    .limit(1);
  if (existing.length > 0) throw new HttpError(409, "Account already exists");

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
