import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { verifyCode } from "../application/verification-codes";

const router: IRouter = Router();

const VerifyCodeBody = z.object({
  code: z.string().length(6),
});

router.post("/auth/student-verification/verify-code", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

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

  const result = await verifyCode(user.studentEmail, parsed.data.code);
  if (!result.success) {
    res.status(400).json({ message: result.message });
    return;
  }

  await db
    .update(usersTable)
    .set({
      isStudentVerified: true,
      // No need to clear studentEmail, we want to keep it bound
    })
    .where(eq(usersTable.id, userId));

  res.json({ message: "Successfully verified" });
});

export default router;
