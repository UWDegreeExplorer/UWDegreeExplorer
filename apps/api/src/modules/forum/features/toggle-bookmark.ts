import { Router, type IRouter } from "express";
import { db, bookmarksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.post("/posts/:id/bookmark", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = parseInt(req.params.id as string);
  if (isNaN(id)) {
    res.status(400).json({ message: "Invalid ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bookmarksTable)
    .where(and(eq(bookmarksTable.postId, id), eq(bookmarksTable.userId, userId)))
    .limit(1);

  if (existing) {
    await db
      .delete(bookmarksTable)
      .where(and(eq(bookmarksTable.postId, id), eq(bookmarksTable.userId, userId)));
    res.json({ bookmarked: false });
  } else {
    await db.insert(bookmarksTable).values({
      postId: id,
      userId: userId,
    });
    res.json({ bookmarked: true });
  }
});

export default router;
