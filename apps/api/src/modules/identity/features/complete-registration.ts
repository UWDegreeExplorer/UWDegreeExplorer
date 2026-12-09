import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { verifyCode } from "../application/verification-codes";
import { emailVerificationsTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/auth/register/verify", async (req, res) => {
  const { email, code } = req.body;
  const result = await verifyCode(email, code);
  if (!result.success || !result.pendingUserData) res.status(400).json({ message: "Invalid" });
  if (!result.success || !result.pendingUserData) return;

  const { username, displayName, password: passwordHash } = result.pendingUserData;
  const allowedDomains = ["@uwaterloo.ca", "@edu.uwaterloo.ca"];
  const isUWaterloo = allowedDomains.some(domain => email.endsWith(domain));

  const [user] = await db.insert(usersTable).values({
    username, displayName, email, passwordHash,
    studentEmail: isUWaterloo ? email : null,
    isStudentVerified: isUWaterloo,
  }).returning();

  await db.delete(emailVerificationsTable).where(eq(emailVerificationsTable.email, email));
  req.session.userId = user.id;
  res.json({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    isAdmin: user.isAdmin,
    isStudentVerified: user.isStudentVerified,
    studentEmail: user.studentEmail,
    createdAt: user.createdAt,
  });
});

export default router;
