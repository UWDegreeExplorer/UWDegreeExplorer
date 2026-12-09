import { db, usersTable, postsTable, commentsTable, likesTable, bookmarksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SECTION_LABELS } from "../../../forum/public";
import { displayStatus } from "../../domain/moderation-policy";
import { authorSummary, countBy, openReportCounts, type UserRow } from "./common";

export async function serializePosts(rows: Array<{ post: typeof postsTable.$inferSelect; author: UserRow | null }>) {
  const ids = rows.map((r) => r.post.id);
  const [comments, likes, bookmarks, flags] = await Promise.all([
    countBy(commentsTable.postId, commentsTable, ids, eq(commentsTable.status, "visible")),
    countBy(likesTable.postId, likesTable, ids),
    countBy(bookmarksTable.postId, bookmarksTable, ids),
    openReportCounts("post", ids),
  ]);
  return rows.map(({ post, author }) => ({
    id: post.id,
    title: post.title,
    content: post.body,
    section: post.section,
    sectionLabel: SECTION_LABELS[post.section] ?? post.section,
    author: authorSummary(author),
    anonymous: post.isAnonymous,
    status: displayStatus(post.status, flags.get(post.id) ?? 0),
    likeCount: likes.get(post.id) ?? 0,
    commentCount: comments.get(post.id) ?? 0,
    bookmarkCount: bookmarks.get(post.id) ?? 0,
    flagCount: flags.get(post.id) ?? 0,
    createdAt: post.createdAt.toISOString(),
  }));
}

/** One post as the admin console shows it, or null if it does not exist. */
export async function loadPostView(id: number) {
  const [row] = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(eq(postsTable.id, id));
  if (!row) return null;
  return (await serializePosts([row]))[0]!;
}
