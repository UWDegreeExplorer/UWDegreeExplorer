import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateCurrentUserBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.patch("/auth/me", async (req, res) => {
  if (!req.session.userId) res.status(401).json({ message: "Unauthorized" });
  if (!req.session.userId) return;
  const parsed = UpdateCurrentUserBody.safeParse(req.body);
  if (!parsed.success) res.status(400).json({ message: "Invalid data" });
  if (!parsed.success) return;
  const { username, displayName, email } = parsed.data;

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId)).limit(1);
    if (!user) res.status(404).json({ message: "User not found" });
    if (!user) return;

    const [updatedUser] = await db.update(usersTable).set({
      ...(username && { username }),
      ...(displayName && { displayName }),
      ...(email && { email }),
    }).where(eq(usersTable.id, req.session.userId)).returning();

    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    res.json(userWithoutPassword);
  } catch (error) {
    res.status(500).json({ message: "Internal error" });
  }
});

export default router;
