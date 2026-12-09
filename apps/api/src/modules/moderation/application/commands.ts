/**
 * Moderation commands (write side). Each command enforces the moderation
 * policy, changes state, and announces what happened.
 */
import { db, usersTable, postsTable, commentsTable, reportsTable } from "@workspace/db";
import { and, eq, sql } from "drizzle-orm";
import { publish } from "../../../shared/events/event-bus";
import { removePost } from "../../forum/domain/post-removal";
import { hideCommentThread } from "../../forum/domain/comment-removal";
import { assertCanBlock, type ContentStatus } from "../domain/moderation-policy";

export class NotFound extends Error {}

export async function blockUser(actorId: number, targetId: number, reason: string | null) {
  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
  if (!target) throw new NotFound("User not found");
  assertCanBlock(actorId, target);
  const [updated] = await db
    .update(usersTable)
    .set({ status: "blocked", blockedReason: reason })
    .where(eq(usersTable.id, targetId))
    .returning();
  // Sign the user out everywhere.
  await db.execute(sql`DELETE FROM "session" WHERE (sess->>'userId')::int = ${targetId}`);
  return updated!;
}

export async function unblockUser(targetId: number) {
  const [updated] = await db
    .update(usersTable)
    .set({ status: "active", blockedReason: null })
    .where(eq(usersTable.id, targetId))
    .returning();
  if (!updated) throw new NotFound("User not found");
  return updated;
}

/** Hide or restore a post. Hiding resolves its open reports. */
export async function setPostStatus(actorId: number, postId: number, status: ContentStatus) {
  return db.transaction(async (tx) => {
    const [post] = await tx.update(postsTable).set({ status }).where(eq(postsTable.id, postId)).returning();
    if (!post) throw new NotFound("Post not found");
    if (status === "hidden") {
      await resolveReports(tx, "post", postId);
      await publish(
        "moderation.content-removed",
        { targetType: "post", targetId: postId, authorId: post.authorId, moderatorId: actorId, reason: null },
        { db: tx },
      );
    }
    return post;
  });
}

export async function deletePost(actorId: number, postId: number) {
  await db.transaction(async (tx) => {
    const [post] = await tx.select().from(postsTable).where(eq(postsTable.id, postId));
    if (!post) throw new NotFound("Post not found");
    await removePost(tx, postId);
    await publish(
      "moderation.content-removed",
      { targetType: "post", targetId: postId, authorId: post.authorId, moderatorId: actorId, reason: null },
      { db: tx },
    );
  });
}

export async function deleteComment(actorId: number, commentId: number) {
  await db.transaction(async (tx) => {
    const [comment] = await tx.select().from(commentsTable).where(eq(commentsTable.id, commentId));
    if (!comment) throw new NotFound("Comment not found");
    await hideCommentThread(tx, comment);
    await resolveReports(tx, "comment", commentId);
    await publish(
      "moderation.content-removed",
      { targetType: "comment", targetId: commentId, authorId: comment.authorId, moderatorId: actorId, reason: null },
      { db: tx },
    );
  });
}

export async function dismissReport(reportId: number) {
  const [updated] = await db.update(reportsTable).set({ status: "dismissed" }).where(eq(reportsTable.id, reportId)).returning();
  if (!updated) throw new NotFound("Report not found");
  return updated;
}

async function resolveReports(executor: Pick<typeof db, "update">, targetType: "post" | "comment", targetId: number) {
  await executor
    .update(reportsTable)
    .set({ status: "resolved" })
    .where(and(eq(reportsTable.targetType, targetType), eq(reportsTable.targetId, targetId), eq(reportsTable.status, "pending")));
}
