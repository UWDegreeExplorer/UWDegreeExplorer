import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/auth/change-password", async (req, res) => {
  if (!req.session.userId) res.status(401).json({ message: "Unauthorized" });
  if (!req.session.userId) return;
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) res.status(400).json({ message: "Invalid" });
  if (!newPassword || newPassword.length < 6) return;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId)).limit(1);
  if (!user || !(await bcrypt.compare(currentPassword || "", user.passwordHash))) res.status(400).json({ message: "Incorrect password" });
  if (!user || !(await bcrypt.compare(currentPassword || "", user.passwordHash))) return;
  const newHash = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  res.json({ message: "Updated" });
});

export default router;
