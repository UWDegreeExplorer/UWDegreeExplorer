import { Router, type IRouter } from "express";
import { VerifyStudentCodeBody } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { verifyCode } from "../application/verification-codes";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { HttpError, badRequest } from "../../../shared/http/errors";
import { isStudentEmailClaimed } from "../application/accounts";

const router: IRouter = Router();

router.post("/auth/student-verification/verify-code", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(VerifyStudentCodeBody, req, "Invalid code format");

  const studentEmail = req.session.pendingStudentEmail;
  if (!studentEmail) throw badRequest("No pending verification found.");

  // Re-check uniqueness right before confirming to prevent concurrent binding races.
  if (await isStudentEmailClaimed(studentEmail, userId)) throw new HttpError(409, "This student email is already bound to another account.");

  const result = await verifyCode(studentEmail, input.code, "student_verification");
  if (!result.success) throw badRequest(result.message);

  await db
    .update(usersTable)
    .set({ studentEmail, isStudentVerified: true })
    .where(eq(usersTable.id, userId));
  delete req.session.pendingStudentEmail;

  res.json({ message: "Successfully verified" });
});

export default router;
