import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";

const router: IRouter = Router();

// Mark single notification as read
router.post("/notifications/:id/read", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const id = idParam(req);

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, userId)));

  res.json({ ok: true });
});

export default router;
