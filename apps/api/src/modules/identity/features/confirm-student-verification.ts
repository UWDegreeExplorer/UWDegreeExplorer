import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { verifyCode } from "../application/verification-codes";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

const VerifyCodeBody = z.object({
  code: z.string().length(6),
});

router.post("/auth/student-verification/verify-code", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user || !user.studentEmail) {
    res.status(400).json({ message: "No pending verification found." });
    return;
  }

  const parsed = VerifyCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid code format" });
    return;
  }

  // Re-check uniqueness right before confirming to prevent concurrent binding races.
  const [alreadyClaimed] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(
      and(
        eq(usersTable.studentEmail, user.studentEmail),
        eq(usersTable.isStudentVerified, true),
        ne(usersTable.id, userId),
      ),
    )
    .limit(1);

  if (alreadyClaimed) {
    res.status(409).json({ message: "This student email is already bound to another account." });
    return;
  }

  const result = await verifyCode(user.studentEmail, parsed.data.code, "student_verification");
  if (!result.success) {
    res.status(400).json({ message: result.message });
    return;
  }

  await db
    .update(usersTable)
    .set({ isStudentVerified: true })
    .where(eq(usersTable.id, userId));

  res.json({ message: "Successfully verified" });
});

export default router;
