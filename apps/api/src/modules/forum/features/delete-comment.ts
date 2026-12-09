import { Router, type IRouter } from "express";
import { db, commentsTable } from "@workspace/db";
import { hideCommentThread } from "../application/comment-removal";
import { eq } from "drizzle-orm";
import { canRemoveContent } from "../domain/content-visibility";
import { isAdministrator } from "../../identity/public";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// Delete a comment
router.delete("/comments/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const commentId = parseInt(req.params.id as string);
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

  if (!canRemoveContent(comment, { id: userId, isAdmin: await isAdministrator(userId) })) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  const deletedCount = await db.transaction((tx) => hideCommentThread(tx, comment));

  res.json({ ok: true, deletedCount, postId: comment.postId });
});

export default router;
