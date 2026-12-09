import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { endAllSessions } from "../application/accounts";

const router: IRouter = Router();

router.delete("/auth/me", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  await endAllSessions(userId);
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  req.session.destroy(() => res.json({ message: "Deleted" }));
});

export default router;
