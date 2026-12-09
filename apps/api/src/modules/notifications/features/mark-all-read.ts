import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// Mark all as read
router.post("/notifications/read-all", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.userId, userId));

  res.json({ ok: true });
});

export default router;
