import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.post("/auth/change-password", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    res.status(400).json({ message: "Invalid" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user || !(await bcrypt.compare(currentPassword || "", user.passwordHash))) {
    res.status(400).json({ message: "Incorrect password" });
    return;
  }
  const newHash = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  res.json({ message: "Updated" });
});

export default router;
