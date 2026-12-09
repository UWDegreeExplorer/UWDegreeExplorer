/** Stored visibility of a post or comment. Hidden content stays in the database. */
export type ContentStatus = "visible" | "hidden";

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
  viewer: { id: number | null; isAdmin: boolean } | null,
): boolean {
  return viewer != null && (viewer.isAdmin || (viewer.id != null && content.authorId === viewer.id));
}
