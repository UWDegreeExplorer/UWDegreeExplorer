/**
 * How authors are named in the forum.
 *
 * A name snapshot is stored with every post and comment when it is created,
 * so anonymous content never leaks the real name and deleted users keep a label.
 */

export const ANONYMOUS = "Anonymous";

/** The name stored with new content. */
export function authorNameSnapshot(isAnonymous: boolean, realName: string | null | undefined): string {
  return isAnonymous ? ANONYMOUS : realName || "Unknown User";
}

/** Name shown in lists: the author's current name, falling back to the snapshot. */
export function listedAuthorName(row: {
  isAnonymous: boolean | null;
  authorName: string | null;
  authorNameSnapshot: string | null;
}): string | null {
  return row.isAnonymous ? ANONYMOUS : (row.authorName ?? row.authorNameSnapshot);
}

/** Name shown on the post page: the snapshot, or "Deleted User" once the account is gone. */
export function snapshotAuthorName(row: {
  isAnonymous: boolean | null;
  authorId: number | null;
  authorNameSnapshot: string | null;
}): string | null {
  if (row.isAnonymous) return ANONYMOUS;
  return row.authorId ? row.authorNameSnapshot : "Deleted User";
}
