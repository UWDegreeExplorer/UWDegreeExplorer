import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateCurrentUserBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { toPublicUser } from "../domain/public-user";

const router: IRouter = Router();

router.patch("/auth/me", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const parsed = UpdateCurrentUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid data" });
    return;
  }
  const { username, displayName, email } = parsed.data;

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const [updatedUser] = await db.update(usersTable).set({
      ...(username && { username }),
      ...(displayName && { displayName }),
      ...(email && { email }),
    }).where(eq(usersTable.id, userId)).returning();

    res.json(toPublicUser(updatedUser));
  } catch (error) {
    res.status(500).json({ message: "Internal error" });
  }
});

export default router;
