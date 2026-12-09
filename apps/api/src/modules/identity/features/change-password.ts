import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../access/public";
import { establishSession } from "../../../shared/http/session";
import { endAllSessions } from "../application/accounts";
import { parseBody } from "../../../shared/http/request";
import { badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();

const ChangePasswordBody = z.object({
  currentPassword: z.string().optional().default(""),
  newPassword: z.string().min(6),
});

router.post("/auth/change-password", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(ChangePasswordBody, req, "Invalid");

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) throw badRequest("Incorrect password");

  const newHash = await bcrypt.hash(input.newPassword, 10);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  await endAllSessions(user.id);
  await establishSession(req, user.id);
  res.json({ message: "Updated" });
});

export default router;
