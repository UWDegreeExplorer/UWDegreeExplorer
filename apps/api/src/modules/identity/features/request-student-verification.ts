import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, and, ne } from "drizzle-orm";
import { z } from "zod";
import { requestVerificationCode } from "../application/verification-codes";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { isUWaterlooEmail } from "../domain/student-email";

const router: IRouter = Router();

const SendCodeBody = z.object({
  email: z.string().email(),
});

router.post("/auth/student-verification/send-code", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const parsed = SendCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid email" });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();

  // Check if this student email is already used by another verified account
  const existingVerified = await db
    .select()
    .from(usersTable)
    .where(
      and(
        eq(usersTable.studentEmail, email),
        eq(usersTable.isStudentVerified, true),
        ne(usersTable.id, userId) // Allow current user to retry/re-verify their own
      )
    )
    .limit(1);

  if (existingVerified.length > 0) {
    res.status(409).json({ 
      message: "This student email is already bound to another account." 
    });
    return;
  }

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
