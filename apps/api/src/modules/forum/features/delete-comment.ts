import { Router, type IRouter } from "express";
import { db, commentsTable } from "@workspace/db";
import { hideCommentThread } from "../application/comment-removal";
import { eq } from "drizzle-orm";
import { canRemoveContent } from "../domain/content-visibility";
import { requireAuth, currentUserId, currentViewer } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// Delete a comment
router.delete("/comments/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const commentId = idParam(req, "id", "Invalid comment ID");

  const [comment] = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.id, commentId))
    .limit(1);

  if (!comment || comment.status === "hidden") throw notFound("Comment not found");

  if (!canRemoveContent(comment, currentViewer(req))) throw forbidden("Forbidden");

  const deletedCount = await db.transaction((tx) => hideCommentThread(tx, comment));

  res.json({ ok: true, deletedCount, postId: comment.postId });
});

export default router;
