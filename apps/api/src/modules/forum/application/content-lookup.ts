import { db, postsTable, commentsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { DbExecutor } from "../../../shared/events/event-bus";
import type { ContentStatus } from "../domain/content-visibility";

/** Who wrote a piece of forum content, and the title of the post it belongs to. */
export interface ContentAuthorship {
  authorId: number | null;
  isAnonymous: boolean;
  postTitle: string;
}

export async function findPostAuthorship(postId: number, executor: DbExecutor = db): Promise<ContentAuthorship | null> {
  const [post] = await executor
    .select({ authorId: postsTable.authorId, isAnonymous: postsTable.isAnonymous, postTitle: postsTable.title })
    .from(postsTable)
    .where(eq(postsTable.id, postId))
    .limit(1);
  return post ? { ...post, isAnonymous: !!post.isAnonymous } : null;
}

/** A comment's authorship, only if the comment belongs to `postId`. */
export async function findCommentAuthorship(
  commentId: number,
  postId: number,
  executor: DbExecutor = db,
): Promise<ContentAuthorship | null> {
  const [comment] = await executor
    .select({ authorId: commentsTable.authorId, isAnonymous: commentsTable.isAnonymous, postTitle: postsTable.title })
    .from(commentsTable)
    .innerJoin(postsTable, eq(commentsTable.postId, postsTable.id))
    .where(and(eq(commentsTable.id, commentId), eq(commentsTable.postId, postId)))
    .limit(1);
  return comment ? { ...comment, isAnonymous: !!comment.isAnonymous } : null;
}

export async function findPost(postId: number, executor: DbExecutor = db) {
  const [post] = await executor.select().from(postsTable).where(eq(postsTable.id, postId));
  return post ?? null;
}

export async function findComment(commentId: number, executor: DbExecutor = db) {
  const [comment] = await executor.select().from(commentsTable).where(eq(commentsTable.id, commentId));
  return comment ?? null;
}

/** Changes a post's stored visibility. Returns the updated post, or null if it does not exist. */
export async function setPostStatus(postId: number, status: ContentStatus, executor: DbExecutor = db) {
  const [post] = await executor.update(postsTable).set({ status }).where(eq(postsTable.id, postId)).returning();
  return post ?? null;
}
