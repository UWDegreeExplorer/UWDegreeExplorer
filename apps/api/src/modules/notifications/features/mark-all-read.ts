import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

// Mark all as read
router.post("/notifications/read-all", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).end();
    return;
  }

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.userId, userId));

  res.json({ ok: true });
});

export default router;
