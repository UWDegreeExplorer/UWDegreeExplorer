import { postsTable, commentsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

/** Stored visibility of a post or comment. Hidden content stays in the database. */
export type ContentStatus = "visible" | "hidden";

/** SQL filter for posts that members may see in lists. */
export const visiblePosts = () => sql`${postsTable.status} != 'hidden'`;

/** SQL filter for comments that members may see. */
export const visibleComments = () => sql`${commentsTable.status} != 'hidden'`;

/** A hidden post is still readable by its author and by administrators. */
export function canViewPost(
  post: { status: string; authorId: number | null },
  viewer: { id: number | null; isAdmin: boolean },
): boolean {
  return post.status !== "hidden" || viewer.isAdmin || post.authorId === viewer.id;
}

/** Content can be removed by its author or by an administrator. */
export function canRemoveContent(
  content: { authorId: number | null },
  viewer: { id: number; isAdmin: boolean },
): boolean {
  return content.authorId === viewer.id || viewer.isAdmin;
}
