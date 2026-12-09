import { Router, type IRouter } from "express";
import { db, bookmarksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.post("/posts/:id/bookmark", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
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
