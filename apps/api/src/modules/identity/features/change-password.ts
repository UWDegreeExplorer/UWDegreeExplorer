import { Router, type IRouter } from "express";
import { ChangePasswordBody } from "@workspace/api-zod";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { findAccount } from "../application/accounts";
import { requireAuth, currentUserId } from "../../access/public";
import { establishSession } from "../../../shared/http/session";
import { endAllSessions } from "../application/accounts";
import { parseBody } from "../../../shared/http/request";
import { badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/auth/change-password", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(ChangePasswordBody, req, "Invalid");

  const user = await findAccount(userId);
  if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) throw badRequest("Incorrect password");

  const newHash = await bcrypt.hash(input.newPassword, 10);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  await endAllSessions(user.id);
  await establishSession(req, user.id);
  res.json({ message: "Updated" });
});

export default router;
