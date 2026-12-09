import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { and, eq, ne, or } from "drizzle-orm";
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

  const username = parsed.data.username?.trim();
  const displayName = parsed.data.displayName?.trim();
  const email = parsed.data.email?.trim().toLowerCase();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  if (username || email) {
    const conflictConditions = [];
    if (username && username !== user.username) conflictConditions.push(eq(usersTable.username, username));
    if (email && email !== user.email) conflictConditions.push(eq(usersTable.email, email));

    if (conflictConditions.length > 0) {
      const [conflict] = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(and(ne(usersTable.id, userId), or(...conflictConditions)))
        .limit(1);
      if (conflict) {
        res.status(409).json({ message: "Username or email is already in use" });
        return;
      }
    }
  }

  const [updatedUser] = await db
    .update(usersTable)
    .set({
      ...(username && { username }),
      ...(displayName && { displayName }),
      ...(email && { email }),
    })
    .where(eq(usersTable.id, userId))
    .returning();

  res.json(toPublicUser(updatedUser));
});

export default router;
