import { postsTable, commentsTable, bookmarksTable, draftsTable, likesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { publish, type DbExecutor } from "../../../shared/events/event-bus";

/**
 * Permanently removes a post and everything that belongs to it.
 *
 * Other modules are told first via `forum.post-deleting` so they can drop
 * their own references (notifications, reports) before the rows go away.
 */
export async function removePost(executor: DbExecutor, postId: number): Promise<void> {
  const comments = await executor
    .select({ id: commentsTable.id })
    .from(commentsTable)
    .where(eq(commentsTable.postId, postId));
  const commentIds = comments.map((c) => c.id);

  await publish("forum.post-deleting", { postId, commentIds }, { db: executor });

  // Comment likes must go before the comments themselves.
  await executor.delete(likesTable).where(
    sql`comment_id IN (SELECT id FROM ${commentsTable} WHERE post_id = ${postId})`,
  );
  await executor.delete(likesTable).where(eq(likesTable.postId, postId));
  await executor.delete(bookmarksTable).where(eq(bookmarksTable.postId, postId));
  await executor.delete(draftsTable).where(eq(draftsTable.postId, postId));
  await executor.delete(commentsTable).where(eq(commentsTable.postId, postId));
  await executor.delete(postsTable).where(eq(postsTable.id, postId));
}
