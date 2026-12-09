/** DELETE /admin/comments/:id — hide a comment thread and resolve its reports. */
import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { currentUserId } from "../../../../shared/http/auth";
import { publish } from "../../../../shared/events/event-bus";
import { findComment, hideCommentThread } from "../../../forum/public";
import { NotFound } from "../../application/errors";
import { resolveOpenReports } from "../../application/report-queue";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

async function deleteComment(actorId: number, commentId: number) {
  await db.transaction(async (tx) => {
    const comment = await findComment(commentId, tx);
    if (!comment) throw new NotFound("Comment not found");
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
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await deleteComment(currentUserId(req), id);
    res.status(204).end();
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
