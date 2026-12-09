import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { optionalViewer } from "../../access/public";

const router: IRouter = Router();

// Get notification count
router.get("/notifications/unread-count", async (req, res) => {
  const userId = optionalViewer(req)?.id;
  if (!userId) {
    res.json({ count: 0 });
    return;
  }

  const [row] = await db
    .select({ value: count() })
    .from(notificationsTable)
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.isRead, false)));
  
  res.json({ count: row?.value ?? 0 });
});

export default router;
