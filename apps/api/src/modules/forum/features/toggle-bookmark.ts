import { Router, type IRouter } from "express";
import { db, bookmarksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";

const router: IRouter = Router();

router.post("/posts/:id/bookmark", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = idParam(req);

  const removed = await db
    .delete(bookmarksTable)
    .where(and(eq(bookmarksTable.postId, id), eq(bookmarksTable.userId, userId)))
    .returning({ id: bookmarksTable.id });
  if (removed.length > 0) {
    res.json({ bookmarked: false });
    return;
  }

  // A double click can race here; the unique (user, post) index keeps one row.
  await db.insert(bookmarksTable).values({ postId: id, userId }).onConflictDoNothing();
  res.json({ bookmarked: true });
});

export default router;
