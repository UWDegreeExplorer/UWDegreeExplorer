import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { establishSession } from "../../../shared/http/session";
import { endAllSessions } from "../application/accounts";

const router: IRouter = Router();

const ChangePasswordBody = z.object({
  currentPassword: z.string().optional().default(""),
  newPassword: z.string().min(6),
});

router.post("/auth/change-password", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    res.status(400).json({ message: "Incorrect password" });
    return;
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  await endAllSessions(user.id);
  await establishSession(req, user.id);
  res.json({ message: "Updated" });
});

export default router;
