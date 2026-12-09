import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { and, eq, ne } from "drizzle-orm";
import { UpdateCurrentUserBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../access/public";
import { findAccount } from "../application/accounts";
import { toPublicUser } from "../domain/public-user";
import { parseBody } from "../../../shared/http/request";
import { HttpError, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

router.patch("/auth/me", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(UpdateCurrentUserBody, req, "Invalid data");
  const username = input.username?.trim();
  const displayName = input.displayName?.trim();

  const user = await findAccount(userId);
  if (!user) throw notFound("User not found");

  if (username && username !== user.username) {
    const [conflict] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(and(ne(usersTable.id, userId), eq(usersTable.username, username)))
      .limit(1);
    if (conflict) throw new HttpError(409, "Username is already in use");
  }

  const [updatedUser] = await db
    .update(usersTable)
    .set({
      ...(username && { username }),
      ...(displayName && { displayName }),
    })
    .where(eq(usersTable.id, userId))
    .returning();
  res.json(toPublicUser(updatedUser));
});

export default router;
