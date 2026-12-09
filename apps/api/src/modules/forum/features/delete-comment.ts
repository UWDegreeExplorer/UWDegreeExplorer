import { Router, type IRouter } from "express";
import { db, commentsTable, usersTable } from "@workspace/db";
import { hideCommentThread } from "../domain/comment-removal";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

// Delete a comment
router.delete("/comments/:id", async (req, res) => {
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

  const [comment] = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.id, commentId))
    .limit(1);

  if (!comment || comment.status === "hidden") {
    res.status(404).json({ message: "Comment not found" });
    return;
  }

  const [user] = await db
    .select({ isAdmin: usersTable.isAdmin })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  const allowed = comment.authorId === userId || user?.isAdmin;
  if (!allowed) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  const deletedCount = await hideCommentThread(db, comment);

  res.json({ ok: true, deletedCount, postId: comment.postId });
});

export default router;
