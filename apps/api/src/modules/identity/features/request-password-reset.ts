import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requestVerificationCode } from "../application/verification-codes";

const router: IRouter = Router();

// --- Password Routes ---
router.post("/auth/reset-password/send-code", async (req, res) => {
  const { email } = req.body;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user) res.status(404).json({ message: "Not found" });
  if (!user) return;
  const result = await requestVerificationCode(email);
  if (!result.success) res.status(429).json({ message: result.message });
  if (!result.success) return;
  res.json({ message: "Sent" });
});

export default router;
