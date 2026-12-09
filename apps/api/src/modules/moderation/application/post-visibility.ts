import { db } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { setPostStatus, type ContentStatus } from "../../forum/public";
import { NotFoundError } from "../../../shared/errors";
import { resolveOpenReports } from "./report-queue";

/** Hide or restore a post. Hiding resolves its open reports. Shared by hide-post and restore-post. */
export async function changePostVisibility(actorId: number, postId: number, status: ContentStatus) {
  return db.transaction(async (tx) => {
    const post = await setPostStatus(postId, status, tx);
    if (!post) throw new NotFoundError("Post not found");
    if (status === "hidden") {
      await resolveOpenReports(tx, "post", postId);
      await publish(
        "moderation.content-removed",
        { targetType: "post", targetId: postId, authorId: post.authorId, moderatorId: actorId, reason: null },
        { db: tx },
      );
    }
    return post;
  });
}
