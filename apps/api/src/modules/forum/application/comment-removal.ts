import { commentsTable, postsTable } from "@workspace/db";
import { and, eq, sql } from "drizzle-orm";
import type { DbExecutor } from "../../../shared/events/event-bus";

/**
 * Soft-deletes a comment and its whole reply subtree, then recomputes the
 * post's `lastActivityAt` from the remaining visible comments.
 * Returns the number of comments hidden.
 */
export async function hideCommentThread(
  executor: DbExecutor,
  comment: { id: number; postId: number },
): Promise<number | null> {
  const result = await executor.execute(sql`
    WITH RECURSIVE descendants AS (
      SELECT id FROM ${commentsTable} WHERE id = ${comment.id}
      UNION ALL
      SELECT c.id FROM ${commentsTable} c
      INNER JOIN descendants d ON c.parent_id = d.id
    )
    UPDATE ${commentsTable}
    SET status = 'hidden'
    WHERE id IN (SELECT id FROM descendants)
  `);

  const [latest] = await executor
    .select({ createdAt: commentsTable.createdAt })
    .from(commentsTable)
    .where(and(eq(commentsTable.postId, comment.postId), eq(commentsTable.status, "visible")))
    .orderBy(sql`${commentsTable.createdAt} DESC`)
    .limit(1);

  await executor
    .update(postsTable)
    .set({ lastActivityAt: latest ? latest.createdAt : sql`${postsTable.createdAt}` })
    .where(eq(postsTable.id, comment.postId));

  return result.rowCount;
}
