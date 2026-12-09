import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { and, eq, ne, or } from "drizzle-orm";
import { UpdateCurrentUserBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../access/public";
import { toPublicUser } from "../domain/public-user";
import { parseBody } from "../../../shared/http/request";
import { HttpError, notFound } from "../../../shared/http/errors";
import { normalizeEmail } from "../domain/student-email";

const router: IRouter = Router();

router.patch("/auth/me", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(UpdateCurrentUserBody, req, "Invalid data");

  const username = input.username?.trim();
  const displayName = input.displayName?.trim();
  const email = input.email == null ? undefined : normalizeEmail(input.email);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) throw notFound("User not found");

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
      if (conflict) throw new HttpError(409, "Username or email is already in use");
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
