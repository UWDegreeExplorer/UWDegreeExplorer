/** DELETE /admin/comments/:id — hide a comment thread and resolve its reports. */
import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { currentUserId } from "../../../access/public";
import { publish } from "../../../../shared/events/event-bus";
import { findComment, hideCommentThread } from "../../../forum/public";
import { NotFoundError } from "../../../../shared/errors";
import { resolveOpenReports } from "../../application/report-queue";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

async function deleteComment(actorId: number, commentId: number) {
  await db.transaction(async (tx) => {
    const comment = await findComment(commentId, tx);
    if (!comment) throw new NotFoundError("Comment not found");
    await hideCommentThread(tx, comment);
    await resolveOpenReports(tx, "comment", commentId);
    await publish(
      "moderation.content-removed",
      { targetType: "comment", targetId: commentId, authorId: comment.authorId, moderatorId: actorId, reason: null },
      { db: tx },
    );
  });
}

router.delete("/admin/comments/:id", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  await deleteComment(currentUserId(req), id);
  res.status(204).end();
});

export default router;
