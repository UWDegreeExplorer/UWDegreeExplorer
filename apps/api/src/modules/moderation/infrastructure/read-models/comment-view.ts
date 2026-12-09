import { db, usersTable, postsTable, commentsTable } from "@workspace/db";
import { and, count, desc, asc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { displayStatus } from "../../domain/moderation-policy";
import { authorSummary, flaggedCommentIds, openReportCounts } from "./common";

export interface CommentQuery {
  search?: string;
  postId?: number;
  authorId?: number;
  status?: "all" | "visible" | "hidden" | "flagged";
  limit?: number;
  offset?: number;
}

export async function listComments(q: CommentQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) filters.push(ilike(commentsTable.body, `%${q.search.trim()}%`));
  if (q.postId) filters.push(eq(commentsTable.postId, q.postId));
  if (q.authorId) filters.push(eq(commentsTable.authorId, q.authorId));
  if (q.status === "hidden") filters.push(eq(commentsTable.status, "hidden"));
  if (q.status === "visible") filters.push(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} NOT IN ${flaggedCommentIds}`)!);
  if (q.status === "flagged") filters.push(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} IN ${flaggedCommentIds}`)!);
  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({ comment: commentsTable, author: usersTable, post: { title: postsTable.title, section: postsTable.section } })
    .from(commentsTable)
    .innerJoin(postsTable, eq(postsTable.id, commentsTable.postId))
    .leftJoin(usersTable, eq(usersTable.id, commentsTable.authorId))
    .where(where)
    .orderBy(q.postId ? asc(commentsTable.createdAt) : desc(commentsTable.createdAt))
    .limit(q.limit ?? 50)
    .offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(commentsTable).where(where);
  const flags = await openReportCounts("comment", rows.map((r) => r.comment.id));

  return {
    items: rows.map(({ comment, author, post }) => ({
      id: comment.id,
      postId: comment.postId,
      postTitle: post.title,
      section: post.section,
      content: comment.body,
      author: authorSummary(author),
      anonymous: comment.isAnonymous,
      status: displayStatus(comment.status, flags.get(comment.id) ?? 0),
      flagCount: flags.get(comment.id) ?? 0,
      createdAt: comment.createdAt.toISOString(),
    })),
    total: Number(total),
  };
}
