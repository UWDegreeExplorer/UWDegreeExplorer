import { Router, type IRouter } from "express";
import { db, likesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

// Toggle like for a comment
router.post("/likes/comments/:id/toggle", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const commentId = parseInt(req.params.id);
  if (isNaN(commentId)) {
    res.status(400).json({ message: "Invalid comment ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(likesTable)
    .where(and(eq(likesTable.commentId, commentId), eq(likesTable.userId, userId)))
    .limit(1);

  if (existing) {
    await db
      .delete(likesTable)
      .where(and(eq(likesTable.commentId, commentId), eq(likesTable.userId, userId)));
    res.json({ liked: false });
  } else {
    await db.insert(likesTable).values({
      commentId,
      userId,
    });
    res.json({ liked: true });
  }
});

export default router;
