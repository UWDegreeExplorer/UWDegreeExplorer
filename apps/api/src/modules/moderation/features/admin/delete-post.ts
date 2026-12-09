/** DELETE /admin/posts/:id — permanently remove a post. */
import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { currentUserId } from "../../../../shared/http/auth";
import { publish } from "../../../../shared/events/event-bus";
import { findPost, removePost } from "../../../forum/public";
import { NotFound } from "../../application/errors";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

async function deletePost(actorId: number, postId: number) {
  await db.transaction(async (tx) => {
    const post = await findPost(postId, tx);
    if (!post) throw new NotFound("Post not found");
    await removePost(tx, postId);
    await publish(
      "moderation.content-removed",
      { targetType: "post", targetId: postId, authorId: post.authorId, moderatorId: actorId, reason: null },
      { db: tx },
    );
  });
}

router.delete("/admin/posts/:id", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await deletePost(currentUserId(req), id);
    res.status(204).end();
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
