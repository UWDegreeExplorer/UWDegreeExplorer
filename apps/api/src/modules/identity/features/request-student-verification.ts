import { Router, type IRouter } from "express";
import { SendVerificationCodeBody } from "@workspace/api-zod";
import { requestVerificationCode } from "../application/verification-codes";
import { requireAuth, currentUserId } from "../../access/public";
import { isUWaterlooEmail, normalizeEmail } from "../domain/student-email";
import { parseBody } from "../../../shared/http/request";
import { isStudentEmailClaimed } from "../application/accounts";
import { HttpError } from "../../../shared/http/errors";

declare module "express-session" {
  interface SessionData {
    /** The student email a verification code was last sent to. */
    pendingStudentEmail?: string;
  }
}

const router: IRouter = Router();

router.post("/auth/student-verification/send-code", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const input = parseBody(SendVerificationCodeBody, req, "Invalid email");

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

  // The address is only bound once the code is confirmed.
  req.session.pendingStudentEmail = email;

  res.json({ message: result.message });
});

export default router;
