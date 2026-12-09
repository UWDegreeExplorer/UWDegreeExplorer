import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requestVerificationCode } from "../application/verification-codes";
import { requireAuth, currentUserId } from "../../access/public";
import { isUWaterlooEmail, normalizeEmail } from "../domain/student-email";
import { parseBody } from "../../../shared/http/request";
import { isStudentEmailClaimed } from "../application/accounts";
import { HttpError } from "../../../shared/http/errors";

const router: IRouter = Router();

const SendCodeBody = z.object({
  email: z.string().email(),
});

router.post("/auth/student-verification/send-code", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const input = parseBody(SendCodeBody, req, "Invalid email");

  const email = normalizeEmail(input.email);

  if (await isStudentEmailClaimed(email, userId)) throw new HttpError(409, "This student email is already bound to another account.");

  if (!isUWaterlooEmail(email)) {
    res.status(400).json({ 
      message: "Only University of Waterloo emails (@uwaterloo.ca) are allowed for student verification." 
    });
    return;
  }

  const result = await requestVerificationCode(email, "student_verification");
  if (!result.success) {
    res.status(429).json({ message: result.message });
    return;
  }

  // Also update user's studentEmail field temporarily
  await db
    .update(usersTable)
    .set({ studentEmail: email })
    .where(eq(usersTable.id, userId));

  res.json({ message: result.message });
});

export default router;
